import type { ProjectMetadata, ProjectSlug } from "@/data/projects";
import { chunkText } from "./chunk";
import {
  fetchBlobText,
  fetchReadmeRaw,
  fetchRepoMeta,
  fetchTreeRecursive,
  filterFetchableBlobs,
  sourceLabelForPath,
  type GitHubRepoMeta,
} from "./github";
import {
  HydraDbClient,
  subTenantForProject,
  type AppKnowledgeItem,
} from "./hydradb";
import { normalizeRepoText } from "./text";

export interface IngestionResult {
  repo: GitHubRepoMeta;
  readmeFound: boolean;
  filesConsidered: number;
  chunksUploaded: number;
  errors: string[];
}

const BATCH = 25;

function toAppKnowledge(
  project: ProjectMetadata,
  slug: ProjectSlug,
  tenantId: string,
  labeled: { id: string; title: string; text: string; sourceLabel: string; path: string }[],
): AppKnowledgeItem[] {
  const sub = subTenantForProject(slug);
  const now = new Date().toISOString();
  return labeled.map((c) => ({
    id: c.id,
    tenant_id: tenantId,
    sub_tenant_id: sub,
    title: c.title,
    source: "github",
    description: `Chunk from ${c.path}`,
    url: `${project.repoUrl}/blob/${project.github.defaultBranch}/${c.path
      .replace(/\\/g, "/")
      .split("/")
      .map((part) => encodeURIComponent(part))
      .join("/")}`,
    timestamp: now,
    content: { text: c.text },
    metadata: {
      project_slug: slug,
      source_label: c.sourceLabel,
      path: c.path,
    },
    additional_metadata: {
      kind: "repo_chunk",
    },
    relations: { hydradb_source_ids: [] },
  }));
}

export async function ingestProjectToHydra(params: {
  project: ProjectMetadata;
  slug: ProjectSlug;
  hydra: { apiKey: string; baseUrl: string; tenantId: string };
  githubToken?: string;
}): Promise<IngestionResult> {
  const { project, slug, hydra, githubToken } = params;
  const { owner, repo, defaultBranch } = project.github;
  const client = new HydraDbClient(hydra.apiKey, hydra.baseUrl);
  const errors: string[] = [];

  try {
    await client.ensureTenant(hydra.tenantId);
  } catch {
    // Tenant may already exist; ingestion can still proceed.
  }

  let repoMeta: GitHubRepoMeta;
  try {
    repoMeta = await fetchRepoMeta(owner, repo, githubToken);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    throw new Error(`Repo metadata failed: ${msg}`);
  }

  let readme: string | null = null;
  try {
    readme = await fetchReadmeRaw(owner, repo, defaultBranch, githubToken);
  } catch (e) {
    errors.push(
      `README: ${e instanceof Error ? e.message : String(e)}`,
    );
  }

  const readmeFound = Boolean(readme && normalizeRepoText(readme));

  let tree;
  try {
    tree = await fetchTreeRecursive(owner, repo, defaultBranch, githubToken);
  } catch (e) {
    throw new Error(
      `Tree fetch failed: ${e instanceof Error ? e.message : String(e)}`,
    );
  }

  const blobs = filterFetchableBlobs(tree);
  const labeled: {
    id: string;
    title: string;
    text: string;
    sourceLabel: string;
    path: string;
  }[] = [];

  if (readmeFound && readme) {
    const chunks = chunkText("README.md", "README.md", readme, {
      baseId: `${slug}:README.md`,
    });
    for (const ch of chunks) {
      labeled.push({
        id: ch.id,
        title: `README · ${ch.chunkIndex}`,
        text: `[README.md]\n${ch.text}`,
        sourceLabel: ch.sourceLabel,
        path: "README.md",
      });
    }
  }

  let filesConsidered = 0;
  for (const b of blobs) {
    if (!b.path || b.path === "README.md") continue;
    filesConsidered += 1;
    try {
      const raw = await fetchBlobText(owner, repo, b.sha, githubToken);
      const label = sourceLabelForPath(b.path);
      const chunks = chunkText(b.path, label, raw, {
        baseId: `${slug}:${b.path}`,
      });
      for (const ch of chunks) {
        labeled.push({
          id: ch.id,
          title: `${label} · ${ch.chunkIndex}`,
          text: `[${b.path}]\n${ch.text}`,
          sourceLabel: ch.sourceLabel,
          path: b.path,
        });
      }
    } catch (e) {
      errors.push(
        `${b.path}: ${e instanceof Error ? e.message : String(e)}`,
      );
    }
  }

  const items = toAppKnowledge(project, slug, hydra.tenantId, labeled);
  let chunksUploaded = 0;

  for (let i = 0; i < items.length; i += BATCH) {
    const batch = items.slice(i, i + BATCH);
    try {
      await client.uploadAppKnowledge(batch);
      chunksUploaded += batch.length;
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      errors.push(`HydraDB upload batch ${i / BATCH}: ${msg}`);
      throw new Error(msg);
    }
  }

  return {
    repo: repoMeta,
    readmeFound,
    filesConsidered,
    chunksUploaded,
    errors,
  };
}
