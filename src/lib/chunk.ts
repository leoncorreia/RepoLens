import { normalizeRepoText } from "./text";

export interface LabeledChunk {
  id: string;
  sourceLabel: string;
  path: string;
  text: string;
  chunkIndex: number;
}

const DEFAULT_MAX_CHARS = 1600;
const OVERLAP = 200;

function splitParagraphs(text: string): string[] {
  const parts = text.split(/\n\n+/);
  return parts.map((p) => p.trim()).filter(Boolean);
}

/**
 * Chunk long text with overlap for retrieval quality.
 */
export function chunkText(
  path: string,
  sourceLabel: string,
  raw: string,
  options?: { maxChars?: number; baseId?: string },
): LabeledChunk[] {
  const text = normalizeRepoText(raw);
  if (!text) return [];

  const maxChars = options?.maxChars ?? DEFAULT_MAX_CHARS;
  const baseId = options?.baseId ?? `${path}`;

  const paragraphs = splitParagraphs(text);
  const merged: string[] = [];
  let buf = "";

  for (const p of paragraphs) {
    if ((buf + "\n\n" + p).length > maxChars && buf) {
      merged.push(buf);
      buf = p;
    } else {
      buf = buf ? `${buf}\n\n${p}` : p;
    }
  }
  if (buf) merged.push(buf);

  const sliding: string[] = [];
  for (const block of merged) {
    if (block.length <= maxChars) {
      sliding.push(block);
      continue;
    }
    for (let i = 0; i < block.length; i += maxChars - OVERLAP) {
      sliding.push(block.slice(i, i + maxChars));
      if (i + maxChars >= block.length) break;
    }
  }

  return sliding.map((t, chunkIndex) => ({
    id: `${baseId}#${chunkIndex}`,
    sourceLabel,
    path,
    text: t.trim(),
    chunkIndex,
  }));
}
