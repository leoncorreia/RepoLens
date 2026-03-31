import type { ProjectSlug } from "@/data/projects";

export interface AppKnowledgeItem {
  id: string;
  tenant_id: string;
  sub_tenant_id: string;
  title: string;
  source: string;
  description: string;
  url: string;
  timestamp: string;
  content: { text: string };
  metadata: Record<string, string>;
  additional_metadata: Record<string, string>;
  relations: { hydradb_source_ids: string[] };
}

export interface HydraChunk {
  chunk_uuid?: string;
  id?: string;
  chunk_content?: string;
  source_title?: string;
  source_type?: string;
  relevancy_score?: number;
}

export interface FullRecallResponse {
  chunks?: HydraChunk[];
  graph_context?: unknown;
}

export class HydraDbClient {
  constructor(
    private readonly apiKey: string,
    private readonly baseUrl: string,
  ) {}

  private async request<T>(
    path: string,
    body: unknown,
  ): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`HydraDB ${path} failed: ${res.status} ${text.slice(0, 500)}`);
    }
    return res.json() as Promise<T>;
  }

  async ensureTenant(tenantId: string): Promise<void> {
    await this.request("/tenants/create", { tenant_id: tenantId });
  }

  async uploadAppKnowledge(items: AppKnowledgeItem[]): Promise<void> {
    if (items.length === 0) return;
    await this.request("/ingestion/upload_knowledge", {
      app_knowledge: items,
    });
  }

  async fullRecall(params: {
    tenantId: string;
    subTenantId: string;
    query: string;
    maxResults?: number;
    mode?: "fast" | "thinking";
    alpha?: number | "auto";
  }): Promise<FullRecallResponse> {
    return this.request<FullRecallResponse>("/recall/full_recall", {
      tenant_id: params.tenantId,
      sub_tenant_id: params.subTenantId,
      query: params.query,
      max_results: params.maxResults ?? 12,
      mode: params.mode ?? "fast",
      alpha: params.alpha ?? 0.85,
    });
  }
}

export function subTenantForProject(slug: ProjectSlug): string {
  return slug;
}
