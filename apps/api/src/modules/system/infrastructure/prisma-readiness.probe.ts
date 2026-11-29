import type { PrismaClient } from "@hooma/database";
import type { ReadinessProbe } from "../application/readiness.service.js";

export class PrismaReadinessProbe implements ReadinessProbe {
  constructor(private readonly database: PrismaClient) {}

  async check(): Promise<void> {
    try {
      await this.database.$queryRaw`SELECT 1`;
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      const reason = /tenant or user not found/i.test(message)
        ? "pooler_tenant_or_user_not_found"
        : /query engine|query compiler/i.test(message)
          ? "prisma_engine"
          : /certificate|\bTLS\b|\bSSL\b/i.test(message)
            ? "tls"
            : /authentication failed|password authentication/i.test(message)
              ? "authentication"
              : /reach database|connect to|timed?\s*out/i.test(message)
                ? "connection"
                : "unknown";
      console.warn("PostgreSQL readiness check failed", { reason });
      throw error;
    }
  }
}
