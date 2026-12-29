"use client"

import { useEffect, useState } from "react"
import {
  ArrowLeft, ArrowRight, Check, CheckCircle2, Clock, CornerDownLeft, FileText,
  ImageIcon, Layers, LockKeyhole, Megaphone, Monitor, Pause, Pencil, Play,
  Rocket, RotateCcw, Square, Type,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Search } from "lucide-react"

const frame = "mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24"
const heading = "text-4xl leading-[1.05] tracking-[-.03em] sm:text-5xl"
const copy = "mt-5 max-w-sm leading-6 text-slate-500"
const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
const tasks = [
  { title: "Finalize Forma v1.0", icon: Pencil, color: "bg-[#e6d7ff]", note: "Export the regular and bold font files. Check the version number in both.", owner: "Leo" },
  { title: "Prepare type specimen", icon: Type, color: "bg-[#d2e6ff]", note: "Set the alphabet, numerals and a page of body text in Forma.", owner: "Maya" },
  { title: "Build launch page", icon: ImageIcon, color: "bg-[#c8f0d8]", note: "Add the specimen and check that the web fonts load on mobile.", owner: "Alex" },
  { title: "Schedule announcement", icon: Megaphone, color: "bg-[#ffdfc2]", note: "Link the specimen in the newsletter and schedule it for Friday.", owner: "Maya" },
  { title: "Launch Forma", icon: Rocket, color: "bg-[#ffcfe0]", note: "Publish the page and test the download from a fresh browser.", owner: "Alex" },
]

