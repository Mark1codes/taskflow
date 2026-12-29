"use client"

import { useEffect, useRef, useState } from "react"
import { Bell, BellOff, CalendarDays, CheckCircle2, Circle, Expand, Maximize2, Minimize2, Minus, Pause, Play, RotateCcw, SkipForward, Timer, Waves, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { AssistantMascot } from "../ai/assistant-mascot"
import { dayKey, dayLabel } from "./studio"
import { readFocus, resetPhase, snapshot, writeFocus, type FocusState } from "./focus-session"
import { useFocusAudio } from "./focus-audio"

export { DEFAULT_FOCUS_MINUTES } from "./focus-session"

interface FocusModeProps {
  userId: string
  task: {
    id: string; title: string; description?: string; priority: string; category: string; due_date: string
    subtasks?: { id: string; title: string; completed: boolean }[]
  }
  mini: boolean
  onMinimize: (mini: boolean) => void
  onSave: (minutes: number, complete: boolean) => Promise<boolean>
  onClose: () => void
}

function clock(ms: number) {
  const seconds = Math.ceil(ms / 1000)
  return String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0")
}

function duration(ms: number) {
  const minutes = Math.floor(ms / 60000)
  if (!minutes && ms > 0) return Math.floor(ms / 1000) + "s"
  return (minutes >= 60 ? Math.floor(minutes / 60) + "h " : "") + minutes % 60 + "m"
}

export function FocusMode({ task, userId, mini, onMinimize, onSave, onClose }: FocusModeProps) {
  const [state, setState] = useState(() => {
    const saved = readFocus(userId)
    return saved.taskId === task.id ? saved : { ...resetPhase(saved, "focus"), taskId: task.id, spent: 0 }
  })
  const [now, setNow] = useState(Date.now)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState("")
  const [stored, setStored] = useState(true)
  const [quiet, setQuiet] = useState(false)
  const [full, setFull] = useState(false)
  const enteredFull = useRef(false)
  const closing = useRef(false)
  const notified = useRef<number | null>(null)
  const running = state.started !== null
  const resting = state.phase === "break"
  const { unlock, ring } = useFocusAudio(state.ambient && running && !resting)
  const { remaining, paused, finished } = snapshot(state, now)
  const fraction = remaining / (state[state.phase] * 60000)
  const due = dayKey(task.due_date)

  useEffect(() => {
    if (!closing.current) setStored(writeFocus(userId, state))
  }, [state, userId])
  useEffect(() => {
    const tick = () => setNow(Date.now())
    tick()
    const id = window.setInterval(tick, running ? 500 : 30000)
    document.addEventListener("visibilitychange", tick)
    return () => {
      clearInterval(id)
      document.removeEventListener("visibilitychange", tick)
    }
  }, [running])

  useEffect(() => {
    if (!finished || notified.current === state.started) return
    notified.current = state.started
    const message = resting ? "Break complete. Ready to focus?" : "Focus complete. Time for a break."
    setState(resetPhase(paused, resting ? "focus" : "break"))
    setNotice(message + (ring(state.sound) ? "" : " Sound unavailable."))
    if (state.notifications && document.hidden && "Notification" in window && Notification.permission === "granted") {
      try { new Notification("TaskFlow", { body: message, tag: "taskflow-focus" }) }
      catch { setNotice(message + " Browser alert unavailable.") }
    }
  }, [finished, state, paused, resting, ring])

  useEffect(() => {
    if (!running || mini) { setQuiet(false); return }
    let timer: number
    function wake() {
      setQuiet(false)
      clearTimeout(timer)
      timer = window.setTimeout(() => setQuiet(true), 5000)
    }
    wake()
    window.addEventListener("pointermove", wake)
    window.addEventListener("pointerdown", wake)
    window.addEventListener("keydown", wake)
    return () => {
      clearTimeout(timer)
      window.removeEventListener("pointermove", wake)
      window.removeEventListener("pointerdown", wake)
      window.removeEventListener("keydown", wake)
    }
  }, [running, mini])

  useEffect(() => {
    const sync = () => setFull(Boolean(document.fullscreenElement))
    sync()
    document.addEventListener("fullscreenchange", sync)
    return () => {
      document.removeEventListener("fullscreenchange", sync)
      leaveFull()
    }
  }, [])

  function leaveFull() {
    if (enteredFull.current && document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    enteredFull.current = false
  }

  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else { await document.documentElement.requestFullscreen(); enteredFull.current = true }
    } catch { setNotice("Full screen is unavailable in this browser.") }
  }

  function toggle() {
    const at = Date.now()
    setNow(at)
    setNotice("")
    if (running) setState(snapshot(state, at).paused)
    else {
      unlock()
      setState({ ...state, started: at })
    }
  }

  function reset(skip = false) {
    setState(resetPhase(snapshot(state, Date.now()).paused, skip ? "focus" : state.phase))
    setNotice("")
  }

  async function end(complete: boolean) {
    if (closing.current) return
    closing.current = true
    const final = snapshot(state, Date.now()).paused
    writeFocus(userId, final)
    setState(final)
    setSaving(true)
    const minutes = Math.ceil(final.spent / 60000)
    if ((minutes || complete) && !await onSave(minutes, complete)) {
      closing.current = false
      setSaving(false)
      setNotice("Couldn’t save your session. Your timer is paused. Try again.")
      onMinimize(false)
      return
    }
    writeFocus(userId, { ...resetPhase(final, "focus"), taskId: null, spent: 0 })
    onClose()
  }

  async function toggleNotifications() {
    if (state.notifications) { setState({ ...state, notifications: false }); return }
    try {
      if ("Notification" in window && await Notification.requestPermission() === "granted") {
        setState(prev => ({ ...prev, notifications: true }))
        setNotice("")
        return
      }
    } catch { /* Browser does not support desktop alerts. */ }
    setNotice("Allow notifications in your browser to receive timer alerts.")
  }

  const action = running ? "Pause" : state.elapsed ? "Resume" : resting ? "Start break" : "Start focus"
  const ActionIcon = running ? Pause : Play
  const fade = quiet ? "opacity-50 transition-opacity hover:opacity-100 focus-within:opacity-100" : "transition-opacity"
  const icon = "grid size-10 shrink-0 place-items-center rounded-lg hover:bg-muted focus-visible:outline-2"

  if (mini) return (
    <aside aria-label="Focus timer" className="fixed bottom-4 right-4 z-40 flex w-[min(360px,calc(100vw-2rem))] items-center gap-1 rounded-2xl border bg-card p-2 shadow-xl">
      <button className="min-w-0 flex-1 rounded-lg px-3 py-1 text-left hover:bg-muted" onClick={() => onMinimize(false)}>
        <span className="block truncate text-xs text-muted-foreground">{resting ? "Break" : task.title}</span>
        <span className="text-xl font-semibold tabular-nums">{clock(remaining)}</span>
      </button>
      <Button size="icon" aria-label={action} onClick={toggle} disabled={saving}><ActionIcon size={16}/></Button>
      <button className={icon} aria-label="Expand timer" onClick={() => onMinimize(false)}><Expand size={16}/></button>
      <button className={icon} aria-label="End session" onClick={() => end(false)}><X size={16}/></button>
    </aside>
  )

  return <Dialog open onOpenChange={open => { if (!open) void end(false) }}>
    <DialogContent aria-busy={saving} className="studio-focus flex h-[100dvh] w-screen max-w-none flex-col gap-0 overflow-y-auto border-0 bg-card p-0 sm:rounded-none [&>button:last-child]:top-6 aria-busy:pointer-events-none">
      <header className={"flex min-h-16 items-center gap-1 border-b pl-4 pr-12 sm:pl-8 " + fade}>
        <Timer size={18} className="text-emerald-700"/>
        <span className="ml-1 mr-auto text-sm font-medium">Focus mode</span>
        <button className={icon} title="Ambient noise" aria-label="Ambient noise" aria-pressed={state.ambient}
          onClick={() => { unlock(); setState({ ...state, ambient: !state.ambient }) }}>
          <Waves size={18} className={state.ambient ? "text-emerald-700" : "text-muted-foreground"}/>
        </button>
        <button className={icon} title="Browser notifications" aria-label="Browser notifications" aria-pressed={state.notifications} onClick={toggleNotifications}>
          {state.notifications ? <Bell size={17} className="text-emerald-700"/> : <BellOff size={17}/>}
        </button>
        {document.fullscreenEnabled && <button className={icon} aria-label={full ? "Exit full screen" : "Full screen"} onClick={fullscreen}>
          {full ? <Minimize2 size={17}/> : <Maximize2 size={17}/>}
        </button>}
        <button className={icon} title="Minimize timer" aria-label="Minimize timer" onClick={() => { leaveFull(); onMinimize(true) }}><Minus size={18}/></button>
      </header>

      <div className="mx-auto my-auto grid w-full max-w-5xl items-center gap-8 px-5 py-7 sm:px-10 md:grid-cols-[1fr_1.15fr] md:gap-12">
        <div className="contents md:block md:min-w-0">
          <div className="text-center md:text-left">
            <div className="mb-4 flex flex-wrap items-center justify-center gap-3 text-xs text-muted-foreground md:justify-start">
              {task.category && <span>{task.category}</span>}
              {task.priority && <span className="capitalize">{task.priority} priority</span>}
              {due && <span className="inline-flex items-center gap-1"><CalendarDays size={13}/>{dayLabel(due)}</span>}
            </div>
            <DialogTitle className="text-balance text-2xl font-semibold leading-tight tracking-[-.04em] [overflow-wrap:anywhere] sm:text-4xl">{task.title}</DialogTitle>
            <DialogDescription className="mt-3 line-clamp-3 text-sm leading-6 [overflow-wrap:anywhere]">
              {task.description || "Focus on this task until the next break."}
            </DialogDescription>
          </div>
          <div className={"order-last md:mt-7 " + fade}>
            {!!task.subtasks?.length && <ul className="mb-6 max-h-36 divide-y overflow-y-auto border-y">
              {task.subtasks.map(step => <li key={step.id} className="flex items-center gap-3 py-3 text-sm [overflow-wrap:anywhere]">
                {step.completed ? <CheckCircle2 className="shrink-0 text-emerald-700" size={16}/> : <Circle className="shrink-0 text-muted-foreground" size={16}/>}
                <span className={step.completed ? "text-muted-foreground line-through" : ""}>{step.title}</span>
              </li>)}
            </ul>}
            <details className="border-y py-4">
              <summary className="cursor-pointer text-sm font-medium">Session settings</summary>
              <form className="mt-4 grid grid-cols-2 gap-3 text-xs" onSubmit={e => {
                e.preventDefault()
                const form = new FormData(e.currentTarget)
                const focus = Number(form.get("focus"))
                const rest = Number(form.get("break"))
                if (running || !Number.isInteger(focus) || !Number.isInteger(rest) || focus < 1 || rest < 1) return
                const changed = (resting ? rest : focus) !== state[state.phase]
                setState({ ...state, focus, break: rest, elapsed: changed ? 0 : state.elapsed })
                setNotice("Session lengths saved.")
              }}>
                {(["focus","break"] as const).map(kind => <label key={kind}>
                  {kind === "focus" ? "Focus" : "Break"} (min)
                  <input type="number" name={kind} required min={1} max={720} disabled={running}
                    defaultValue={state[kind]} key={state[kind]} className="mt-2 h-10 w-full rounded-md border bg-card px-3 text-sm"/>
                </label>)}
                <Button variant="outline" size="sm" className="col-span-2" disabled={running}>{running ? "Pause to change duration" : "Set durations"}</Button>
              </form>
              <label className="mt-4 flex items-center justify-between text-sm">Timer sound
                <select className="rounded-md border bg-card p-2" value={state.sound} onChange={e => {
                  const sound = e.target.value as FocusState["sound"]
                  unlock()
                  setState({ ...state, sound })
                  ring(sound)
                }}><option>Bell</option><option>Chime</option><option>Muted</option></select>
              </label>
            </details>
            <Button variant="ghost" disabled={saving} className="mt-4 w-full gap-2 md:w-auto" onClick={() => end(true)}>
              <CheckCircle2 size={16}/>Mark task complete
            </Button>
          </div>
        </div>

        <section className="flex min-w-0 flex-col items-center gap-5 text-center">
          <div className="relative grid aspect-square w-[min(77vw,46dvh,370px)] max-w-full place-items-center">
            <svg viewBox="0 0 320 320" className="absolute inset-0 size-full" aria-hidden="true">
              <circle cx="160" cy="160" r="154" stroke="currentColor" opacity=".075" strokeWidth="5" fill="none"/>
              <circle key={state.phase} cx="160" cy="160" r="154" stroke="#278453" strokeWidth="5" strokeLinecap="round" fill="none"
                pathLength="100" strokeDasharray="100" strokeDashoffset={100 * (1-fraction)} transform="rotate(-90 160 160)" className="motion-safe:transition-[stroke-dashoffset] motion-safe:duration-500"/>
              {Array.from({length:60}, (_,i) => <path key={i} transform={"rotate("+i*6+" 160 160)"} d={i%5 ? "M160 18v4" : "M160 18v10"}
                stroke="currentColor" opacity={i%5 ? .18 : .55} strokeWidth="1.5"/>)}
            </svg>
            <div key={state.phase} className="flex flex-col items-center gap-2 motion-safe:animate-in motion-safe:fade-in">
              {resting && <AssistantMascot size={36}/>}
              <p className="text-sm font-medium text-emerald-700">{!running && state.elapsed ? "Paused" : resting ? "Break" : running ? "Focusing" : "Focus"}</p>
              <div role="timer" className="text-[min(13vw,7dvh,62px)] font-medium leading-none tracking-tighter tabular-nums">{clock(remaining)}</div>
              <p className="text-xs text-muted-foreground">{running ? "Ends " + new Date(now + remaining).toLocaleTimeString([], {hour:"numeric",minute:"2-digit"}) : state[state.phase] + " min"}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button className={icon} disabled={saving} title="Reset timer" aria-label="Reset timer" onClick={() => reset()}><RotateCcw size={17}/></button>
            <Button className="min-w-36 gap-2" disabled={saving} onClick={toggle}><ActionIcon size={16}/>{action}</Button>
            {resting ? <button className={icon} disabled={saving} title="Skip break" aria-label="Skip break" onClick={() => reset(true)}><SkipForward size={18}/></button>
              : <span className="size-10"/>}
          </div>
          <div className="flex min-h-8 flex-wrap items-center justify-center gap-1">
          {!resting && !running && !state.elapsed ? <>
            {[15,25,45,60,90,120].map(minutes => <button key={minutes} aria-pressed={state.focus === minutes}
              className="rounded-md px-2 py-2 text-xs text-muted-foreground hover:bg-muted aria-pressed:bg-muted aria-pressed:text-foreground"
              onClick={() => setState({ ...state, focus: minutes })}>{minutes}m</button>)}
          </> : <span className="text-xs text-muted-foreground">{resting ? "Take a moment to stretch." : "Next up · " + state.break + " min break"}</span>}
          </div>
          <p className="text-xs text-muted-foreground">{state.focus} min focus · {state.break} min break</p>
          <p role="status" className="text-sm empty:hidden">{notice}</p>
          {!stored && <p className="text-xs">Browser storage unavailable. Refreshing will end this session.</p>}
        </section>
      </div>
      <footer className={"border-t px-4 py-5 " + fade}>
        <dl className="mx-auto grid max-w-2xl grid-cols-3 divide-x text-center text-xs text-muted-foreground">
          {[["Today’s focus", duration(paused.daily)], ["Sessions today", paused.sessions], ["This session", duration(paused.spent)]].map(([label,value]) =>
            <div key={label}><dt>{label}</dt><dd className="mt-1 flex items-center justify-center gap-2 text-base font-medium tabular-nums text-foreground">{value}
              {label === "Sessions today" && <span aria-hidden="true" className="hidden gap-1 sm:flex">
                {[0,1,2,3].map(i => <span key={i} className={"size-2 rounded-full " + (i < Math.min(paused.sessions,4) ? "bg-emerald-700" : "bg-muted")}/>)}
              </span>}
            </dd></div>)}
        </dl>
      </footer>
    </DialogContent>
  </Dialog>
}
