"use client"
import { AssistantMascot } from "@/components/ai/assistant-mascot"

import { useState } from "react"
import {
  House, Plus, CheckSquare, Calendar, Kanban, Activity, Settings, Sparkles,
  ChevronLeft, ChevronRight, Mail, UserPlus, Users, Play, Timer, ArrowLeft, Sun, Moon,
} from "lucide-react"
import { BrandLogo } from "@/components/layout/brand-logo"
import { Command, CommandInput, CommandList, CommandItem, CommandEmpty } from "@/components/ui/command"
import { DEFAULT_FOCUS_MINUTES } from "@/components/core/focus-mode"
import styles from "./sidebar.module.css"

export type SidebarTheme = "porcelain" | "graphite"

interface SidebarProps {
  theme: SidebarTheme
  onThemeChange: (theme: SidebarTheme) => void
  activeView: string
  onViewChange: (view: string) => void
  invitationsCount: number
  inboxCount: number
  tasks: {id:string; title:string; status:string}[]
  onFocus: (id:string) => void
  mobile?: boolean
}

const overviewNav = [
  { id: "dashboard",   label: "Dashboard",   icon: House },
  { id: "inbox",       label: "Inbox",       icon: Mail },
  { id: "activity",    label: "Activity",    icon: Activity },
]

const tasksNav = [
  { id: "tasks",       label: "My Tasks",    icon: CheckSquare },
  { id: "kanban",      label: "Board",       icon: Kanban },
  { id: "calendar",    label: "Calendar",    icon: Calendar },
]

const teamNav = [
  { id: "shared-tasks",label: "Shared with Me", icon: Users },
  { id: "invitations", label: "Invitations", icon: UserPlus },
]

const settingsNav = [
  { id: "settings",    label: "Settings",    icon: Settings },
]

const aiNav = [
  { id: "ai-assistant",    label: "AI Assistant",    icon: AssistantMascot },
  { id: "smart-suggestions",label: "Smart Suggestions", icon: Sparkles },
]

export function Sidebar({ theme, onThemeChange, activeView, onViewChange, invitationsCount, inboxCount, tasks, onFocus, mobile }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false)
  const [choosing, setChoosing] = useState(false)
  const compact = collapsed && !choosing

  function navigate(view: string) {
    setChoosing(false)
    onViewChange(view)
  }

  function renderLink({ id, label, icon: Icon }: typeof overviewNav[number] | typeof aiNav[number]) {
    const count = id === "inbox" ? inboxCount : id === "invitations" ? invitationsCount : 0
    const active = activeView === id
    return (
      <button key={id} className={styles.link} aria-current={active ? "page" : undefined}
        title={compact ? label : undefined} onClick={() => navigate(id)}>
        <Icon size={id === "ai-assistant" ? 21 : 17} className={id === "ai-assistant" ? "-mx-0.5" : undefined} strokeWidth={1.75} aria-hidden="true"/>
        <span className={compact ? "sr-only" : styles.label}>{label}</span>
        {count > 0 ? <span className={styles.count}>{count}</span> :
          active && !compact && <span className={styles.dot}/>}
      </button>
    )
  }

  const add = (
    <button className={styles.add} onClick={() => navigate("add-task")}
      aria-current={activeView === "add-task" ? "page" : undefined} title="Add task">
      <Plus size={17}/><span className={compact ? "sr-only" : undefined}>Add task</span>
    </button>
  )

  return (
    <aside className={styles.sidebar} data-theme={theme} data-compact={compact} aria-label="TaskFlow workspace">
      <div className={styles.brand}>
        {!compact && <BrandLogo light={theme === "graphite"} className="w-[134px]"/>}
        {!mobile && !choosing && (
          <button className={styles.collapse} onClick={()=>setCollapsed(!collapsed)}
            aria-expanded={!collapsed} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
            {collapsed ? <ChevronRight size={16}/> : <ChevronLeft size={16}/>}
          </button>
        )}
      </div>

      {choosing ? (
        <div className="flex min-h-0 flex-1 flex-col gap-3 px-1 pb-4" onKeyDown={event=>{
          if (event.key === "Escape") { event.stopPropagation(); setChoosing(false) }
        }}>
          <button className={styles.link} onClick={()=>setChoosing(false)}><ArrowLeft size={16}/>Back to menu</button>
          <div className="px-2">
            <p className="text-base font-semibold">Focus mode</p>
            <p className="mt-1 text-xs opacity-75">Choose an open task to focus on.</p>
          </div>
          <Command label="Choose a task" className="min-h-0 flex-1 bg-transparent text-inherit">
            <CommandInput autoFocus placeholder="Find a task" className="text-inherit placeholder:text-current placeholder:opacity-60"/>
            <CommandList className="max-h-none flex-1 pt-2">
              <CommandEmpty>No open tasks found</CommandEmpty>
              {tasks.filter(t=>t.status!=="completed").map(task=>(
                <CommandItem key={task.id} value={task.id} keywords={[task.title]}
                  className={styles.choice}
                  onSelect={()=>{setChoosing(false); onFocus(task.id)}}>
                  <Timer size={15} className="shrink-0 text-[var(--sidebar-accent)]"/>
                  <span className="truncate">{task.title}</span>
                </CommandItem>
              ))}
            </CommandList>
          </Command>
          {add}
        </div>
      ) : (
        <nav className={styles.menu} aria-label="Workspace">
          <div className={styles.group}>{overviewNav.map(renderLink)}</div>
          <div className={styles.group}>{tasksNav.map(renderLink)}{add}</div>
          <div className={styles.group}>{teamNav.map(renderLink)}{aiNav.map(renderLink)}</div>
          <div className={styles.focusArea}>
            <button className={styles.focus} title="Focus mode" aria-label="Focus mode" onClick={()=>setChoosing(true)}>
              {compact ? <Timer size={18}/> : <>
                <svg width="40" height="40" viewBox="0 0 40 40" fill="none" strokeWidth="4" aria-hidden="true">
                  <circle cx="20" cy="20" r="17" stroke="var(--sidebar-track)"/>
                  <circle cx="20" cy="20" r="17" stroke="var(--sidebar-accent)" strokeDasharray="37 107" strokeLinecap="round" transform="rotate(-90 20 20)"/>
                </svg>
                <span className="flex-1 text-left">Focus mode<span className="block font-normal tabular-nums opacity-85">{DEFAULT_FOCUS_MINUTES}:00</span></span>
                <span className={styles.play}><Play size={13} fill="currentColor"/></span>
              </>}
            </button>
          </div>
          <div className={styles.settings}>
            {settingsNav.map(renderLink)}
            <div role="group" aria-label="Sidebar theme" className={styles.themeSwitch}>
              {(["porcelain", "graphite"] as const).map(option => {
                const Icon = option === "porcelain" ? Sun : Moon
                const label = option === "porcelain" ? "Porcelain light sidebar" : "Graphite dark sidebar"
                return (
                  <button key={option} type="button" aria-label={label} title={label}
                    aria-pressed={theme === option} onClick={() => onThemeChange(option)}>
                    <Icon size={15} aria-hidden="true"/>
                  </button>
                )
              })}
            </div>
          </div>
        </nav>
      )}
    </aside>
  )
}