function LaunchWeek() {
  const [selected, select] = useState(0)
  return (
    <section id="launch-week" className="scroll-mt-16 bg-white">
      <div className={frame}>
        <div data-reveal="" className="mb-10 flex flex-col justify-between gap-5 sm:flex-row">
          <h2 className={heading}>Map out<br />launch week.</h2>
          <p className="max-w-sm leading-6 text-slate-600">
            Follow a type studio as it gets Forma ready for Friday. Pick a task to see who owns it and what needs to happen next.
          </p>
        </div>
        <div className="overflow-hidden rounded-xl border">
          <div className="relative grid gap-3 p-4 md:grid-cols-5 md:gap-0 md:p-0 md:pb-7">
            {tasks.map(({ title, icon: Icon, color }, i) => (
              <div data-reveal="" data-delay={i * 75} key={title} className="flex items-center gap-3 md:block md:border-l md:border-dashed md:first:border-l-0">
                <div className="w-12 shrink-0 text-sm font-medium md:w-full md:border-b md:px-5 md:py-4">
                  {days[i]} <span className="block text-xs font-normal text-slate-500">Apr {21+i}</span>
                </div>
                <div className="min-w-0 flex-1 md:mx-2 md:mt-3 md:pt-[var(--offset)]" style={{ "--offset": i * 46 + "px" } as React.CSSProperties}>
                  <button onClick={() => select(i)} aria-pressed={selected === i}
                    className={cn("relative z-10 flex min-h-10 w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm font-medium transition hover:brightness-95 aria-pressed:ring-1 aria-pressed:ring-black/40 lg:gap-3",color,
                      i < 3 ? "md:w-[155%]" : i === 3 ? "md:w-[141%]" : "md:px-2")}>
                    <Icon size={16} className="shrink-0" />{title}
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div aria-live="polite" className="flex min-h-24 items-center gap-3 border-t bg-slate-50/70 p-4 text-sm sm:min-h-16 sm:px-6">
            <span className="grid size-8 shrink-0 place-items-center rounded-full border bg-white">{tasks[selected].owner[0]}</span>
            <p><strong className="mr-3 font-medium">{tasks[selected].owner}</strong><span className="text-slate-600">{tasks[selected].note}</span></p>
          </div>
        </div>
      </div>
    </section>
  )
}


function SearchDemo() {
  const [query, setQuery] = useState("")
  const [selection, setSelection] = useState<(typeof tasks)[number] | null>(null)
  const [active, setActive] = useState(0)
  const results = tasks.filter(task => task.title.toLowerCase().includes(query.trim().toLowerCase()))
  return (
    <section className="border-b bg-white bg-[linear-gradient(#00000006_1px,transparent_1px),linear-gradient(90deg,#00000006_1px,transparent_1px)] [background-size:42px_42px]">
      <div className={cn(frame,"text-center")}>
        <h2 data-reveal="" className={heading}>Jump straight to the work.</h2>
        <p data-reveal="" className="mx-auto mt-4 max-w-xl leading-7 text-neutral-600">
          In your workspace, press <kbd className="rounded border bg-white px-1.5 py-0.5 text-sm shadow-sm">Ctrl K</kbd> or <kbd className="rounded border bg-white px-1.5 py-0.5 text-sm shadow-sm">⌘ K</kbd> to find a task. Try searching the launch plan below.
        </p>
        <div data-reveal="panel" data-delay="80" className="mx-auto mt-10 min-h-[288px] max-w-lg overflow-hidden rounded-xl border bg-white text-left text-sm shadow-[0_14px_40px_#00000012]">
          {selection ? (
            <div className="p-6">
              <button className="flex items-center gap-2 text-neutral-600 hover:text-black" onClick={()=>setSelection(null)}><ArrowLeft size={16}/>Back to results</button>
              <h3 className="mb-3 mt-8 text-2xl">{selection.title}</h3>
              <p className="leading-6 text-neutral-600">{selection.note}</p>
              <p className="mt-6 border-t pt-4">Assigned to {selection.owner}</p>
            </div>
          ) : (
            <>
              <label className="flex items-center gap-2 border-b px-3">
                <Search size={16} className="text-neutral-500"/>
                <input type="search" aria-label="Search sample launch tasks" placeholder="Search tasks, e.g. Forma"
                  className="h-14 min-w-0 flex-1 bg-transparent text-base" value={query}
                  onChange={event => { setQuery(event.target.value); setActive(0) }}
                  onKeyDown={event => {
                    if (!results.length || event.nativeEvent.isComposing) return
                    if (event.key === "Enter") setSelection(results[active])
                    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                      event.preventDefault()
                      const delta = event.key === "ArrowDown" ? 1 : -1
                      setActive((active + delta + results.length) % results.length)
                    }
                  }}/>
              </label>
              <div className="p-2">
                {!results.length && <p role="status" className="py-6 text-center">No launch tasks found.</p>}
                {results.map((task, index)=>(
                  <button key={task.title} type="button" onClick={()=>setSelection(task)}
                    onMouseMove={()=>setActive(index)} onFocus={()=>setActive(index)}
                    className={cn("flex h-[43px] w-full items-center gap-3 rounded-md px-3 text-left", active === index && "bg-orange-100")}>
                    <task.icon size={17}/>{task.title}{active === index && <CornerDownLeft size={15} className="ml-auto"/>}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  )
}

const week = [
  { created: 5, completed: 1, minutes: 50 },
  { created: 3, completed: 4, minutes: 100 },
  { created: 2, completed: 5, minutes: 75 },
  { created: 4, completed: 4, minutes: 125 },
  { created: 1, completed: 7, minutes: 100 },
  { created: 0, completed: 2, minutes: 25 },
  { created: 1, completed: 1, minutes: 25 },
]

function WeekReport() {
  const [day,setDay] = useState(4)
  const total = (key: keyof (typeof week)[number]) => week.reduce((sum,row)=>sum+row[key],0)
  const focusMinutes = total("minutes")
  const focusTime = `${Math.floor(focusMinutes / 60)}h ${focusMinutes % 60}m`
  const line = (key: "created" | "completed") => week.map((row,i)=>(i===0 ? "M" : "L") + (i*100+50) + " " + (160-row[key]*20)).join(" ")
  return (
    <section>
      <div className={frame}>
        <div data-reveal="" className="flex flex-col gap-8 xl:flex-row-reverse xl:items-start xl:justify-between">
          <div className="min-w-0 xl:max-w-md">
            <h2 className={heading}>How did the week go?</h2>
            <p className={copy}>Compare new tasks with completed work. On Friday, the team finished seven tasks and added just one.</p>
          </div>
          <dl className="grid min-w-0 grid-cols-3 divide-x xl:min-w-[520px]">
            {[
              { icon: CheckCircle2, label: "Completed", value: total("completed") },
              { icon: Layers, label: "New tasks", value: total("created") },
              { icon: Clock, label: "Focus time", value: focusTime },
            ].map(({icon:Icon,label,value})=>(
              <div key={label} className="flex min-w-0 flex-col-reverse px-2 first:pl-0 sm:px-6 xl:px-8">
                <dt className="text-xs text-neutral-500 sm:text-sm">{label}</dt>
                <dd className="mb-2 flex min-w-0 items-center gap-2 whitespace-nowrap font-display text-2xl font-medium sm:text-3xl xl:text-4xl"><Icon className="size-4 shrink-0 sm:size-6"/>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="mt-14 flex flex-wrap items-center justify-between gap-3 text-sm">
          <span className="text-neutral-500">Forma · Sample week</span>
          <p aria-live="polite">{days[day]} <span className="mx-2 text-emerald-700">{week[day].completed} completed</span> {week[day].created} new</p>
        </div>
        <div data-reveal="panel" data-delay="80" className="relative mt-6">
          <svg aria-hidden viewBox="0 0 700 160" preserveAspectRatio="none" className="h-44 w-full sm:h-56">
            <defs><linearGradient id="forma-fill" x2="0" y2="1"><stop stopColor="#22c55e" stopOpacity=".18"/><stop offset="1" stopColor="#22c55e" stopOpacity="0"/></linearGradient></defs>
            {[0,40,80,120,160].map(y=><path key={y} d={"M0 "+y+"h700"} stroke="#ddd" strokeDasharray="3 4"/>)}
            <path d={line("completed")+" L650 160H50Z"} fill="url(#forma-fill)"/>
            {(["created","completed"] as const).map(key=><path key={key} d={line(key)} fill="none" stroke={key==="completed"?"#15803d":"#969696"} vectorEffect="non-scaling-stroke" strokeWidth="2"/>)}
          </svg>
          <div className="absolute inset-0 grid grid-cols-7">
            {week.map((row,i)=>(
              <button key={i} aria-pressed={day===i} aria-label={days[i]+": "+row.completed+" completed, "+row.created+" new"} onMouseEnter={()=>setDay(i)} onFocus={()=>setDay(i)} onClick={()=>setDay(i)} className="relative hover:bg-black/[.02] aria-pressed:bg-emerald-600/[.04]">
                {[row.created,row.completed].map((n,j)=><span key={j} style={{top:(1-n/8)*100+"%"}} className={cn("absolute left-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-white",j ? "border-emerald-700":"border-neutral-400")}/>)}
                <span className="absolute inset-x-0 top-full pt-4 text-xs sm:text-sm">{days[i]}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="h-9"/>
      </div>
    </section>
  )
}

export function LaunchStory() {
  return (
    <>
      <LaunchWeek />
      <Dependencies />
      <FileReview />
      <FocusDemo />
      <SearchDemo />
      <WeekReport />
    </>
  )
}
const stages = [
  { title: "Finalize font files", icon: Layers },
  { title: "Test across platforms", icon: Monitor },
  { title: "Approve for release", icon: CheckCircle2 },
]

function Dependencies() {
  const [done, setDone] = useState(0)
  const complete = done === stages.length
  return (
    <section className="border-y bg-[radial-gradient(#0002_0.8px,transparent_0.8px)] [background-size:14px_14px]">
      <div className={cn(frame,"grid items-center gap-12 lg:grid-cols-[1.35fr_1fr] lg:gap-24")}>
        <div data-reveal="" className="lg:order-last">
          <h2 className={heading}>What’s holding up the launch?</h2>
          <p className={copy}>Link a task to the one blocking it. The team can see why approval has to wait until the font passes testing.</p>
          <button onClick={() => setDone(complete ? 0 : done + 1)} className="mt-6 inline-flex items-center gap-3 rounded-md bg-neutral-900 px-4 py-3 text-sm font-medium text-white hover:bg-black">
            {["Finish font files","Finish testing","Approve release","Replay example"][done]}
            {complete ? <RotateCcw size={16}/> : <ArrowRight size={16}/>}
          </button>
        </div>
        <ol aria-live="polite" className="grid gap-9">
          {stages.map(({title,icon:Icon},i) => (
            <li data-reveal="" data-delay={i * 75} key={title} className={cn("relative flex w-[88%] max-w-[320px] items-center gap-3 rounded-lg border bg-white p-4 text-sm font-medium shadow-sm sm:w-3/5 sm:text-base",
              i===1 && "justify-self-center", i===2 && "justify-self-end",done===i && "border-neutral-500")}>
              {i>0 && <span aria-hidden className="absolute -top-9 left-4 h-9 w-4 rounded-bl-lg border-b border-l border-dashed border-neutral-400 sm:-left-[16%] sm:top-auto sm:bottom-1/2 sm:h-16 sm:w-[16%]"/>}
              <span className="sr-only">{done>i ? "Completed" : done===i ? "Ready" : "Blocked"}</span>
              {done>i ? <CheckCircle2 size={18} className="text-emerald-600"/> : done===i ? <Square size={18}/> : <LockKeyhole size={17} className="text-neutral-400"/>}
              <span className={done>i ? "text-neutral-500 line-through" : ""}>{title}</span>
              <Icon size={18} className="ml-auto shrink-0"/>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function FileReview() {
  return (
    <section className="bg-white">
      <div className={cn(frame,"grid items-center gap-10 lg:grid-cols-[1fr_2fr]")}>
        <div data-reveal="">
          <h2 className={cn(heading,"max-w-[9em] lg:max-w-[7em]")}>Keep feedback with the file.</h2>
          <p className={copy}>Attach the specimen to its task. When a teammate asks for a change, the original brief and the latest reply are right there.</p>
        </div>
        <div className="relative sm:flex sm:items-center">
          <div data-reveal="panel" data-delay="80" className="rounded-xl bg-[#ff721c] p-6 pb-14 text-black sm:w-[77%] sm:p-8">
            <div className="flex items-center gap-2 text-sm font-medium"><FileText size={18}/>Forma.pdf</div>
            <div className="my-6 font-serif text-[9rem] leading-[.85] tracking-[-.09em] sm:text-[12rem]">Aa</div>
            <div className="font-serif text-5xl tracking-tight">Forma</div>
          </div>
          <div className="relative -mt-10 ml-4 space-y-4 sm:absolute sm:right-0 sm:mt-0 sm:w-[49%]">
            {["Can we give the capital A a little more room next to the V?", "Adjusted the spacing on page 3. Ready for another look."].map((message,i) => (
              <div data-reveal="reply" data-delay={150 + i * 110} key={message} className={cn("flex items-start gap-3 rounded-xl border bg-white p-4 text-sm shadow-[0_8px_28px_#0000000d]",i && "ml-6")}>
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-neutral-100">{i ? "L" : "M"}</span>
                <div><span className="font-semibold">{i ? "Leo" : "Maya"}</span><span className="ml-3 text-xs text-neutral-500">{i ? "11:18" : "10:42"}</span><p className="mt-1">{message}</p></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

const duration = 25 * 60

function FocusDemo() {
  const [remaining, setRemaining] = useState(duration)
  const [deadline, setDeadline] = useState<number | null>(null)
  useEffect(() => {
    if (!deadline) return
    const timer = window.setInterval(() => {
      const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      setRemaining(seconds)
      if (!seconds) setDeadline(null)
    }, 250)
    return () => window.clearInterval(timer)
  }, [deadline])

  function toggle() {
    if (!remaining) setRemaining(duration)
    setDeadline(deadline ? null : Date.now() + (remaining || duration) * 1000)
  }

  return (
    <section className="bg-[#191919] text-white">
      <div className={cn(frame,"flex flex-col items-center justify-between gap-12 sm:flex-row sm:py-14")}>
        <div data-reveal="">
          <h2 className={heading}>One task. 25 minutes.</h2>
          <p className="mt-4 max-w-md leading-6 text-neutral-400">Give the final proof a quiet half hour, with five minutes left for a break. Try the focus timer here.</p>
          <div className="mt-7 flex gap-3">
            <button onClick={toggle} className="flex items-center gap-2 rounded-md bg-white px-5 py-3 text-sm font-medium text-black hover:bg-neutral-200">
              {deadline ? <Pause size={16}/> : <Play size={16}/>}{deadline ? "Pause" : remaining===duration ? "Start focus" : remaining ? "Resume" : "Start again"}
            </button>
            {(deadline || remaining!==duration) && <button aria-label="Reset focus timer" onClick={()=>{setDeadline(null); setRemaining(duration)}} className="rounded-md border border-white/25 px-4 hover:bg-white/10"><RotateCcw size={16}/></button>}
          </div>
        </div>
        <div role="timer" className="relative grid size-60 shrink-0 place-items-center font-display text-5xl font-medium tabular-nums tracking-tight sm:mr-[8%] sm:size-72 sm:text-6xl">
          <svg data-reveal="dial" aria-hidden viewBox="0 0 240 240" className="absolute inset-0">
            {Array.from({length:60},(_,i)=><path key={i} d={i%5===0 ? "M120 3v16" : "M120 3v8"} transform={"rotate("+i*6+" 120 120)"} stroke={i%5===0 ? "#fff" : "#999"}/>)}
            <path d="M120 3v29" stroke="#ff721c" strokeWidth="3" strokeLinecap="round" transform={"rotate("+(duration-remaining)*6+" 120 120)"}/>
          </svg>
          {String(Math.floor(remaining/60)).padStart(2,"0")}:{String(remaining%60).padStart(2,"0")}
        </div>
      </div>
    </section>
  )
}
