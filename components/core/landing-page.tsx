"use client"
import Link from "next/link"
import { LaunchStory } from "./launch-story"

import { BrandLogo } from "@/components/layout/brand-logo"
import { Button } from "@/components/ui/button"
import {
  ArrowDown,
  ArrowRight,
  Bell, CalendarDays, Columns3, Flag,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleDot,
  Command,
  ArrowLeft,
  BarChart3,
  BookOpen,
  CheckCheck,
  Inbox,
  LayoutDashboard,
  ListTodo,
  Menu,
  Plus,
  Search,
  Layers3,
  MessageSquare,
  Settings2,
  Sparkles,
  Users,
  Zap,
  SendHorizontal,
} from "lucide-react"
import { useEffect, useRef, useState } from "react"

// Lightweight scroll-reveal hook using IntersectionObserver
function useReveal(threshold = 0.12) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setVisible(true); observer.disconnect() } },
      { threshold }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return { ref, visible }
}

interface LandingPageProps {
  onLogin: () => void
  onSignUp: () => void
}

const features = [
  { icon: CheckCircle2, title: "Stay focused", description: "A clean workspace that helps you prioritize what matters most." },
  { icon: Users, title: "Work in sync", description: "Keep everyone aligned with clarity across tasks and projects." },
  { icon: Zap, title: "Move faster", description: "From planning to execution, keep momentum without the noise." },
]

const tools = [
  { icon: CheckCircle2, title: "Organize your work", description: "Break down projects into tasks and keep everything in its place." },
  { icon: ListTodo, title: "See the bigger picture", description: "Switch views to track progress your way." },
  { icon: CircleDot, title: "Own your day", description: "Focus on your tasks without distractions." },
  { icon: Bell, title: "Stay on track", description: "Get timely updates and never miss what's important." },
  { icon: Sparkles, title: "Work smarter with AI", description: "Generate subtasks, draft updates, and prioritize your focus instantly." },
]

type NavDetail = { section: string; title: string; description: string; icon: typeof CheckCircle2; primary: string; secondary: string; points: string[]; workflow: string[] }

const navDetails: Record<string, NavDetail> = {
  "Task management": { section: "Product", title: "One clear place for the work that matters.", description: "Turn scattered requests into an organized operating rhythm. TaskFlow gives every project a home, every task an owner, and every deadline a next step.", icon: CheckCheck, primary: "Start organizing", secondary: "View workflow", points: ["Capture work in seconds", "Assign owners and due dates", "See progress without status meetings"], workflow: ["Capture the request", "Shape it into a task", "Move it to done"] },
  Views: { section: "Product", title: "Choose the view that matches the work.", description: "Move from a focused task list to a calendar or Kanban board without copying data or losing context. Your team works from one source of truth.", icon: Layers3, primary: "Explore workspace views", secondary: "See the difference", points: ["List view for daily focus", "Board view for flow", "Calendar view for commitments"], workflow: ["List for clarity", "Board for momentum", "Calendar for timing"] },
  "AI assistant": { section: "Product", title: "Make the next action obvious.", description: "TaskFlow AI turns project context into useful momentum: summarize a thread, break down a goal, or surface the task that needs attention next.", icon: Sparkles, primary: "Try the assistant", secondary: "See example prompts", points: ["Summarize project context", "Break big goals into steps", "Draft updates in your team's voice"], workflow: ["Bring the context", "Ask for a next step", "Keep moving"] },
  "For teams": { section: "Solutions", title: "Keep priorities aligned as work changes.", description: "Give every team a shared operating picture, from weekly planning to the last mile of delivery. Less chasing. More confident decisions.", icon: Users, primary: "Build team alignment", secondary: "See team workflow", points: ["Shared priorities", "Clear ownership", "Progress everyone can trust"], workflow: ["Set the priority", "Share the context", "Ship together"] },
  "For design": { section: "Solutions", title: "Move from a good idea to shipped work.", description: "Keep briefs, decisions, feedback, and delivery connected. TaskFlow gives creative teams room to think and a system to finish.", icon: Command, primary: "Support your design team", secondary: "Explore the process", points: ["Turn briefs into milestones", "Keep feedback attached to work", "Protect deep-work time"], workflow: ["Shape the brief", "Make the decision", "Release the work"] },
  "For operations": { section: "Solutions", title: "Make recurring work repeatable.", description: "Build dependable operating habits with reusable workflows, visible handoffs, and a calm place to manage the details that keep the business moving.", icon: Settings2, primary: "Design your workflow", secondary: "See an operations setup", points: ["Standardize repeatable work", "Spot blockers early", "Create reliable handoffs"], workflow: ["Define the playbook", "Run the workflow", "Improve the system"] },
  Documentation: { section: "Resources", title: "Understand the TaskFlow system.", description: "Find the practical answers you need to set up your workspace, shape your projects, and help your team build a better way of working.", icon: BookOpen, primary: "Read the documentation", secondary: "Browse the basics", points: ["Workspace setup", "Project and task fundamentals", "Team conventions"], workflow: ["Learn the model", "Set up your space", "Make it yours"] },
  Guides: { section: "Resources", title: "Practical ways to work with more clarity.", description: "Short, useful guidance for planning projects, protecting focus, and creating a team rhythm that lasts beyond the kickoff meeting.", icon: MessageSquare, primary: "Read the guides", secondary: "Find a better habit", points: ["Plan a realistic week", "Run sharper check-ins", "Turn review into progress"], workflow: ["Choose the habit", "Try it this week", "Keep what works"] },
  Changelog: { section: "Resources", title: "A product that keeps getting better.", description: "Follow the improvements behind TaskFlow: thoughtful refinements, new capabilities, and the small details that make daily work feel lighter.", icon: BarChart3, primary: "View product updates", secondary: "See recent improvements", points: ["New workflow capabilities", "Faster everyday actions", "Quality-of-life refinements"], workflow: ["Listen to feedback", "Make the improvement", "Put it to work"] },
}

