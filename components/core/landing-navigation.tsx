"use client"

import { BrandLogo } from "@/components/layout/brand-logo"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { topics, type TopicName } from "@/lib/seo"
import { useEffect, useRef, useState } from "react"
import { Menu, ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, CalendarDays, CheckSquare, ChevronDown, CircleCheck, Clock, History, Kanban, Layers3, Pencil, Settings2, Users } from "lucide-react"
import { AssistantMascot } from "../ai/assistant-mascot"

type Topic = {
  name: TopicName
  summary: string
  icon: typeof Users | typeof AssistantMascot
  title: string
  intro: string
  rows: [string, string][]
}

export const sections: { label: string; items: Topic[] }[] = [
  { label: "Product", items: [
    {
      name: "Task management", icon: CheckSquare, summary: "Owners, deadlines and subtasks",
      title: "What does “done” look like?",
      intro: "Put the brief, owner and deadline on one task. Use subtasks to spell out exactly what needs to happen before you close it.",
      rows: [
        ["Write the outcome", "“Publish the Forma launch page” gives Alex a finish line. Add the page link and the approved copy to the description."],
        ["Break up the work", "List the checks separately so the next person can see what’s left, even if the main task is still in progress."],
        ["Keep the decision", "Leave a comment with the final URL and the reason for any last-minute changes. Then mark the task complete."],
      ],
    },
    {
      name: "Views", icon: Layers3, summary: "My Tasks, Board and Calendar",
      title: "One launch, three views.",
      intro: "Check your own priorities, see where the launch stands or look ahead to Friday. Each view uses the same tasks.",
      rows: [
        ["My Tasks", "Start with your own list. Open the launch page task to check its priority, due date and remaining steps."],
        ["Board", "Filter by priority to find urgent work. Drag the page into In progress when you start building it."],
        ["Calendar", "Check the launch date against the rest of the week. Only tasks with a due date appear here."],
      ],
    },
    {
      name: "AI assistant", icon: AssistantMascot, summary: "Task planning and document review",
      title: "Ask about the work on your plate.",
      intro: "Bring a question or attach a brief. The assistant can use your tasks to suggest a plan, draft an update or propose a new task for you to confirm.",
      rows: [
        ["Plan the morning", "“Which tasks are due today? Put the ones blocking someone else first and explain why.”"],
        ["Read a brief", "Attach a PDF, DOCX or TXT file and ask “Which deliverables have a deadline, and which still need an owner?”"],
        ["Prepare a handoff", "“Draft a short update from my completed tasks. End with the decisions I need from the team.”"],
      ],
    },
  ] },
  { label: "Solutions", items: [
    {
      name: "For teams", icon: Users, summary: "A launch plan with clear owners",
      title: "Who’s taking the next step?",
      intro: "Follow the Forma team through launch week. Each handoff names the person taking over and the decision they need.",
      rows: [
        ["Approve the launch copy", "Maya adds the final headline in a task comment and invites Alex to take on the page build."],
        ["Build the launch page", "Alex accepts the invitation, moves the task to In progress and shares a preview for review."],
        ["Send the announcement", "Leo checks the published link before sending the announcement and records the send time in a comment."],
      ],
    },
    {
      name: "For design", icon: Pencil, summary: "From a type specimen to final files",
      title: "Keep feedback beside the file.",
      intro: "See how a type studio reviews a new font. Each task records the version, the review question and the decision that follows.",
      rows: [
        ["Set the specimen", "Leo attaches a proof of Forma in regular and bold. The description lists the sizes and characters to check."],
        ["Review the numerals", "Maya flags the spacing in 2026 and adds a screenshot to the discussion so Leo can reproduce it."],
        ["Package the final files", "Leo checks both weights, confirms the version number and leaves a link to the approved files."],
      ],
    },
    {
      name: "For operations", icon: Settings2, summary: "A checklist for each new client",
      title: "Start each client handoff with a plan.",
      intro: "Walk through a client’s first week, from the initial request to a kickoff with the right people and files.",
      rows: [
        ["Collect the brief", "Alex records the client contact, requested start date and missing files in the intake task."],
        ["Confirm access", "Leo adds one subtask per tool and checks each off after the client confirms access."],
        ["Run the kickoff", "Maya posts the meeting notes and assigns the first deliverable with a due date."],
      ],
    },
  ] },
  { label: "Resources", items: [
    {
      name: "Documentation", icon: BookOpen, summary: "Your first task, from setup to done",
      title: "Getting started with TaskFlow",
      intro: "Create a task, share it with a teammate and track it on your board.",
      rows: [
        ["Create a task", "Choose Add task in the sidebar. Enter a title, choose a priority and add a due date if the task belongs on your calendar. Save it, then open My Tasks."],
        ["Share the work", "Add a teammate as an assignee. Ask them to open Invitations and accept the task. They can find accepted work in Shared with Me."],
        ["Update progress", "Open Board and search for the task by title. Drag it from To do to In progress. You can also use the three dots on the card to change its status."],
        ["Find a missing task", "Clear the board search and set the priority filter to All priorities. If the task appears on the board but not on Calendar, check its due date."],
      ],
    },
    {
      name: "Guides", icon: CalendarDays, summary: "A practical weekly planning routine",
      title: "Plan a week you can finish",
      intro: "Use these three short routines to decide what fits, protect time to work and catch slipped deadlines.",
      rows: [
        ["Monday · Choose the commitments", "Open Calendar and list the deadlines you can’t move. For each, work backward to the first review. Add that review as a separate task so it has its own date."],
        ["Each morning · Protect one block", "Choose one high-priority task in Board. Open its three-dot menu and select Start Focus Mode. Before starting the timer, write down the one result you want from the session."],
        ["Friday · Review unfinished work", "Read through In progress. For every open card, write the next action or name the missing decision. Change the deadline only after checking next week’s calendar."],
      ],
    },
    {
      name: "Changelog", icon: History, summary: "Updates to the workspace and assistant",
      title: "What’s new in TaskFlow",
      intro: "Recent changes to the tools you use every day.",
      rows: [
        ["AI credits", "Each user gets 15 Assistant replies and 15 Smart Suggestions analyses. Each balance refills 24 hours after its first use. Select the balance in either feature to see when it refills."],
        ["Copy a reply", "Use the copy icon below an assistant response to copy the text without Markdown heading markers."],
        ["Sidebar themes", "Choose a light or dark sidebar from Settings. The workspace keeps its current layout when you switch."],
        ["Landing page previews", "The workspace and board examples now use the same components as the app. Sample board cards stay read-only."],
      ],
    },
  ] },
]

