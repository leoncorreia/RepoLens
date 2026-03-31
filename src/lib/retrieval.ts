import type { ProjectSlug } from "@/data/projects";
import { HydraDbClient, subTenantForProject, type HydraChunk } from "./hydradb";
import { requireHydra } from "./env";

export interface RetrievedChunk {
  chunkContent: string;
  sourceLabel: string;
  score?: number;
}

function mapChunk(c: HydraChunk): RetrievedChunk | null {
  const text = c.chunk_content?.trim();
  if (!text) return null;
  const sourceLabel =
    (c.source_title && String(c.source_title).trim()) ||
    (c.id && String(c.id)) ||
    "repository";
  return {
    chunkContent: text,
    sourceLabel,
    score: c.relevancy_score,
  };
}

export async function retrieveForQuery(
  projectSlug: ProjectSlug,
  query: string,
): Promise<RetrievedChunk[]> {
  const { apiKey, baseUrl, tenantId } = requireHydra();
  const client = new HydraDbClient(apiKey, baseUrl);
  const sub = subTenantForProject(projectSlug);

  const res = await client.fullRecall({
    tenantId,
    subTenantId: sub,
    query,
    maxResults: 14,
    mode: "fast",
  });

  const chunks = (res.chunks ?? [])
    .map(mapChunk)
    .filter((x): x is RetrievedChunk => Boolean(x));

  return dedupeByContent(chunks);
}

function dedupeByContent(items: RetrievedChunk[]): RetrievedChunk[] {
  const seen = new Set<string>();
  const out: RetrievedChunk[] = [];
  for (const it of items) {
    const key = it.chunkContent.slice(0, 240);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(it);
  }
  return out;
}
