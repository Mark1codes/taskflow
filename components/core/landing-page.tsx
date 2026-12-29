"use client"
import Link from "next/link"
import { LandingMenus, MobileMenus, DetailView, sections } from "./landing-navigation"
import { LaunchStory } from "./launch-story"
import { Dashboard } from "./dashboard"
import { KanbanBoard } from "@/components/tasks/kanban-board"
import { AssistantMascot } from "@/components/ai/assistant-mascot"
import { StudioArt } from "./studio-art"
import { Sidebar } from "@/components/layout/sidebar"
import { Person, localKey } from "./studio"

import { BrandLogo } from "@/components/layout/brand-logo"
import { Button } from "@/components/ui/button"
import {
  ArrowDown,
  ArrowRight,
  Bell, CalendarDays, Kanban, Flag,
  CheckCircle2,
  ChevronDown,
  CircleDot,
  Inbox,
  LayoutDashboard,
  ListTodo,
  Menu,
  Plus,
  Search,
  Layers3,
  History,
  Coins,
  Paperclip,
  Sparkles,
  Users,
  Zap,
  SendHorizontal,
} from "lucide-react"
import { useEffect, useLayoutEffect, useRef, useState } from "react"

function HeroMark() {
  return (
    <span aria-hidden="true" className="hero-mark relative mr-[.18em] inline-block size-[.8em] align-[-.025em]">
      <svg viewBox="0 0 48 48">
        <path d="M24 0v48M3 12l42 24M3 36l42-24" stroke="#ff601f" strokeWidth="9"/>
      </svg>
      <AssistantMascot size={52}/>
      <svg viewBox="0 0 48 48">
        <path fill="#8562ed" d="M24 0C27 16 32 21 48 24C32 27 27 32 24 48C21 32 16 27 0 24C16 21 21 16 24 0Z"/>
      </svg>
      <svg viewBox="0 0 48 48" fill="#191919">
        <circle cx="24" cy="24" r="23" fill="#ffcb43"/>
        <ellipse cx="16" cy="19" rx="2.7" ry="5"/>
        <ellipse cx="32" cy="19" rx="2.7" ry="5"/>
        <path d="M13 29Q24 42 35 29" fill="none" stroke="#191919" strokeWidth="3.5" strokeLinecap="round"/>
      </svg>
      <svg viewBox="0 0 48 48">
        <rect x="3" y="3" width="42" height="42" rx="12" fill="#208657" transform="rotate(-8 24 24)"/>
        <path d="m13 24 8 8 15-17" fill="none" stroke="white" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </span>
  )
}

function useLandingMotion(detail: string | null) {
  const ref = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const page = ref.current
    if (!page || !window.IntersectionObserver || !Element.prototype.animate) return
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)")
    const running = new Set<Animation>()
    function reveal(target: Element) {
        if (reduced.matches || target.matches(":focus-within")) return
        const motion = target.getAttribute("data-reveal")
        const from = motion === "panel" ? "translateY(24px) scale(.975)"
          : motion === "dial" ? "rotate(-24deg) scale(.9)"
          : motion === "reply" ? "translate(12px, 12px)"
          : "translateY(16px)"
        const animation = target.animate(
          [{ opacity: 0, transform: from }, { opacity: 1, transform: "none" }],
          { duration: motion === "dial" ? 900 : 600, delay: Number(target.getAttribute("data-delay")),
            easing: "cubic-bezier(.22, 1, .36, 1)", fill: "backwards" }
        )
        running.add(animation)
        animation.onfinish = () => running.delete(animation)
    }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        observer.unobserve(entry.target)
        if (entry.boundingClientRect.top >= 0) reveal(entry.target)
      }
    }, { rootMargin: "0px 0px 24px" })
    page.querySelectorAll("[data-reveal]").forEach(node => {
      const { top } = node.getBoundingClientRect()
      if (top >= window.innerHeight) observer.observe(node)
      else if (top >= 0) reveal(node)
    })
    function cancel() {
      running.forEach(animation => animation.cancel())
      running.clear()
    }
    reduced.addEventListener("change", cancel)
    page.addEventListener("focusin", cancel)
    return () => {
      observer.disconnect()
      cancel()
      reduced.removeEventListener("change", cancel)
      page.removeEventListener("focusin", cancel)
    }
  }, [detail])
  return ref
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