type OpenTopic = () => void

function Example({ topic }: { topic: Topic }) {
  if (topic.name === "AI assistant") return <>
    <p className="ml-auto w-fit rounded-2xl rounded-tr-sm bg-neutral-100 px-4 py-3">What should I finish before Friday?</p>
    <div className="mt-6 flex items-start gap-3"><AssistantMascot size={36} className="shrink-0"/>
      <div><strong>Start with the launch page.</strong>
        <p className="mt-2 text-neutral-600">Leo needs the published link for Friday’s announcement. Review the copy today and leave Thursday for testing.</p>
      </div>
    </div>
  </>
  if (topic.name === "Views") return <>
    <div className="flex items-center gap-2 border-b pb-4 font-medium"><Kanban size={17}/>Forma launch</div>
    <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
      {["To do", "In progress", "Done"].map((status,i) => <div key={status} className="rounded-lg bg-neutral-100 p-1.5 sm:p-3">
        <div className="mb-3 flex flex-wrap items-center gap-1"><span className={["size-2 rounded-full bg-neutral-400","size-2 rounded-full bg-amber-400","size-2 rounded-full bg-emerald-600"][i]}/>{status}</div>
        <div className="rounded-md border bg-white p-2 font-medium shadow-sm">{["Send email","Build page","Edit copy"][i]}<p className="mt-5 font-normal text-neutral-500">{["Leo","Alex","Maya"][i]}</p></div>
      </div>)}
    </div>
  </>
  return <>
    <div className="flex items-center gap-2 text-xs text-neutral-600"><Clock size={15}/> In progress <span className="ml-auto">Due Thursday</span></div>
    <h3 className="my-5 text-xl font-semibold tracking-tight">Publish the Forma launch page</h3>
    {["Add approved copy", "Check mobile layout", "Share the published link"].map((step,i) =>
      <div key={step} className="flex items-center gap-3 border-t py-2.5">
        {i < 2 ? <CircleCheck size={17} className="text-emerald-700"/> : <span className="size-4 rounded-full border border-neutral-400"/>}
        <span className={i < 2 ? "text-neutral-500 line-through" : ""}>{step}</span>
      </div>)}
  </>
}

