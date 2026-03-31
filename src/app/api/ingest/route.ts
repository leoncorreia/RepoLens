import { NextResponse, type NextRequest } from "next/server";
import { getProjectBySlug, isProjectSlug } from "@/data/projects";
import { serverEnv, requireHydra } from "@/lib/env";
import { ingestProjectToHydra } from "@/lib/ingestion";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const secret = serverEnv.ingestSecret();
  if (!secret) {
    return NextResponse.json(
      { error: "INGEST_SECRET is not configured on the server." },
      { status: 503 },
    );
  }

  const auth = req.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
  if (token !== secret) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let body: { projectSlug?: string };
  try {
    body = (await req.json()) as { projectSlug?: string };
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const slug = body.projectSlug;
  if (!slug || !isProjectSlug(slug)) {
    return NextResponse.json({ error: "Invalid projectSlug." }, { status: 400 });
  }

  const project = getProjectBySlug(slug);
  if (!project) {
    return NextResponse.json({ error: "Unknown project." }, { status: 404 });
  }

  let hydra;
  try {
    hydra = requireHydra();
  } catch (e) {
    return NextResponse.json(
      {
        error: "HydraDB is not configured.",
        detail: e instanceof Error ? e.message : String(e),
      },
      { status: 503 },
    );
  }

  try {
    const result = await ingestProjectToHydra({
      project,
      slug,
      hydra,
      githubToken: serverEnv.githubToken(),
    });
    return NextResponse.json({ ok: true, result });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