const views = [
  { name: "Workspace", icon: Layers3 },
  { name: "Kanban board", icon: Kanban },
  { name: "AI assistant", icon: AssistantMascot },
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
  const now = new Date()
  const dateOnly = (offset: number) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset)
    return localKey(date)
  }
  const demoTasks = [
    { id: "demo-1", title: "Review homepage copy", status: "in-progress", priority: "high", due_date: dateOnly(0), category: "Marketing", created_at: new Date().toISOString(), updated_at: new Date().toISOString(), user_id: "demo", time_spent_minutes: 35 },
    { id: "demo-2", title: "Finalize launch checklist", status: "todo", priority: "medium", due_date: dateOnly(0), category: "Product", created_at: new Date().toISOString(), updated_at: new Date().toISOString(), user_id: "demo", time_spent_minutes: 0 },
    { id: "demo-3", title: "Prepare customer update", status: "todo", priority: "low", due_date: dateOnly(0), category: "Operations", created_at: new Date().toISOString(), updated_at: new Date().toISOString(), user_id: "demo", time_spent_minutes: 0 },
    { id: "demo-4", title: "Review onboarding flow", status: "completed", priority: "low", due_date: dateOnly(-1), category: "Product", completed_at: new Date().toISOString(), created_at: new Date().toISOString(), updated_at: new Date().toISOString(), user_id: "demo", time_spent_minutes: 50 },
    { id: "demo-5", title: "Prepare sprint notes", status: "in-progress", priority: "medium", due_date: dateOnly(2), category: "Operations", created_at: new Date().toISOString(), updated_at: new Date().toISOString(), user_id: "demo", time_spent_minutes: 20 },
    { id: "demo-6", title: "Check launch analytics", status: "todo", priority: "high", due_date: dateOnly(4), category: "Growth", created_at: new Date().toISOString(), updated_at: new Date().toISOString(), user_id: "demo", time_spent_minutes: 0 },
    { id: "demo-7", title: "Send partner brief", status: "todo", priority: "medium", due_date: dateOnly(-2), category: "Marketing", created_at: new Date().toISOString(), updated_at: new Date().toISOString(), user_id: "demo", time_spent_minutes: 0 },
    { id: "demo-8", title: "Polish settings page", status: "completed", priority: "low", due_date: dateOnly(-3), category: "Product", completed_at: new Date().toISOString(), created_at: new Date().toISOString(), updated_at: new Date().toISOString(), user_id: "demo", time_spent_minutes: 45 },
  ]
  const previewTasks = demoTasks.map(({ id, title, status }) => ({ id, title, status }))
  const noop = () => {}
  const sidebarProps = {
    theme: "porcelain" as const,
    activeView: view === 1 ? "kanban" : view === 2 ? "ai-assistant" : "dashboard", onViewChange: noop,
    invitationsCount: 2, inboxCount: 3, tasks: previewTasks, onFocus: noop,
  }

  return (
    <div data-reveal="panel" data-delay="180" className="mt-10 sm:mt-12">
      <div role="group" aria-label="Product preview" className="grid grid-cols-3 divide-x rounded-lg border bg-white/50">
        {views.map(({name, icon: Icon}, i) => (
          <button key={name} aria-pressed={view === i} onClick={() => setView(i)}
            className="flex h-16 flex-col items-center justify-center gap-1 first:rounded-l-lg last:rounded-r-lg font-display text-xs font-medium text-slate-600 transition hover:bg-slate-100 aria-pressed:bg-black/[.055] aria-pressed:text-black sm:flex-row sm:gap-3 sm:text-base">
            <Icon size={20} strokeWidth={1.7} />{name}
          </button>
        ))}
      </div>
      <div className="mt-5 overflow-hidden rounded-xl border bg-white text-left shadow-[0_10px_36px_#00000006]" aria-label={views[view].name + " example"}>
        <div className="studio flex h-[720px] max-h-[78vh] min-h-[530px] overflow-hidden bg-white">
          <div className="hidden shrink-0 lg:block"><Sidebar {...sidebarProps}/></div>
          <div className="flex min-w-0 flex-1 flex-col">
            <header className="flex h-16 shrink-0 items-center justify-between border-b px-3 sm:px-7">
              <div className="flex min-w-0 items-center gap-2">
                <button aria-label="Open navigation" className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground lg:hidden"><Menu size={18}/></button>
                <span className="flex h-9 min-w-0 items-center gap-2 rounded-md border bg-card px-3 text-sm text-muted-foreground sm:w-[38vw] sm:max-w-lg">
                  <Search size={14}/><span className="truncate">Search tasks and commands...</span>
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-2 sm:gap-4">
                  <button aria-label="Inbox notifications" className="relative rounded-md p-2 text-muted-foreground"><Bell size={19}/></button>
                <div className="flex items-center gap-2 border-l pl-3 text-xs sm:pl-4">
                  <Person name="Alex Morgan" small/><span className="hidden sm:inline">Alex Morgan</span><ChevronDown size={13}/>
                </div>
              </div>
            </header>
            <main className={view === 2 ? "min-h-0 flex-1 overflow-hidden" : "studio-page min-h-0 flex-1"}>
              {view === 0 ? (
                  <div className="relative">
                    <Dashboard tasks={demoTasks} name="Alex Morgan" isLoading={false}
                      onOpen={noop} onAdd={noop} onUpdate={async () => true}/>
                  </div>
                ) : view === 1 ? (
                  <KanbanBoard
                    tasks={demoTasks}
                    onAdd={noop}
                    onUpdateTask={noop}
                    user={{ id: "demo", name: "Alex Morgan" }}
                    readOnly
                  />
                ) : <AIAssistantPreviewAccurate />}
            </main>
          </div>
        </div>
      </div>
    </div>
  )
}

