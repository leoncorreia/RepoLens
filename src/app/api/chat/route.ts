import { NextResponse, type NextRequest } from "next/server";
import { getProjectBySlug, isProjectSlug } from "@/data/projects";
import { requireKimi } from "@/lib/env";
import { iterateKimiTextStream, streamKimiChat, type ChatMessage } from "@/lib/kimi";
import { buildGroundedUserPrompt, getSystemPrompt } from "@/lib/prompt";
import { retrieveForQuery } from "@/lib/retrieval";

export const runtime = "nodejs";

interface IncomingMessage {
  role: string;
  content: string;
}

function lastUserMessage(messages: IncomingMessage[]): string | null {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i]?.role === "user" && messages[i].content?.trim()) {
      return messages[i].content.trim();
    }
  }
  return null;
}

function toChatMessages(system: string, history: IncomingMessage[]): ChatMessage[] {
  const out: ChatMessage[] = [{ role: "system", content: system }];
  for (const m of history) {
    if (m.role === "user" || m.role === "assistant") {
      const content = String(m.content ?? "").slice(0, 24_000);
      if (content.trim()) out.push({ role: m.role, content });
    }
  }
  return out;
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const projectSlug = (body as { projectSlug?: string }).projectSlug;
  const messages = (body as { messages?: IncomingMessage[] }).messages;

  if (!projectSlug || typeof projectSlug !== "string") {
    return NextResponse.json({ error: "projectSlug is required." }, { status: 400 });
  }
  if (!isProjectSlug(projectSlug)) {
    return NextResponse.json({ error: "Unknown project." }, { status: 404 });
  }

  const project = getProjectBySlug(projectSlug);
  if (!project) {
    return NextResponse.json({ error: "Unknown project." }, { status: 404 });
  }
  if (!Array.isArray(messages) || messages.length === 0) {
    return NextResponse.json({ error: "messages array is required." }, { status: 400 });
  }

  const userQuestion = lastUserMessage(messages);
  if (!userQuestion) {
    return NextResponse.json({ error: "A user message is required." }, { status: 400 });
  }

  let chunks: Awaited<ReturnType<typeof retrieveForQuery>>;
  try {
    chunks = await retrieveForQuery(projectSlug, userQuestion);
  } catch (e) {
    const detail = e instanceof Error ? e.message : "Retrieval failed.";
    return NextResponse.json({ error: "HydraDB retrieval failed.", detail }, { status: 503 });
  }

  const sources = Array.from(new Set(chunks.map((c) => c.sourceLabel).filter(Boolean)));
  const groundedUserPrompt = buildGroundedUserPrompt({
    project,
    userQuestion,
    chunks,
  });

  const historyForModel = [...messages];
  const lastUserIndex = historyForModel.map((m, i) => ({ m, i })).filter((x) => x.m.role === "user").pop()?.i;
  if (lastUserIndex !== undefined) {
    historyForModel[lastUserIndex] = { role: "user", content: groundedUserPrompt };
  }

  let kimi;
  try {
    kimi = requireKimi();
  } catch (e) {
    const detail = e instanceof Error ? e.message : "Kimi configuration error.";
    return NextResponse.json({ error: detail }, { status: 503 });
  }

  let kimiBody: ReadableStream<Uint8Array>;
  try {
    kimiBody = await streamKimiChat({
      apiKey: kimi.apiKey,
      baseUrl: kimi.baseUrl,
      model: kimi.model,
      messages: toChatMessages(getSystemPrompt(), historyForModel.slice(-16)),
      temperature: 0.35,
    });
  } catch (e) {
    const detail = e instanceof Error ? e.message : "Kimi request failed.";
    return NextResponse.json({ error: detail }, { status: 502 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      controller.enqueue(encoder.encode(`${JSON.stringify({ type: "meta", sources })}\n`));
      try {
        for await (const delta of iterateKimiTextStream(kimiBody)) {
          controller.enqueue(encoder.encode(`${JSON.stringify({ type: "delta", text: delta })}\n`));
        }
      } catch (e) {
        const message = e instanceof Error ? e.message : "Stream error.";
        controller.enqueue(encoder.encode(`${JSON.stringify({ type: "error", message })}\n`));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
