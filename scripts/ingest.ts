import "dotenv/config";
import { PROJECTS, type ProjectSlug } from "../src/data/projects";
import { serverEnv, requireHydra } from "../src/lib/env";
import { ingestProjectToHydra } from "../src/lib/ingestion";

async function main() {
  const slug = (process.argv[2] ?? "analytics-projects") as ProjectSlug;
  if (!(slug in PROJECTS)) {
    console.error("Unknown slug:", slug);
    process.exit(1);
  }

  const hydra = requireHydra();
  const project = PROJECTS[slug];

  console.log("Ingesting", slug, "→ tenant", hydra.tenantId);
  const result = await ingestProjectToHydra({
    project,
    slug,
    hydra,
    githubToken: serverEnv.githubToken(),
  });

  console.log(JSON.stringify(result, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
