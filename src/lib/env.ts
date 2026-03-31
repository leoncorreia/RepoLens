function optional(name: string): string | undefined {
  const v = process.env[name];
  return v?.trim() || undefined;
}

function normalizeKimiModel(input: string): string {
  const v = input.trim();
  if (!v) return v;

  const lower = v.toLowerCase();
  // The API expects `kimi-k2.5`. Some platforms expose `moonshotai/Kimi-K2.5`.
  if (
    lower === "moonshotai/kimi-k2.5" ||
    lower === "moonshotai/kimi-k2-5" ||
    lower === "moonshotai/kimi-k2_5" ||
    lower === "kimi-k2.5" ||
    lower === "kimi-k2-5" ||
    lower === "kimi-k2_5"
  ) {
    return "kimi-k2.5";
  }

  return v;
}

export const serverEnv = {
  // Moonshot/Kimi credentials: some dashboards label this as "GMI API key".
  // We treat it as the bearer token for `https://api.moonshot.ai/v1/chat/completions`.
  kimiApiKey: () =>
    optional("GMI_API_KEY") ??
    optional("KIMI_API_KEY") ??
    optional("MOONSHOT_API_KEY") ??
    "",
  kimiBaseUrl: () =>
    optional("KIMI_BASE_URL") ?? "https://api.moonshot.ai/v1",
  kimiModel: () =>
    normalizeKimiModel(optional("KIMI_MODEL") ?? "kimi-k2.5"),
  hydraApiKey: () => optional("HYDRADB_API_KEY") ?? "",
  hydraBaseUrl: () => optional("HYDRADB_BASE_URL") ?? "https://api.hydradb.com",
  hydraTenantId: () => optional("HYDRADB_TENANT_ID") ?? "",
  githubToken: () => optional("GITHUB_TOKEN"),
  ingestSecret: () => optional("INGEST_SECRET"),
};

export function requireKimi(): { apiKey: string; baseUrl: string; model: string } {
  const apiKey = serverEnv.kimiApiKey();
  if (!apiKey) {
    throw new Error("GMI_API_KEY (or KIMI_API_KEY / MOONSHOT_API_KEY) is required for chat.");
  }
  return {
    apiKey,
    baseUrl: serverEnv.kimiBaseUrl(),
    model: serverEnv.kimiModel(),
  };
}

export function requireHydra(): {
  apiKey: string;
  baseUrl: string;
  tenantId: string;
} {
  const apiKey = serverEnv.hydraApiKey();
  const tenantId = serverEnv.hydraTenantId();
  if (!apiKey || !tenantId) {
    throw new Error("HYDRADB_API_KEY and HYDRADB_TENANT_ID are required for retrieval.");
  }
  return {
    apiKey,
    baseUrl: serverEnv.hydraBaseUrl(),
    tenantId,
  };
}
