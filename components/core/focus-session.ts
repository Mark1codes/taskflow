export const DEFAULT_FOCUS_MINUTES = 25

export type FocusState = {
  taskId: string | null
  focus: number
  break: number
  phase: "focus" | "break"
  started: number | null
  elapsed: number
  spent: number
  day: string
  daily: number
  sessions: number
  sound: "Bell" | "Chime" | "Muted"
  ambient: boolean
  notifications: boolean
}

const key = (userId: string) => "taskflow.focus.v1." + userId
const date = (now: number) => new Date(now).toDateString()

export function readFocus(userId: string): FocusState {
  const initial: FocusState = {
    taskId: null, focus: DEFAULT_FOCUS_MINUTES, break: 5, phase: "focus",
    started: null, elapsed: 0, spent: 0, day: date(Date.now()), daily: 0,
    sessions: 0, sound: "Bell", ambient: false, notifications: false,
  }
  try {
    const saved = JSON.parse(localStorage.getItem(key(userId)) || "null")
    if (saved && ["focus", "break"].includes(saved.phase) &&
      [saved.focus, saved.break].every(n => Number.isInteger(n) && n > 0) &&
      [saved.elapsed, saved.spent, saved.daily, saved.sessions, saved.started ?? 0].every(Number.isFinite)) {
      return { ...initial, ...saved }
    }
  } catch { /* Storage is optional. */ }
  return initial
}

export function writeFocus(userId: string, state: FocusState) {
  try {
    localStorage.setItem(key(userId), JSON.stringify(state))
    return true
  } catch { return false }
}

export function resetPhase(state: FocusState, phase: FocusState["phase"]): FocusState {
  return { ...state, phase, started: null, elapsed: 0 }
}

// Only commit a running interval on pause or expiry. Refreshes replay the same
// interval from its start, capped at the planned end even after a long sleep.
export function snapshot(state: FocusState, now: number) {
  const day = date(now)
  const end = (state.started ?? now) + state[state.phase] * 60000 - state.elapsed
  const until = Math.min(end, now)
  const start = state.started ?? until
  const delta = Math.max(0, until - start)
  const focus = state.phase === "focus"
  const midnight = new Date(now).setHours(0, 0, 0, 0)
  const finished = state.started !== null && now >= end
  const paused: FocusState = {
    ...state, started: null, day,
    elapsed: state.elapsed + delta,
    spent: state.spent + (focus ? delta : 0),
    daily: (day === state.day ? state.daily : 0) + (focus ? Math.max(0, until - Math.max(midnight, start)) : 0),
    sessions: (day === state.day ? state.sessions : 0) + (finished && focus && end >= midnight ? 1 : 0),
  }
  return { finished, paused, remaining: Math.max(0, state[state.phase] * 60000 - paused.elapsed) }
}
