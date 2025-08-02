import { supabase } from "./supabase"

export async function logAudit(
  tableName: string,
  recordId: string,
  action: "CREATE" | "UPDATE" | "DELETE",
  actorAadId: string,
  oldValues?: any,
  newValues?: any,
) {
  try {
    await supabase.from("audit_logs").insert({
      table_name: tableName,
      record_id: recordId,
      action,
      actor_aad_id: actorAadId,
      old_values: oldValues,
      new_values: newValues,
    })
  } catch (error) {
    console.error("Failed to log audit:", error)
  }
}
