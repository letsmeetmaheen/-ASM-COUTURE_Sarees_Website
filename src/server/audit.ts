import "server-only";
import { sql } from "@/lib/db";
export async function audit(actorId: string | null, action: string, entity: string, entityId: string | null, details: Record<string, unknown> = {}) {
  await sql`insert into audit_logs (actor_id, action, entity, entity_id, details) values (${actorId}, ${action}, ${entity}, ${entityId}, ${sql.json(details as never)})`;
}
