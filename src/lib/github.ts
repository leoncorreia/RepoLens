export interface GitHubRepoMeta {
  full_name: string;
  description: string | null;
  default_branch: string;
  html_url: string;
  stargazers_count: number;
  language: string | null;
  topics: string[];
  updated_at: string;
}

export interface TreeEntry {
  path: string;
  type: "blob" | "tree";
  sha: string;
  size?: number;
}

const TEXT_EXTENSIONS = new Set([
  "md",
  "txt",
  "py",
  "sql",
  "ipynb",
  "yaml",
  "yml",
  "toml",
  "json",
  "js",
  "ts",
  "tsx",
  "jsx",
  "css",
  "html",
  "sh",
  "dockerfile",
]);

const IGNORE_PATH_PREFIXES = ["superstore.csv"];

const MAX_FILE_BYTES = 220_000;

function headers(token?: string): HeadersInit {
  const h: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

export async function fetchRepoMeta(
  owner: string,
  repo: string,
  token?: string,
): Promise<GitHubRepoMeta> {
  const res = await fetch(
    `https://api.github.com/repos/${owner}/${repo}`,
    { headers: headers(token), next: { revalidate: 3600 } },
  );
  if (!res.ok) {
    throw new Error(`GitHub repo metadata failed: ${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<GitHubRepoMeta>;
}

export async function fetchReadmeRaw(
  owner: string,
  repo: string,
  branch: string,
  token?: string,
): Promise<string | null> {
  const res = await fetch(
    `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/README.md`,
    { headers: token ? headers(token) : undefined, next: { revalidate: 3600 } },
  );
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`README fetch failed: ${res.status}`);
  }
  return res.text();
}

export async function fetchTreeRecursive(
  owner: string,
  repo: string,
  branch: string,
  token?: string,
): Promise<TreeEntry[]> {
  const res = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/git/trees/${branch}?recursive=1`,
    { headers: headers(token), next: { revalidate: 3600 } },
  );
  if (!res.ok) {
    throw new Error(`GitHub tree failed: ${res.status} ${res.statusText}`);
  }
  const data = (await res.json()) as { tree?: TreeEntry[] };
  return data.tree ?? [];
}

function shouldIncludePath(path: string, size?: number): boolean {
  if (IGNORE_PATH_PREFIXES.some((p) => path === p || path.endsWith(`/${p}`))) {
    return false;
  }
  const lower = path.toLowerCase();
  if (lower.endsWith(".csv")) return false;
  if (size !== undefined && size > MAX_FILE_BYTES) return false;

  const base = path.split("/").pop() ?? path;
  const ext = base.includes(".") ? base.split(".").pop()!.toLowerCase() : "";
  const name = base.toLowerCase();

  if (name === "dockerfile" || name.startsWith("dockerfile.")) return true;
  if (name === "makefile") return true;
  if (TEXT_EXTENSIONS.has(ext)) return true;

  if (
    name === "requirements.txt" ||
    name === "pyproject.toml" ||
    name === "poetry.lock" ||
    name === "package.json" ||
    name === "render.yaml"
  ) {
    return true;
  }

  return false;
}

export function filterFetchableBlobs(entries: TreeEntry[]): TreeEntry[] {
  return entries.filter(
    (e) =>
      e.type === "blob" &&
      e.path &&
      shouldIncludePath(e.path, e.size),
  );
}

export async function fetchBlobText(
  owner: string,
  repo: string,
  sha: string,
  token?: string,
): Promise<string> {
  const res = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/git/blobs/${sha}`,
    { headers: headers(token), next: { revalidate: 3600 } },
  );
  if (!res.ok) {
    throw new Error(`Blob fetch failed: ${res.status}`);
  }
  const data = (await res.json()) as { encoding: string; content: string };
  if (data.encoding !== "base64") {
    throw new Error(`Unexpected blob encoding: ${data.encoding}`);
  }
  return Buffer.from(data.content, "base64").toString("utf8");
}

export function sourceLabelForPath(path: string): string {
  const parts = path.split("/");
  if (parts.length === 1) return path;
  return `${parts[0]}/${parts[parts.length - 1]}`;
}
