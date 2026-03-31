export type ProjectSlug = "analytics-projects";

export interface ProjectMetadata {
  slug: ProjectSlug;
  title: string;
  repoUrl: string;
  github: { owner: string; repo: string; defaultBranch: string };
  recruiterSummary: string;
  whyItMatters: string;
  techStack: string[];
  architecture: string[];
  challenges: string[];
  contributions: string[];
  futureImprovements: string[];
}

export const PROJECTS: Record<ProjectSlug, ProjectMetadata> = {
  "analytics-projects": {
    slug: "analytics-projects",
    title: "Analytics Projects",
    repoUrl: "https://github.com/leoncorreia/Analytics-Projects",
    github: {
      owner: "leoncorreia",
      repo: "Analytics-Projects",
      defaultBranch: "main",
    },
    recruiterSummary:
      "A portfolio-style monorepo of analytics and data engineering work spanning dashboards, pipelines, simulations, and applied machine learning. It showcases end-to-end thinking: from raw data and SQL through Python tooling to deployable services and BI-style storytelling.",
    whyItMatters:
      "Hiring teams get evidence of breadth (analytics, engineering, and product sense) plus depth in individual subprojects. The repository is structured so each folder is a self-contained story: data, code, and outcomes.",
    techStack: [
      "Python",
      "SQL",
      "Pandas / analytics notebooks",
      "Data pipelines & ETL patterns",
      "Dashboarding & BI workflows",
      "YAML / infra config (e.g. Render)",
      "Git for reproducible project history",
    ],
    architecture: [
      "Monorepo layout: each top-level folder is an independent analytics or engineering initiative (e.g. pipelines, simulations, sports analytics, HR analytics).",
      "Mixed modalities: notebooks and scripts for exploration; configuration files for deployment; CSV samples where relevant for BI-style exercises.",
      "Separation of concerns across projects: ingestion/transformation, modeling/analysis, and presentation are discoverable per subfolder rather than tangled in one script.",
    ],
    challenges: [
      "Keeping multiple projects coherent in one repository without cross-contamination of dependencies or confusing entry points.",
      "Balancing demonstration datasets and real pipeline patterns—some artifacts are large (for example sample retail-scale CSVs), so workflows must stay efficient and documented.",
      "Explaining business impact from technical work: translating analysis into decisions is as important as the code itself.",
    ],
    contributions: [
      "Demonstrates structured problem solving across SQL, Python, and modern analytics tooling.",
      "Shows ability to ship integrated mini-products (dashboards, services, simulations) rather than only one-off notebooks.",
      "Provides recruiters with navigable proof of work: README, per-project docs, and code that can be reviewed quickly.",
    ],
    futureImprovements: [
      "Centralize dependency management per subproject (for example requirements files or small containers) for even faster onboarding.",
      "Add lightweight automated checks (linting, formatting, or smoke tests) for the most critical pipelines.",
      "Expand documentation with ‘how to run’ cards per project and a top-level architecture diagram as the repo grows.",
    ],
  },
};

export const PROJECT_LIST: ProjectMetadata[] = Object.values(PROJECTS);

export function getProjectBySlug(slug: string): ProjectMetadata | undefined {
  return PROJECTS[slug as ProjectSlug];
}

export function isProjectSlug(slug: string): slug is ProjectSlug {
  return slug in PROJECTS;
}
