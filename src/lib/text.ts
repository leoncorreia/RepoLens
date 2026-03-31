/**
 * Normalize repository text for chunking and indexing.
 * Repo content is untrusted data; this only cleans whitespace.
 */
export function normalizeRepoText(input: string): string {
  return input
    .replace(/\r\n/g, "\n")
    .replace(/\u0000/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