function MenuLinks({ items, open }: { items: Topic[]; open: OpenTopic }) {
  const [active, setActive] = useState(0)
  const topic = items[active]
  const isProduct = items === sections[0].items
  return <div className="grid gap-2 lg:grid-cols-[1.05fr_1fr]">
    <div className="space-y-1">
      {items.map(({name, summary, icon: Icon}, index) => (
        <Link key={name} href={topics[name][0]} onFocus={() => setActive(index)} onMouseEnter={() => setActive(index)} onClick={open}
          className={"flex w-full items-center gap-3 rounded-lg px-3 py-4 text-left transition-colors hover:bg-neutral-100 " + (active === index ? "lg:bg-neutral-100" : "")}>
          <Icon size={name === "AI assistant" ? 25 : 19} className="shrink-0 text-neutral-800"/>
          <span className="flex-1"><span className="block text-sm font-medium text-neutral-950">{name}</span>
            <span className="mt-1 block text-xs leading-5 text-neutral-500">{summary}</span></span>
          <ArrowUpRight size={15} className={active === index ? "text-neutral-800" : "text-neutral-300"}/>
        </Link>
      ))}
    </div>
    <div aria-hidden="true" className="relative hidden overflow-hidden rounded-lg bg-[#eeeae3] lg:block">
      {isProduct ? <div className="absolute inset-x-4 top-7 rotate-[-3deg] rounded-xl border bg-white p-4 text-sm leading-5 text-neutral-900 shadow-md"><Example topic={topic}/></div> :
        <div className="absolute inset-x-6 top-6 rotate-[-3deg] border bg-white p-5 text-neutral-900 shadow-md">
          <div className="mb-4 flex justify-between font-mono text-xs text-neutral-500">{topic.name}<span className="text-xl text-[#ff601f]">✳</span></div>
          <p className="mb-4 text-xl font-medium leading-tight tracking-tight">{topic.title}</p>
          {topic.rows.map(([title], i) => <p key={title} className="truncate border-t py-2 text-xs"><span className="mr-3 text-neutral-400">0{i+1}</span>{title}</p>)}
        </div>}
    </div>
  </div>
}

function LandingMenus() {
  const [menu, setMenu] = useState<string | null>(null)
  const container = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!menu) return
    const dismiss = (event: PointerEvent) => {
      if (!container.current?.contains(event.target as Node)) setMenu(null)
    }
    document.addEventListener("pointerdown", dismiss)
    return () => document.removeEventListener("pointerdown", dismiss)
  }, [menu])
  return <div ref={container} className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-2 lg:flex"
    onBlur={event => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setMenu(null) }}
    onKeyDown={event => {
      if (event.key === "Escape" && menu) {
        event.currentTarget.querySelector<HTMLButtonElement>('[aria-expanded="true"]')?.focus()
        setMenu(null)
      }
    }}>
    {sections.map(({ label, items }) => <div key={label}>
      <button onClick={() => setMenu(menu === label ? null : label)} aria-expanded={menu === label}
        className="flex items-center gap-1.5 rounded-md px-3 py-2 text-sm text-neutral-600 hover:bg-black/5 aria-expanded:bg-black/5 aria-expanded:text-black">
        {label}<ChevronDown size={14} className={menu === label ? "rotate-180" : ""}/>
      </button>
      {menu === label && <div className="absolute left-1/2 top-full mt-3 w-[740px] -translate-x-1/2 rounded-2xl border bg-white p-3 shadow-[0_16px_54px_#1818181a]">
        <MenuLinks items={items} open={() => setMenu(null)}/>
      </div>}
    </div>)}
  </div>
}