function AIAssistantPreviewAccurate() {
  const suggestions = [
    "Analyse my task completion patterns",
    "Suggest an optimal work schedule",
    "Help me prioritise my tasks",
    "Create a project timeline",
  ]

  return (
    <div className="studio flex h-full min-h-0 bg-card">
      <aside className="hidden w-64 shrink-0 flex-col overflow-hidden border-r bg-card lg:flex">
        <div className="shrink-0 border-b border-slate-100 p-3">
          <Button className="h-9 w-full gap-2 bg-foreground text-sm text-white hover:bg-foreground/85">
            <Plus className="h-4 w-4" />New Chat
          </Button>
        </div>
        <div className="flex flex-1 items-center justify-center p-2 text-xs text-slate-400">No past sessions yet</div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col bg-card">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b px-4 py-4 sm:px-7">
          <div className="flex min-w-0 items-center gap-2">
            <Button size="icon" variant="ghost" aria-label="Toggle history" title="Conversation history"><History size={18}/></Button>
            <h2 className="truncate text-lg">AI Assistant</h2>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <button type="button" className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-emerald-900/10 bg-[#f1f8f4] px-3 text-xs font-medium text-emerald-900">
              <Coins size={15} aria-hidden="true"/><span>15 credits</span>
            </button>
            <Button variant="outline" size="sm" aria-label="New chat" className="gap-1 px-2 sm:px-3"><Plus size={15}/><span className="hidden sm:inline">New chat</span></Button>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto px-4 sm:px-7">
          <div className="mx-auto max-w-3xl space-y-6 py-6">
            <div className="pt-3 text-center sm:pt-[3vh]">
              <StudioArt scene="assistant"/>
              <h1 className="mt-4">How can I help, Alex?</h1>
              <p className="mt-2 text-sm text-muted-foreground">6 open tasks · 2 completed</p>
            </div>
            <div className="mt-4 space-y-2">
              <p className="sr-only">Quick prompts</p>
              <div className="mx-auto grid max-w-xl gap-2 sm:grid-cols-2">
                {suggestions.map(prompt => <div key={prompt} className="rounded-lg border px-4 py-3 text-left text-sm leading-5">{prompt}</div>)}
              </div>
            </div>
          </div>
        </div>
        <div className="mx-auto w-full max-w-3xl px-4 pb-5 pt-2">
          <div className="flex items-center gap-2 rounded-xl border bg-card p-2">
            <Button variant="outline" size="icon" aria-label="Attach file" title="Attach file (PDF, DOCX, TXT)" className="h-10 w-10 shrink-0 border-slate-200 hover:bg-slate-50">
              <Paperclip className="h-4 w-4 text-slate-500"/>
            </Button>
            <input aria-label="Message to AI Assistant" placeholder="Ask me anything, Alex…" className="h-10 min-w-0 flex-1 border-0 bg-transparent text-sm shadow-none outline-none placeholder:text-muted-foreground"/>
            <Button aria-label="Send message" disabled className="h-10 w-10 shrink-0 bg-foreground hover:bg-foreground/85"><SendHorizontal className="h-4 w-4"/></Button>
          </div>
        </div>
      </div>
    </div>
  )
}

export function LandingPage({ onLogin, onSignUp }: LandingPageProps) {
  useLayoutEffect(() => {
    if (window.location.hash) return
    const previous = window.history.scrollRestoration
    window.history.scrollRestoration = "manual"
    window.scrollTo({ top: 0, left: 0, behavior: "instant" })
    return () => { window.history.scrollRestoration = previous }
  }, [])

  const [isVisible, setIsVisible] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [selectedDetail, setSelectedDetail] = useState<string | null>(null)

  const openDetail = (title: string) => {
    setSelectedDetail(title)
    setMobileMenuOpen(false)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 80)
    return () => clearTimeout(timer)
  }, [])

  const landingRef = useLandingMotion(selectedDetail)


  return (
    <div className="min-h-screen overflow-clip bg-slate-50 text-[#171717]">
      <nav className="sticky top-0 z-50 bg-slate-50/95 backdrop-blur-xl">
        <div className="relative mx-auto flex h-[68px] max-w-7xl items-center justify-between px-5 sm:px-8">
          <BrandLogo className={`w-[108px] shrink-0 sm:w-[132px] transition-all duration-500 ${isVisible ? "translate-y-0 opacity-100" : "-translate-y-2 opacity-0"}`} />
          <LandingMenus open={openDetail}/>
          <div className="flex items-center gap-2"><Button variant="outline" onClick={onLogin} className="hidden h-9 rounded-md border-slate-300 px-4 text-sm font-medium text-slate-900 shadow-none sm:inline-flex">Sign in</Button><Button onClick={onSignUp} className="max-[369px]:hidden h-9 rounded-md bg-blue-600 px-4 text-sm font-medium text-white shadow-sm hover:bg-blue-700">Create workspace</Button><button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} aria-label="Toggle navigation" aria-expanded={mobileMenuOpen} className="ml-1 rounded-md p-2 text-slate-500 lg:hidden"><Menu className="h-5 w-5" /></button></div>
        </div>
        {mobileMenuOpen && <MobileMenus open={openDetail}/>}
      </nav>

      {selectedDetail ? <DetailView name={selectedDetail} open={openDetail} onBack={() => {
        setSelectedDetail(null)
        window.scrollTo(0, 0)
      }} onSignUp={onSignUp} /> : <main ref={landingRef}>
        <section className="mx-auto max-w-7xl px-5 pt-10 sm:px-8 sm:pt-12">
          <div className="sm:text-center">
            <h1 data-reveal="" className="text-[clamp(2rem,10.3vw,2.5rem)] leading-[1.01] sm:text-5xl lg:text-[64px] lg:leading-[.98]">
              All your tasks.<br />
              <HeroMark/>One clear flow.
            </h1>
            <p data-reveal="" data-delay="70" className="mx-auto mt-5 max-w-xl font-display leading-[1.4] tracking-[-.02em] text-slate-500">
              Plan, track, and deliver work with a focused, flexible workspace.<br className="hidden sm:block" /> Tasks, projects, and AI in one beautifully simple flow.
            </p>
            <div data-reveal="" data-delay="140" className="mt-6 flex gap-3 sm:justify-center">
              <Button onClick={onSignUp} className="h-11 gap-2 px-4 sm:px-5">Create workspace <ArrowRight size={16}/></Button>
              <Button variant="outline" onClick={onLogin} className="h-11 bg-white px-5 sm:px-8">Sign in</Button>
            </div>
          </div>
          <WorkspacePreview />
        </section>

        <section id="method" className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
          <h2 data-reveal="" className="text-4xl sm:text-center sm:text-5xl">Make progress visible.</h2>
          <p data-reveal="" data-delay="60" className="mt-4 text-slate-500 sm:text-center">Turn work into clear momentum with flexible views, built-in AI, and a workspace for your team.</p>
          <div className="my-12 grid gap-6 sm:grid-cols-3 sm:divide-x">
            {features.map(({icon:Icon,title,description}, index)=>(
              <div key={title} data-reveal="" data-delay={index * 80} className="sm:px-6">
                <h3 className="flex items-center gap-3 text-lg"><Icon size={20}/>{title}</h3>
                <p className="mt-3 text-sm leading-6 text-slate-600">{description}</p>
              </div>
            ))}
          </div>
          <button onClick={() => document.getElementById("launch-week")?.scrollIntoView({behavior:"smooth"})} className="mx-auto flex items-center gap-2 text-sm">See how it works <ArrowDown size={16}/></button>
        </section>

        <section id="ai-intelligence" className="border-y py-20">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 sm:px-8 lg:grid-cols-[1fr_1.7fr]">
            <div data-reveal="">
              <Sparkles className="mb-5 text-orange-600" />
              <h2 className="text-4xl leading-[1.05] sm:text-5xl">Turn a goal into a task list.</h2>
              <p className="mt-5 leading-6 text-slate-500">Describe your project to the AI assistant. Break down the work, estimate time, and decide what to do first.</p>
            </div>
            <div data-reveal="panel" data-delay="90" className="overflow-hidden rounded-xl border shadow-sm"><AIAssistantPreviewAccurate /></div>
          </div>
        </section>

        <LaunchStory />

        <section id="features" className="overflow-hidden bg-white"><div className="mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:py-32"><div data-reveal="" className="mb-14 text-center"><p className="text-sm font-medium text-blue-600">Everything you need to ship work</p><h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-slate-950 sm:text-4xl">A calmer way to get things done.</h2></div><div data-reveal="" data-delay="80"><FeatureCarousel /></div></div></section>

        <section id="footer" className="border-t bg-slate-50 text-slate-950"><div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-24"><div data-reveal="" className="flex flex-col justify-between gap-10 border-b border-slate-200 pb-16 sm:flex-row sm:items-end"><div><h2 className="text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">Ready to get started?</h2><p className="mt-4 max-w-sm text-base leading-7 text-slate-600">Create your workspace and start getting things done.</p></div><Button onClick={onSignUp} className="h-12 self-start rounded-md bg-blue-600 px-7 text-base text-white hover:bg-blue-700 sm:self-auto">Create workspace <ArrowRight className="ml-2 h-4 w-4" /></Button></div><footer data-reveal="" data-delay="80" className="grid gap-10 pt-12 sm:grid-cols-[1.5fr_1fr_1fr_1fr]"><div><BrandLogo className="w-[150px]"  /><p className="mt-5 max-w-xs text-sm leading-6 text-slate-500">The modern task management platform for productive teams.</p></div>{sections.map(section => (
          <div key={section.label}>
            <p className="text-sm font-medium">{section.label}</p>
            <div className="mt-4 flex flex-col items-start gap-3 text-sm text-neutral-600">
              {section.items.map(item => <button key={item.name} onClick={() => openDetail(item.name)} className="text-left hover:text-black">{item.name}</button>)}
            </div>
          </div>
        ))}</footer><div className="mt-12 flex flex-col justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-600 sm:flex-row"><span>© 2026 TaskFlow. All rights reserved.</span><span><Link href="/privacy" className="hover:text-slate-600 transition-colors">Privacy</Link> &nbsp;&nbsp; <Link href="/terms" className="hover:text-slate-600 transition-colors">Terms</Link></span></div></div></section>
      </main>}
    </div>
  )
}
