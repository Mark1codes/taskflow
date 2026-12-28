// Older Add Task forms saved date-only values at midnight UTC. Explicitly
// timed records take precedence, even when their UTC time happens to be 00:00.
export function normalizeDeadline<T extends { due_date?: string | null; due_date_only?: boolean | null }>(task: T): T {
  const value = task.due_date
  if (!value || value.length === 10) return task
  const date = new Date(value)
  if (!Number.isFinite(+date)) return task
  const iso = date.toISOString()
  if (task.due_date_only ?? iso.endsWith("T00:00:00.000Z")) {
    return { ...task, due_date: iso.slice(0, 10) }
  }
  return task
}

export function deadlineInput(value?: string | null) {
  if (!value || value.length === 10) return value || ""
  const date = new Date(value)
  if (!Number.isFinite(+date)) return ""
  return new Date(+date - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export function deadlineChanges(original: string | null, input: string) {
  // Omit untouched fields to preserve seconds, offsets and ambiguous DST times.
  if (deadlineInput(original) === input) return {}
  if (!input) return { due_date: null, due_date_only: false }
  if (input.length === 10) return { due_date: input, due_date_only: true }
  const date = new Date(input)
  if (!Number.isFinite(+date) || deadlineInput(date.toISOString()) !== input) {
    throw new Error("Choose a valid local time for this date.")
  }
  return { due_date: date.toISOString(), due_date_only: false }
}