const navItems = [
  { label: "Product", items: [["Task management", "Plan, track, and finish work"], ["Views", "List, calendar, and Kanban workflows"], ["AI assistant", "Turn context into your next action"]] },
  { label: "Solutions", items: [["For teams", "Keep priorities aligned"], ["For design", "Move from idea to shipped"], ["For operations", "Make recurring work repeatable"]] },
  { label: "Resources", items: [["Documentation", "Learn the TaskFlow system"], ["Guides", "Practical ways to work better"], ["Changelog", "See what is new"]] },
]

function FeatureCarousel() {
  const [isPaused, setIsPaused] = useState(false)

  return (
    <div
      className="relative"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node)) setIsPaused(false)
      }}
    >
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-white to-transparent sm:w-16" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-white to-transparent sm:w-16" />
      <div className="no-scrollbar overflow-hidden px-8 pb-3 sm:px-16 lg:px-20">
        <div className="feature-marquee flex w-max gap-4" style={{ animationPlayState: isPaused ? "paused" : "running" }}>
          {[...tools, ...tools].map(({ icon: Icon, title, description }, index) => (
            <article key={`${title}-${index}`} className="w-[calc(100vw-4rem)] shrink-0 border-y border-slate-200 px-1 py-9 sm:w-[calc((100vw-9rem)/2)] sm:px-7 lg:w-[calc((min(1120px,100vw)-11rem)/3)] lg:px-6">
              <Icon className="h-6 w-6 text-blue-600" strokeWidth={1.7} />
              <h3 className="mt-7 text-base font-medium text-slate-950">{title}</h3>
              <p className="mt-3 max-w-xs text-sm leading-6 text-slate-500">{description}</p>
              <div className="mt-9 h-1 w-12 overflow-hidden rounded-full bg-blue-100"><div className="h-full w-2/3 rounded-full bg-blue-600" /></div>
            </article>
          ))}
        </div>
      </div>
    </div>
  )
}

