import { getPool } from "@/lib/database";
import { checkHealth } from "@/lib/health";

// Prerendered at build, this route would answer "ok" without ever reaching the database.
export const dynamic = "force-dynamic";

export function GET(): Promise<Response> {
  return checkHealth(async () => (await getPool()).query("select 1"));
}