function MobileMenus({ open }: { open: OpenTopic }) {
  return <div className="max-h-[calc(100dvh-68px)] divide-y overflow-y-auto border-y bg-white px-5 lg:hidden">
    {sections.map(({label, items}) => <details key={label} className="group">
      <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-sm font-medium">{label}<ChevronDown size={16} className="group-open:rotate-180"/></summary>
      <MenuLinks items={items} open={open}/>
    </details>)}
  </div>
}

function Handoffs({ topic }: { topic: Topic }) {
  const [step, setStep] = useState(0)
  const owners = topic.name === "For design" ? ["Leo","Maya","Leo"] : topic.name === "For teams" ? ["Maya","Alex","Leo"] : ["Alex","Leo","Maya"]
  return <div className="mt-12 grid overflow-hidden rounded-xl border bg-white md:grid-cols-2">
    <div className="divide-y">
      {topic.rows.map(([title],i) => <button key={title} aria-pressed={step === i} onClick={() => setStep(i)}
        className="flex w-full items-center gap-4 px-5 py-7 text-left hover:bg-neutral-50 aria-pressed:bg-neutral-900 aria-pressed:text-white sm:px-8">
        <span className="font-mono text-xs opacity-65">{["MON","WED","FRI"][i]}</span>
        <span className="flex-1 font-medium">{title}</span><ArrowRight size={17}/>
      </button>)}
    </div>
    <div aria-live="polite" className="flex flex-col justify-center bg-[#eeeae3] p-7 sm:p-12">
      <div className="flex items-center gap-3 text-sm"><span className="grid size-9 place-items-center rounded-full bg-white">{owners[step][0]}</span>{owners[step]}</div>
      <p className="mt-6 text-xl leading-relaxed tracking-tight">{topic.rows.map(([title, body], i) => (
        <span key={title} hidden={step !== i}>{body}</span>
      ))}</p>
    </div>
  </div>
}

export function DetailView({ name }: { name: TopicName }) {
  const section = sections.find(group => group.items.some(item => item.name === name))!
  const topic = section.items.find(item => item.name === name)!
  const resource = section.label === "Resources"
  const product = section.label === "Product"
  const intro = <>
    <p className="mb-4 text-sm font-medium text-neutral-600">{section.label} / {topic.name}</p>
    <h1 className="max-w-3xl text-balance text-4xl font-semibold leading-[1.04] tracking-[-.055em] sm:text-6xl">{topic.title}</h1>
    <p className="mt-5 max-w-xl text-base leading-7 text-neutral-600">{topic.intro}</p>
  </>
  return <main className="mx-auto min-h-screen max-w-7xl px-5 pb-24 pt-7 sm:px-8">
    <div className="mb-12 flex flex-wrap items-center justify-between gap-5 border-b pb-5 text-sm sm:mb-16">
      <Link href="/" className="flex items-center gap-2 text-neutral-600 hover:text-black"><ArrowLeft size={15}/>Back to home</Link>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        {section.items.map(item => <Link href={topics[item.name][0]} key={item.name} aria-current={name === item.name ? "page" : undefined}
          className="flex items-center gap-2 text-neutral-500 hover:text-black aria-[current=page]:font-medium aria-[current=page]:text-black">{name === item.name && <span className="size-2 rounded-full bg-[#ff601f]"/>}{item.name}</Link>)}
      </div>
    </div>
    {resource ? <article className="mx-auto max-w-5xl">
      {intro}
      <div className="mt-12 grid gap-8 border-t pt-8 lg:grid-cols-[260px_1fr] lg:gap-16">
        <aside className="flex flex-col items-start gap-4 self-start text-left text-sm text-neutral-600 lg:sticky lg:top-24">
          {topic.rows.map(([title],i) => <button key={title} className="flex gap-3 text-left hover:text-black" onClick={() => document.getElementById("topic-"+i)?.scrollIntoView()}>
            <span className="font-mono text-neutral-400">0{i+1}</span>{title}</button>)}
        </aside>
        <div className="divide-y">{topic.rows.map(([title,body],i) => <section id={"topic-"+i} key={title} className="scroll-mt-24 py-8 first:pt-0">
          <h2 className="text-2xl font-medium tracking-tight">{title}</h2><p className="mt-3 leading-7 text-neutral-600">{body}</p>
        </section>)}</div>
      </div>
    </article> : product ? <>
      <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div>{intro}</div>
        <div className="rounded-2xl bg-[#eeeae3] px-3 py-8 sm:p-12">
          <div className="mx-auto max-w-md rounded-xl border bg-white p-4 text-sm leading-6 shadow-[0_12px_28px_#34291512] sm:p-7"><Example topic={topic}/></div>
        </div>
      </div>
      <div className="mt-14 grid gap-8 border-t pt-8 md:grid-cols-3">
        {topic.rows.map(([title,body],i) => <div key={title}>
          <span className="font-mono text-xs text-neutral-500">0{i+1}</span>
          <h2 className="mb-2 mt-3 text-xl font-medium tracking-tight">{title}</h2><p className="text-sm leading-6 text-neutral-600">{body}</p>
        </div>)}
      </div>
    </> : <>{intro}<Handoffs key={name} topic={topic}/></>}
    <Link href="/signup" className="mt-10 inline-flex items-center gap-3 rounded-md bg-neutral-900 px-5 py-3 text-sm font-medium text-white hover:bg-black">Create workspace <ArrowRight size={16}/></Link>
  </main>
}


