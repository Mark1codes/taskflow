"use client"

import { useState, useEffect, useRef } from "react"
import { Play, Pause, RotateCcw, CheckCircle2, Timer, ChevronDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"

export const DEFAULT_FOCUS_MINUTES = 25

interface FocusModeProps {
  task: any
  onClose: (minutesSpent: number) => void
  onComplete: (minutesSpent: number) => void
}

export function FocusMode({ task, onClose, onComplete }: FocusModeProps) {
  const [focusTimeSetting, setFocusTimeSetting] = useState(DEFAULT_FOCUS_MINUTES * 60)
  const BREAK_TIME = 5 * 60 // 5 minutes in seconds

  const [timeLeft, setTimeLeft] = useState(focusTimeSetting)
  const [isActive, setIsActive] = useState(false)
  const [mode, setMode] = useState<'focus' | 'break'>('focus')
  const [totalSecondsSpent, setTotalSecondsSpent] = useState(0)

  const audio = useRef<AudioContext | null>(null)
  const [notice, setNotice] = useState("")
  useEffect(() => () => {
    void audio.current?.close()
    audio.current = null
  }, [])

  const handleSettingChange = (minutes: number) => {
    const seconds = minutes * 60
    setFocusTimeSetting(seconds)
    if (mode === 'focus') {
      setTimeLeft(seconds)
      setIsActive(false)
    }
  }

  useEffect(() => {
    let interval: NodeJS.Timeout
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(t => t - 1)
        if (mode === 'focus') {
          setTotalSecondsSpent(s => s + 1)
        }
      }, 1000)
    } else if (isActive && timeLeft === 0) {
      const message = mode === "focus" ? "Focus complete. Time for a break." : "Break complete. Ready to focus?"
      setNotice(message)
      try {
        const ctx = audio.current
        if (!ctx || ctx.state !== "running") throw new Error()
        // A short bell with a softer overtone and a smooth decay.
        for (const [frequency, volume] of [[880, 0.16], [1760, 0.04]]) {
          const tone = ctx.createOscillator()
          const gain = ctx.createGain()
          const now = ctx.currentTime
          tone.frequency.value = frequency
          gain.gain.setValueAtTime(0, now)
          gain.gain.linearRampToValueAtTime(volume, now + 0.012)
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.3)
          tone.connect(gain).connect(ctx.destination)
          tone.start(now)
          tone.stop(now + 1.35)
        }
      } catch {
        setNotice(message + " Sound unavailable.")
      }

      // Auto-switch mode
      setIsActive(false)
      if (mode === 'focus') {
        setMode('break')
        setTimeLeft(BREAK_TIME)
      } else {
        setMode('focus')
        setTimeLeft(focusTimeSetting)
      }
    }
    return () => clearInterval(interval)
  }, [isActive, timeLeft, mode, focusTimeSetting])

  const toggleTimer = () => {
    if (!isActive) {
      setNotice("")
      // Unlock audio from a user gesture, before the timer runs.
      try {
        audio.current ??= new AudioContext()
        void audio.current.resume().catch(() => setNotice("Sound unavailable. Watch for the timer alert."))
      } catch {
        setNotice("Sound unavailable. Watch for the timer alert.")
      }
    }
    setIsActive(!isActive)
  }
  const stopTimer = () => {
    setIsActive(false)
    setTimeLeft(mode === 'focus' ? focusTimeSetting : BREAK_TIME)
  }

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  const progress = mode === 'focus' 
    ? ((focusTimeSetting - timeLeft) / focusTimeSetting) * 100 
    : ((BREAK_TIME - timeLeft) / BREAK_TIME) * 100

  const duration = mode === "focus" ? focusTimeSetting : BREAK_TIME
  const [choosing, setChoosing] = useState(false)
  const choose = (minutes:number) => {
    if (Number.isSafeInteger(minutes * 60) && minutes > 0) handleSettingChange(minutes)
    setChoosing(false)
  }

  return <Dialog open onOpenChange={open => !open && onClose(Math.ceil(totalSecondsSpent / 60))}>
    <DialogContent className="studio-focus flex h-[100dvh] w-screen max-w-none flex-col gap-0 overflow-y-auto border-0 bg-card p-0 sm:rounded-none">
      <header className="flex items-center gap-2 border-b px-6 py-4 text-sm font-medium">
        <Timer size={17}/> Focus mode
        <span className="ml-auto mr-8 text-xs tabular-nums text-muted-foreground">{formatTime(totalSecondsSpent)} focused</span>
      </header>
      <section className="my-auto flex flex-col items-center gap-6 px-5 py-8 text-center">
        <div className="max-w-xl [overflow-wrap:anywhere]">
          <DialogTitle className="text-3xl font-semibold leading-tight tracking-[-0.045em] sm:text-4xl">{task.title}</DialogTitle>
          <DialogDescription className="mt-2 line-clamp-2 leading-relaxed">{task.description || "Focus on this task until the next break."}</DialogDescription>
        </div>
        <div className="relative grid aspect-square w-[min(78vw,43vh,380px)] place-items-center">
          <svg viewBox="0 0 320 320" className="absolute inset-0 size-full" aria-hidden="true">
            <circle cx="160" cy="160" r="153" stroke="currentColor" opacity=".07" strokeWidth="7" fill="none"/>
            <circle cx="160" cy="160" r="153" stroke="#278453" strokeWidth="7" strokeLinecap="round" fill="none"
              pathLength="100" strokeDasharray="100" strokeDashoffset={progress} transform="rotate(-90 160 160)" className="transition-all duration-500"/>
            {Array.from({length:60}, (_,i) => <path key={i} transform={"rotate("+i*6+" 160 160)"} d={i%5 ? "M160 19v4" : "M160 19v9"}
              stroke="currentColor" opacity={i%5 ? .2 : .55} strokeWidth="1.5"/>)}
          </svg>
          <div className="relative space-y-2">
            <p className="text-sm font-medium text-muted-foreground">{mode === "break" ? "Break" : isActive ? "Focusing" : timeLeft === duration ? "Focus" : "Paused"}</p>
            <div role="timer" className="text-[min(15vw,8vh,74px)] font-medium leading-none tracking-tighter tabular-nums">{formatTime(timeLeft)}</div>
            {mode === "focus" && <Popover open={choosing} onOpenChange={setChoosing}>
              <PopoverTrigger asChild><Button size="sm" variant="ghost" className="gap-1">{focusTimeSetting/60} min <ChevronDown size={14}/></Button></PopoverTrigger>
              <PopoverContent className="w-60 space-y-3">
                <div className="grid grid-cols-3 gap-1">{[15,25,45,60,90,120].map(m =>
                  <Button key={m} variant={focusTimeSetting === m*60 ? "default":"ghost"} size="sm" onClick={()=>choose(m)}>{m}m</Button>)}</div>
                <form className="flex gap-2" onSubmit={event=>{event.preventDefault(); choose(Number(new FormData(event.currentTarget).get("minutes")))}}>
                  <Input required name="minutes" type="number" min={1} aria-label="Custom minutes" placeholder="Minutes"/><Button type="submit">Set</Button>
                </form>
              </PopoverContent>
            </Popover>}
          </div>
        </div>
        <p role="status" className="text-sm text-emerald-700 empty:hidden">{notice}</p>
        <div className="flex items-center gap-3">
          <Button variant="outline" aria-label="Reset timer" title="Reset timer" onClick={stopTimer}><RotateCcw size={16}/></Button>
          <Button className="min-w-32 gap-2" onClick={toggleTimer}>
            {isActive ? <Pause size={15}/> : <Play size={15}/>}
            {isActive ? "Pause" : timeLeft !== duration ? "Resume" : mode === "focus" ? "Start focus" : "Start break"}
          </Button>
        </div>
        <Button variant="ghost" className="gap-2" onClick={()=>onComplete(Math.ceil(totalSecondsSpent/60))}><CheckCircle2 size={16}/>Mark task complete</Button>
      </section>
    </DialogContent>
  </Dialog>
}
