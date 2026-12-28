import supabase from "@/utils/supabase"

// Re-read the rows before retrying a partial write. Only remove people who
// were present when the editor opened, preserving concurrent invitations.
export async function saveAssignments(
  taskId: string, ownerId: string, selected: { id: string; full_name: string }[], original: string[] = []
) {
  const read = async () => {
    const { data, error } = await supabase.from("task_assignees").select("*").eq("task_id", taskId)
    if (error) throw error
    return data
  }
  const rows = await read()
  const wanted = new Set(selected.map(user => user.id))
  const missing = selected.filter(user => !rows.some(row => row.user_id === user.id))
  const removed = original.filter(id => !wanted.has(id) && rows.some(row => row.user_id === id))
  if (missing.length) {
    const { error } = await supabase.from("task_assignees").insert(missing.map(user => ({
      task_id: taskId, user_id: user.id, user_name: user.full_name,
      status: user.id === ownerId ? "accepted" : "pending",
    })))
    if (error) throw error
  }
  if (removed.length) {
    const { error } = await supabase.from("task_assignees").delete().eq("task_id", taskId).in("user_id", removed)
    if (error) throw error
  }
  const saved = missing.length || removed.length ? await read() : rows
  if (selected.some(user => !saved.some(row => row.user_id === user.id)) ||
      saved.some(row => removed.includes(row.user_id))) throw new Error("Assignment changes were not saved.")
  return saved
}