export function MarketingNav() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  return (
    <nav className="sticky top-0 z-50 bg-slate-50/95 backdrop-blur-xl">
        <div className="relative mx-auto flex h-[68px] max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link href="/" aria-label="TaskFlow home"><BrandLogo className="w-[108px] shrink-0 sm:w-[132px]" /></Link>
          <LandingMenus/>
          <div className="flex items-center gap-2"><Button variant="outline" asChild className="hidden h-9 rounded-md border-slate-300 px-4 text-sm font-medium text-slate-900 shadow-none sm:inline-flex"><Link href="/login">Sign in</Link></Button><Button asChild className="max-[369px]:hidden h-9 rounded-md bg-blue-600 px-4 text-sm font-medium text-white shadow-sm hover:bg-blue-700"><Link href="/signup">Create workspace</Link></Button><button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} aria-expanded={mobileMenuOpen} aria-label="Toggle navigation" className="ml-1 rounded-md p-2 text-slate-500 lg:hidden"><Menu className="h-5 w-5" /></button></div>
        </div>
        {mobileMenuOpen && <MobileMenus open={() => setMobileMenuOpen(false)}/>}
      </nav>
  )
}

export function MarketingFooter() {
  return (
    <section id="footer" className="border-t bg-slate-50 text-slate-950"><div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-24"><div data-reveal="" className="flex flex-col justify-between gap-10 border-b border-slate-200 pb-16 sm:flex-row sm:items-end"><div><h2 className="text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">Ready to get started?</h2><p className="mt-4 max-w-sm text-base leading-7 text-slate-600">Create your workspace and start getting things done.</p></div><Button asChild className="h-12 self-start rounded-md bg-blue-600 px-7 text-base text-white hover:bg-blue-700 sm:self-auto"><Link href="/signup">Create workspace <ArrowRight className="ml-2 h-4 w-4" /></Link></Button></div><footer data-reveal="" data-delay="80" className="grid gap-10 pt-12 sm:grid-cols-[1.5fr_1fr_1fr_1fr]"><div><BrandLogo className="w-[150px]"  /><p className="mt-5 max-w-xs text-sm leading-6 text-slate-500">The modern task management platform for productive teams.</p></div>{sections.map(section => (
          <div key={section.label}>
            <p className="text-sm font-medium">{section.label}</p>
            <div className="mt-4 flex flex-col items-start gap-3 text-sm text-neutral-600">
              {section.items.map(item => <Link key={item.name} href={topics[item.name][0]} className="text-left hover:text-black">{item.name}</Link>)}
            </div>
          </div>
        ))}</footer><div className="mt-12 flex flex-col justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-600 sm:flex-row"><span>© 2026 TaskFlow. All rights reserved.</span><span><Link href="/privacy" className="hover:text-slate-600 transition-colors">Privacy</Link> &nbsp;&nbsp; <Link href="/terms" className="hover:text-slate-600 transition-colors">Terms</Link></span></div></div></section>
  )
}