function DetailView({ detail, onBack, onSignUp }: { detail: NavDetail; onBack: () => void; onSignUp: () => void }) {
  const Icon = detail.icon
  return <div className="min-h-[calc(100vh-69px)] bg-slate-50"><section className="border-b border-slate-200 bg-white"><div className="mx-auto max-w-7xl px-5 pb-16 pt-10 sm:px-8 lg:pb-24 lg:pt-16"><button onClick={onBack} className="mb-14 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition-colors hover:text-slate-950"><ArrowLeft className="h-4 w-4" /> Back to TaskFlow</button><div className="grid items-end gap-12 lg:grid-cols-[0.9fr_1.1fr]"><div className="max-w-xl"><div className="flex items-center gap-3 text-sm font-medium text-blue-600"><Icon className="h-5 w-5" /> {detail.section}</div><h1 className="mt-6 text-4xl font-semibold leading-[1.04] tracking-[-0.055em] text-slate-950 sm:text-6xl">{detail.title}</h1><p className="mt-6 max-w-lg text-lg leading-8 text-slate-500">{detail.description}</p><div className="mt-9 flex flex-wrap gap-3"><Button onClick={onSignUp} className="h-11 rounded-md bg-blue-600 px-5 text-sm font-medium text-white hover:bg-blue-700">{detail.primary}<ArrowRight className="ml-2 h-4 w-4" /></Button><button onClick={() => document.getElementById("detail-workflow")?.scrollIntoView({ behavior: "smooth" })} className="inline-flex h-11 items-center gap-2 rounded-md border border-slate-200 bg-white px-5 text-sm font-medium text-slate-700 hover:border-slate-300">{detail.secondary}<ArrowDown className="h-4 w-4" /></button></div></div><div className="rounded-xl border border-slate-200 bg-neutral-900 p-5 shadow-[0_24px_60px_rgba(15,23,42,0.14)] sm:p-7"><div className="flex items-center justify-between border-b border-white/10 pb-5"><div className="flex items-center gap-2 text-sm font-medium text-white"><span className="h-2 w-2 rounded-full bg-blue-400" /> TaskFlow workspace</div><span className="text-xs text-slate-500">Live view</span></div><div className="mt-6 grid gap-3 sm:grid-cols-3">{detail.workflow.map((step, index) => <div key={step} className="rounded-lg border border-white/10 bg-white/[0.04] p-4"><p className="font-mono text-[10px] tracking-[0.18em] text-blue-400">0{index + 1}</p><p className="mt-8 text-sm font-medium leading-5 text-white">{step}</p><div className="mt-5 h-1 rounded-full bg-white/10"><div className={`h-1 rounded-full bg-blue-500 ${index === 0 ? "w-4/5" : index === 1 ? "w-3/5" : "w-2/5"}`} /></div></div>)}</div></div></div></div></section><section id="detail-workflow" className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[0.7fr_1.3fr] lg:gap-24 lg:py-24"><div><p className="font-mono text-[10px] uppercase tracking-[0.22em] text-blue-600">Built for the details</p><h2 className="mt-5 text-3xl font-semibold tracking-[-0.045em] text-slate-950">A more capable way to work, with less overhead.</h2></div><div className="grid divide-y divide-slate-200 border-y border-slate-200">{detail.points.map((point, index) => <div key={point} className="flex items-center gap-5 py-6"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600"><Check className="h-4 w-4" /></span><div><p className="text-base font-medium text-slate-950">{point}</p><p className="mt-1 text-sm text-slate-500">A clear, flexible step in the way your team gets work done.</p></div><span className="ml-auto font-mono text-xs text-slate-400">0{index + 1}</span></div>)}</div></section></div>
}

const views = [
  { name: "Workspace", icon: Layers3 },
  { name: "Kanban board", icon: Columns3 },
  { name: "AI assistant", icon: Sparkles },
]

const sampleTasks = [
  ["Finalize product roadmap", "Product", "Today", "bg-violet-50 text-violet-700"],
  ["Update homepage copy", "Marketing", "Today", "bg-emerald-50 text-emerald-700"],
  ["Set up analytics tracking", "Growth", "Feb 3", "bg-sky-50 text-sky-700"],
  ["Prepare launch communications", "Marketing", "Feb 5", "bg-emerald-50 text-emerald-700"],
  ["Review quarterly goals", "Planning", "Feb 7", "bg-orange-50 text-orange-700"],
]

