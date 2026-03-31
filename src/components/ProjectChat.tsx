"use client";

import { useCallback, useMemo, useState } from "react";

type ChatRole = "user" | "assistant";

interface ChatTurn {
  role: ChatRole;
  content: string;
}

const SUGGESTED: string[] = [
  "What does this project do?",
  "What problem does it solve?",
  "What tools are used?",
  "What are the main challenges?",
  "What would you improve next?",
];

export function ProjectChat({ projectSlug }: { projectSlug: string }) {
  const [input, setInput] = useState("");
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [streaming, setStreaming] = useState("");
  const [sources, setSources] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const canSend = useMemo(() => input.trim().length > 0 && !busy, [input, busy]);

  const send = useCallback(
    async (text: string) => {
      const question = text.trim();
      if (!question || busy) return;

      setError(null);
      setBusy(true);
      setStreaming("");
      setSources([]);

      const nextTurns: ChatTurn[] = [...turns, { role: "user", content: question }];
      setTurns(nextTurns);
      setInput("");

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            projectSlug,
            messages: nextTurns.map((t) => ({ role: t.role, content: t.content })),
          }),
        });

        if (!response.ok || !response.body) {
          const body = await response.json().catch(() => ({}));
          throw new Error((body as { error?: string }).error ?? `Chat failed (${response.status})`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let assistantText = "";

        const applyLine = (line: string) => {
          const trimmed = line.trim();
          if (!trimmed) return;
          const event = JSON.parse(trimmed) as {
            type?: string;
            sources?: string[];
            text?: string;
            message?: string;
          };
          if (event.type === "meta" && Array.isArray(event.sources)) {
            setSources(event.sources);
            return;
          }
          if (event.type === "delta" && typeof event.text === "string") {
            assistantText += event.text;
            setStreaming(assistantText);
            return;
          }
          if (event.type === "error") {
            throw new Error(event.message ?? "Stream error.");
          }
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let newlineIndex: number;
          while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
            applyLine(buffer.slice(0, newlineIndex));
            buffer = buffer.slice(newlineIndex + 1);
          }
        }
        if (buffer.trim()) applyLine(buffer);

        setTurns((prev) => [...prev, { role: "assistant", content: assistantText || "(No response text.)" }]);
        setStreaming("");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Chat failed.");
      } finally {
        setBusy(false);
      }
    },
    [busy, projectSlug, turns],
  );

  return (
    <div className="flex min-h-[460px] flex-col rounded-2xl border border-border bg-surface-muted/40 p-4 shadow-card backdrop-blur sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-ink">AI assistant</h2>
          <p className="text-xs text-ink-muted">Grounded in repository content and curated notes.</p>
        </div>
        {busy && <span className="text-xs text-ink-muted">Thinking...</span>}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {SUGGESTED.map((q) => (
          <button
            key={q}
            type="button"
            disabled={busy}
            onClick={() => void send(q)}
            className="rounded-full border border-border bg-surface px-3 py-1 text-xs text-ink-muted transition hover:border-accent/40 hover:text-ink disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      <div className="mt-4 flex-1 space-y-4 overflow-y-auto rounded-xl border border-border bg-surface/70 p-4 text-sm leading-relaxed">
        {turns.length === 0 && !streaming && (
          <p className="text-ink-muted">Ask recruiter-focused questions about purpose, tools, challenges, and impact.</p>
        )}
        {turns.map((turn, i) => (
          <div
            key={`${i}-${turn.role}`}
            className={turn.role === "user" ? "ml-8 rounded-2xl bg-accent/10 px-4 py-3" : "mr-8 rounded-2xl bg-surface-muted px-4 py-3"}
          >
            <p className="text-[11px] font-medium uppercase tracking-wide text-ink-muted">{turn.role === "user" ? "You" : "RepoLens"}</p>
            <p className="mt-1 whitespace-pre-wrap text-ink">{turn.content}</p>
          </div>
        ))}
        {streaming && (
          <div className="mr-8 rounded-2xl bg-surface-muted px-4 py-3">
            <p className="text-[11px] font-medium uppercase tracking-wide text-ink-muted">RepoLens</p>
            <p className="mt-1 whitespace-pre-wrap text-ink">{streaming}</p>
          </div>
        )}
      </div>

      {sources.length > 0 && (
        <p className="mt-3 text-xs text-ink-muted">
          Sources used: <span className="text-ink">{sources.join(" · ")}</span>
        </p>
      )}
      {error && <p className="mt-3 text-xs text-red-600 dark:text-red-400">{error}</p>}

      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void send(input);
        }}
      >
        <input
          className="flex-1 rounded-xl border border-border bg-surface px-3 py-2 text-sm text-ink outline-none ring-accent/30 placeholder:text-ink-muted focus:ring-2"
          placeholder="Ask a question..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={busy}
        />
        <button
          type="submit"
          disabled={!canSend}
          className="rounded-xl bg-accent px-4 py-2 text-sm font-medium text-accent-foreground shadow-card transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Send
        </button>
      </form>
    </div>
  );
}