const metrics = [
  { label: "Tasks done", value: 24, trend: "+33%", icon: CheckCircle2, color: "text-emerald-600", line: "M0 32 C20 32 20 10 36 19 S55 29 67 15 S83 19 100 3" },
  { label: "In progress", value: 12, trend: "+20%", icon: Layers3, color: "text-sky-600", line: "M0 33 Q12 19 24 26 T48 20 C57 7 65 31 83 12 S94 12 100 8" },
  { label: "Due this week", value: 8, trend: "-11%", icon: CalendarDays, color: "text-orange-600", line: "M0 23 Q12 31 22 24 T41 23 T64 16 T84 13 T100 6" },
  { label: "Overdue", value: 2, trend: "-50%", icon: Flag, color: "text-rose-600", line: "M0 25 Q9 16 19 24 T42 23 T63 19 Q74 23 85 14 T100 9" },
]

function WorkspacePreview() {
  const [view, setView] = useState(0)
  return (
    <div className="mt-10 sm:mt-12">
      <div role="group" aria-label="Product preview" className="grid grid-cols-3 divide-x rounded-lg border bg-white/50">
        {views.map(({name, icon: Icon}, i) => (
          <button key={name} aria-pressed={view === i} onClick={() => setView(i)}
            className="flex h-16 flex-col items-center justify-center gap-1 first:rounded-l-lg last:rounded-r-lg font-display text-xs font-medium text-slate-600 transition hover:bg-slate-100 aria-pressed:bg-black/[.055] aria-pressed:text-black sm:flex-row sm:gap-3 sm:text-base">
            <Icon size={20} strokeWidth={1.7} />{name}
          </button>
        ))}
      </div>
      <div className="mt-5 overflow-hidden rounded-xl border bg-white text-left text-sm shadow-[0_10px_36px_#00000006]" aria-label={views[view].name + " example"}>
        {view === 2 ? <AIAssistantPreview /> : (
          <div className="flex">
            <div className="hidden w-[19%] shrink-0 border-r bg-slate-50/70 p-4 lg:block">
              <BrandLogo className="m-2 mb-7 w-28" />
              {["Dashboard", "Tasks", "Inbox", "Calendar", "Kanban board"].map((label,i) => {
                const Icon = [LayoutDashboard,CheckCircle2,Inbox,CalendarDays,Columns3][i]
                return <div key={label} data-active={i === (view ? 4 : 0)} className="flex items-center gap-3 rounded-md p-2.5 data-[active=true]:bg-black/[.06]"><Icon size={17}/>{label}</div>
              })}
              <div className="mt-5 border-t px-2 pt-6 text-xs text-slate-500">Workspaces</div>
              {["Product","Marketing","Operations"].map(label => <div key={label} className="flex items-center gap-3 p-2.5"><Layers3 size={16}/>{label}</div>)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-5 border-b px-4 py-3 sm:px-7">
                <span className="mr-auto flex w-1/2 items-center gap-2 rounded-md border bg-slate-50 px-3 py-2 text-xs text-slate-500"><Search size={15}/>Search tasks</span>
                <Bell size={17}/><span className="rounded-full bg-slate-100 px-3 py-2 text-xs">A</span>
              </div>
              <div className="p-4 sm:p-7">
                <div className="mb-6 flex items-center justify-between">
                  <div><p className="font-display text-lg font-semibold tracking-tight sm:text-2xl">{view ? "Kanban board" : "Good morning, Alex."}</p>
                  <p className="mt-1 hidden text-slate-500 sm:block">Here&rsquo;s what&rsquo;s happening in your workspace today.</p></div>
                  <span className="flex items-center gap-1 rounded-md bg-slate-900 px-3 py-2 text-xs text-white"><Plus size={15}/>Add task</span>
                </div>
                {view ? (
                  <div className="grid gap-3 sm:grid-cols-3">
                    {["To do","In progress","Completed"].map((label,i) => (
                      <div className="rounded-lg bg-slate-50 p-3" key={label}>
                        {label}
                        {sampleTasks.filter((_,j)=>j%3===i).map(([title,tag,date,color])=>
                          <div key={title} className="mt-3 rounded-lg border bg-white p-4">
                            <span className={color+" rounded px-2 py-1 text-xs"}>{tag}</span>
                            <p className="my-4 font-medium">{title}</p><span className="text-xs text-slate-500">{date}</span>
                          </div>)}
                      </div>
                    ))}
                  </div>
                ) : <>
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    {metrics.map(({label,value,trend,icon:Icon,color,line})=>(
                      <div key={label} className="rounded-lg border p-3 sm:p-4">
                        <div className="flex items-center gap-2 text-xs"><Icon className={color} size={17}/>{label}</div>
                        <div className="mt-3 flex items-end justify-between">
                          <div><strong className="font-display text-2xl">{value}</strong><p className={color+" text-xs"}>{trend}</p></div>
                          <svg viewBox="0 0 100 40" className={color+" w-1/2"} aria-hidden="true">
                            <path d={line+" V40 H0 Z"} fill="currentColor" opacity=".06"/>
                            <path d={line} fill="none" stroke="currentColor" strokeWidth="2"/>
                          </svg>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 grid gap-4 md:grid-cols-[2fr_1fr]">
                    <div className="divide-y rounded-lg border">
                      <p className="p-4 font-semibold">Recent tasks</p>
                      {sampleTasks.map(([title,tag,date,color],i)=>(
                        <div className="flex items-center gap-3 px-4 py-3 text-xs" key={title}>
                          <span className="size-4 shrink-0 rounded border">{i===1 && <Check className="rounded-sm bg-black text-white" size={15}/>}</span>
                          <span className={i===1 ? "line-through" : ""}>{title}</span>
                          <span className={color+" ml-auto rounded px-2 py-1"}>{tag}</span>
                          <span className="hidden w-16 text-slate-500 sm:block">{date}</span>
                        </div>
                      ))}
                    </div>
                    <div className="hidden rounded-lg border p-4 md:block">
                      <p className="font-semibold">This week&rsquo;s progress</p>
                      <div className="mx-auto my-5 grid size-36 place-items-center rounded-full bg-[conic-gradient(#38be72_72%,#eee_0)]">
                        <div className="grid size-32 place-items-center rounded-full bg-white font-display text-3xl font-semibold">72%</div>
                      </div>
                      <p className="flex justify-between text-xs">Completed <span>18 of 25</span></p>
                    </div>
                  </div>
                </>}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function AIAssistantPreview() {
  const [step, setStep] = useState(0)

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStep(5)
      return
    }
    const delays = [800, 1200, 1400, 1400, 1200, 3500]
    const timer = setTimeout(() => setStep((step + 1) % delays.length), delays[step])
    return () => clearTimeout(timer)
  }, [step])

  const tasks = [
    { label: "Design system & component library", priority: "High", time: "3 days" },
    { label: "User research & stakeholder interviews", priority: "High", time: "2 days" },
    { label: "Wireframes & low-fi prototyping", priority: "Medium", time: "4 days" },
    { label: "Visual design & handoff to dev", priority: "Medium", time: "5 days" },
  ]

  return (
    <div className="flex h-[470px] bg-white sm:h-[440px]">
      <style>{`
        @keyframes fadeUp { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes typingBounce { 0%, 60%, 100% { transform: translateY(0); } 30% { transform: translateY(-4px); } }
        .fade-up { animation: fadeUp 0.4s ease-out forwards; }
        .typing-dot { animation: typingBounce 1.2s infinite; }
      `}</style>

      {/* Sidebar */}
      <div className="hidden w-[180px] shrink-0 border-r sm:flex flex-col p-3 gap-2">
        <div className="flex w-full items-center justify-center gap-1.5 rounded-md bg-blue-600 py-1.5 text-sm font-medium text-white">
          <span className="text-base leading-none">+</span> New Chat
        </div>
        <p className="px-1 pt-1 text-[9px] uppercase tracking-wider text-slate-600">Recent</p>
        {["Website Redesign", "Prioritize my tasks", "Plan sprint goals", "Weekly wrap-up"].map((item, i) => (
          <div key={item} className={`rounded-md px-2 py-1.5 text-xs leading-tight truncate ${
            i === 0 ? "bg-slate-200 text-slate-900" : "text-slate-600"
          }`}>
            {item}
          </div>
        ))}
      </div>

      {/* Chat area */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-500/20">
              <Sparkles className="h-3 w-3 text-orange-600" />
            </div>
            <span className="text-xs font-medium text-slate-900">AI Assistant</span>
          </div>
          <span className="flex items-center gap-1.5 text-xs text-emerald-700 font-medium">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" style={{ animation: 'pulse 2s infinite' }} />
            AI Ready
          </span>
        </div>

        {/* Messages */}
        <div className="flex flex-1 flex-col gap-3 overflow-hidden px-4 py-3">

          {/* User bubble */}
          {step >= 1 && (
            <div className="flex justify-end fade-up">
              <div className="max-w-[76%] rounded-2xl rounded-tr-sm bg-blue-600 px-3.5 py-2 text-sm leading-relaxed text-white">
                Break down my &ldquo;Website Redesign&rdquo; project into tasks
              </div>
            </div>
          )}

          {/* Typing indicator */}
          {step === 1 && (
            <div className="flex items-end gap-2 fade-up">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-500/20">
                <Sparkles className="h-3 w-3 text-orange-600" />
              </div>
              <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm bg-slate-50 px-3.5 py-2.5">
                {[0, 1, 2].map(i => (
                  <span key={i} className="typing-dot h-1.5 w-1.5 rounded-full bg-slate-500 block" style={{ animationDelay: `${i * 0.2}s` }} />
                ))}
              </div>
            </div>
          )}

          {/* AI response */}
          {step >= 2 && (
            <div className="flex items-start gap-2 fade-up">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-500/20 mt-0.5">
                <Sparkles className="h-3 w-3 text-orange-600" />
              </div>
              <div className="flex-1 min-w-0 rounded-2xl rounded-tl-sm bg-slate-50 px-3.5 py-2.5">
                <p className="text-sm leading-relaxed text-slate-700 mb-2.5">
                  I&rsquo;ve broken down your project into{" "}
                  <span className="font-semibold text-orange-600">4 tasks</span>{" "}
                  with time estimates and priority levels:
                </p>
                <div className="space-y-1.5">
                  {tasks.slice(0, step >= 3 ? (step >= 4 ? (step >= 5 ? 4 : 3) : 2) : 1).map((task) => (
                    <div key={task.label} className="flex items-center gap-2 rounded-lg bg-slate-100 px-2.5 py-2 fade-up">
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${task.priority === "High" ? "bg-red-400" : "bg-amber-400"}`} />
                      <span className="flex-1 text-xs text-slate-900 truncate">{task.label}</span>
                      <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[9px] text-slate-500">{task.time}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Input bar */}
        <div className="shrink-0 border-t border-slate-200 px-3 py-2.5">
          <div className="flex items-center gap-2 rounded-xl bg-slate-100 px-3.5 py-2">
            <span className="flex-1 text-sm text-slate-600">Ask me anything, Mark...</span>
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-blue-600">
              <SendHorizontal className="h-3 w-3 text-white" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export function LandingPage({ onLogin, onSignUp }: LandingPageProps) {
  const [isVisible, setIsVisible] = useState(false)
  const [openMenu, setOpenMenu] = useState<string | null>(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [selectedDetail, setSelectedDetail] = useState<NavDetail | null>(null)

  const openDetail = (title: string) => {
    setSelectedDetail(navDetails[title])
    setOpenMenu(null)
    setMobileMenuOpen(false)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 80)
    return () => clearTimeout(timer)
  }, [])

  const section3 = useReveal()
  const section4 = useReveal()

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (!(e.target as Element).closest('.desktop-nav-menu')) {
        setOpenMenu(null)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div className="min-h-screen overflow-clip bg-slate-50 text-[#171717]">
      <nav className="sticky top-0 z-50 bg-slate-50/95 backdrop-blur-xl">
        <div className="relative mx-auto flex h-[68px] max-w-7xl items-center justify-between px-5 sm:px-8">
          <BrandLogo className={`w-[108px] shrink-0 sm:w-[132px] transition-all duration-500 ${isVisible ? "translate-y-0 opacity-100" : "-translate-y-2 opacity-0"}`} />
          <div className="desktop-nav-menu absolute left-1/2 -translate-x-1/2 hidden items-center gap-7 text-sm text-slate-600 lg:flex">
            {navItems.map((nav) => <div key={nav.label} className="relative"><button onClick={() => setOpenMenu(openMenu === nav.label ? null : nav.label)} className={`flex items-center gap-1 transition-colors ${openMenu === nav.label ? "text-slate-950" : "hover:text-slate-950"}`} aria-expanded={openMenu === nav.label}>{nav.label}<ChevronDown className={`h-3.5 w-3.5 transition-transform ${openMenu === nav.label ? "rotate-180" : ""}`} /></button>{openMenu === nav.label && <div className="absolute left-1/2 top-9 w-72 -translate-x-1/2 rounded-lg border border-slate-200 bg-white p-2 shadow-[0_16px_40px_rgba(15,23,42,0.12)]">{nav.items.map(([title, description]) => <button key={title} onClick={() => openDetail(title)} className="block w-full rounded-md px-3 py-3 text-left transition-colors hover:bg-slate-50"><p className="text-sm font-medium text-slate-900">{title}</p><p className="mt-1 text-xs leading-5 text-slate-500">{description}</p></button>)}</div>}</div>)}
          </div>
          <div className="flex items-center gap-2"><Button variant="outline" onClick={onLogin} className="hidden h-9 rounded-md border-slate-300 px-4 text-sm font-medium text-slate-900 shadow-none sm:inline-flex">Sign in</Button><Button onClick={onSignUp} className="max-[369px]:hidden h-9 rounded-md bg-blue-600 px-4 text-sm font-medium text-white shadow-sm hover:bg-blue-700">Create workspace</Button><button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} aria-label="Toggle navigation" aria-expanded={mobileMenuOpen} className="ml-1 rounded-md p-2 text-slate-500 lg:hidden"><Menu className="h-5 w-5" /></button></div>
        </div>
        {mobileMenuOpen && <div className="border-t border-slate-100 bg-white px-5 py-4 lg:hidden"><div className="mx-auto max-w-7xl space-y-2">{navItems.map((nav) => <details key={nav.label} className="group"><summary className="flex cursor-pointer list-none items-center justify-between py-3 text-sm font-medium text-slate-800">{nav.label}<ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" /></summary><div className="space-y-1 pb-2 pl-3">{nav.items.map(([title, description]) => <button key={title} onClick={() => openDetail(title)} className="block w-full py-2 text-left"><p className="text-sm text-slate-700">{title}</p><p className="text-xs text-slate-400">{description}</p></button>)}</div></details>)}</div></div>}
      </nav>

      {selectedDetail ? <DetailView detail={selectedDetail} onBack={() => setSelectedDetail(null)} onSignUp={onSignUp} /> : <main>
        <section className="mx-auto max-w-7xl px-5 pt-10 sm:px-8 sm:pt-12">
          <div className="sm:text-center">
            <h1 className="text-[clamp(2rem,10.3vw,2.5rem)] leading-[1.01] sm:text-5xl lg:text-[64px] lg:leading-[.98]">
              All your tasks.<br />
              <svg viewBox="0 0 48 48" className="mr-[.18em] inline-block size-[.8em] align-[-.025em] text-[#ff601f]" aria-hidden="true">
                <path d="M24 0v48M3 12l42 24M3 36l42-24" stroke="currentColor" strokeWidth="9"/>
              </svg>One clear flow.
            </h1>
            <p className="mx-auto mt-5 max-w-xl font-display leading-[1.4] tracking-[-.02em] text-slate-500">
              Plan, track, and deliver work with a focused, flexible workspace.<br className="hidden sm:block" /> Tasks, projects, and AI in one beautifully simple flow.
            </p>
            <div className="mt-6 flex gap-3 sm:justify-center">
              <Button onClick={onSignUp} className="h-11 gap-2 px-4 sm:px-5">Create workspace <ArrowRight size={16}/></Button>
              <Button variant="outline" onClick={onLogin} className="h-11 bg-white px-5 sm:px-8">Sign in</Button>
            </div>
          </div>
          <WorkspacePreview />
        </section>

        <section id="method" className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
          <h2 className="text-4xl sm:text-center sm:text-5xl">Make progress visible.</h2>
          <p className="mt-4 text-slate-500 sm:text-center">Turn work into clear momentum with flexible views, built-in AI, and a workspace for your team.</p>
          <div className="my-12 grid gap-6 sm:grid-cols-3 sm:divide-x">
            {features.map(({icon:Icon,title,description})=>(
              <div key={title} className="sm:px-6">
                <h3 className="flex items-center gap-3 text-lg"><Icon size={20}/>{title}</h3>
                <p className="mt-3 text-sm leading-6 text-slate-600">{description}</p>
              </div>
            ))}
          </div>
          <button onClick={() => document.getElementById("launch-week")?.scrollIntoView({behavior:"smooth"})} className="mx-auto flex items-center gap-2 text-sm">See how it works <ArrowDown size={16}/></button>
        </section>

        <section id="ai-intelligence" className="border-y py-20">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 sm:px-8 lg:grid-cols-[1fr_1.7fr]">
            <div>
              <Sparkles className="mb-5 text-orange-600" />
              <h2 className="text-4xl leading-[1.05] sm:text-5xl">Turn a goal into a task list.</h2>
              <p className="mt-5 leading-6 text-slate-500">Describe your project to the AI assistant. Break down the work, estimate time, and decide what to do first.</p>
            </div>
            <div className="overflow-hidden rounded-xl border shadow-sm"><AIAssistantPreview /></div>
          </div>
        </section>

        <LaunchStory />

        <section id="features" ref={section3.ref} className={`overflow-hidden bg-white transition-all duration-700 ${section3.visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}><div className="mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:py-32"><div className="mb-14 text-center"><p className="text-sm font-medium text-blue-600">Everything you need to ship work</p><h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-slate-950 sm:text-4xl">A calmer way to get things done.</h2></div><FeatureCarousel /></div></section>

        <section id="footer" ref={section4.ref} className={`border-t bg-slate-50 text-slate-950 transition-all duration-700 ${section4.visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}><div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-24"><div className="flex flex-col justify-between gap-10 border-b border-slate-200 pb-16 sm:flex-row sm:items-end"><div><h2 className="text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">Ready to get started?</h2><p className="mt-4 max-w-sm text-base leading-7 text-slate-600">Create your workspace and start getting things done.</p></div><Button onClick={onSignUp} className="h-12 self-start rounded-md bg-blue-600 px-7 text-base text-white hover:bg-blue-700 sm:self-auto">Create workspace <ArrowRight className="ml-2 h-4 w-4" /></Button></div><footer className="grid gap-10 pt-12 sm:grid-cols-[1.5fr_1fr_1fr_1fr]"><div><BrandLogo className="w-[150px]"  /><p className="mt-5 max-w-xs text-sm leading-6 text-slate-500">The modern task management platform for productive teams.</p></div>{[ { heading: 'Product', links: [ { label: 'Overview', key: 'Task management' }, { label: 'Integrations', key: null }, { label: 'Changelog', key: 'Changelog' } ] }, { heading: 'Solutions', links: [ { label: 'Teams', key: 'For teams' }, { label: 'Design', key: 'For design' }, { label: 'Operations', key: 'For operations' } ] }, { heading: 'Resources', links: [ { label: 'Docs', key: 'Documentation' }, { label: 'Guides', key: 'Guides' }, { label: 'Help center', key: null } ] } ].map((section) => <div key={section.heading}><p className="text-sm font-medium text-slate-950">{section.heading}</p><div className="mt-4 flex flex-col space-y-3 text-sm text-slate-600">{section.links.map(link => <a key={link.label} href="#" onClick={(e) => { e.preventDefault(); if (link.key) openDetail(link.key); }} className="hover:text-slate-950 transition-colors text-left">{link.label}</a>)}</div></div>)}</footer><div className="mt-12 flex flex-col justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-600 sm:flex-row"><span>© 2025 TaskFlow. All rights reserved.</span><span><Link href="/privacy" className="hover:text-slate-600 transition-colors">Privacy</Link> &nbsp;&nbsp; <Link href="/terms" className="hover:text-slate-600 transition-colors">Terms</Link></span></div></div></section>
      </main>}
    </div>
  )
}
