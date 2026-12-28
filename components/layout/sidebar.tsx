"use client"

import {
  House, Plus, CheckSquare, Calendar, Kanban, Activity,
  Settings, Menu, Bot, Sparkles, Zap,
  ChevronLeft, Mail, UserPlus, Users,
  PanelLeftClose, PanelLeftOpen, Search
} from "lucide-react"
import { BrandLogo } from "@/components/layout/brand-logo"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useState } from "react"

interface SidebarProps {
  activeView: string
  onViewChange: (view: string) => void
  invitationsCount?: number
  inboxCount?: number
  onOpenSearch?: () => void
}

const overviewNav = [
  { id: "dashboard",   label: "Dashboard",   icon: House },
  { id: "inbox",       label: "Inbox",       icon: Mail },
  { id: "activity",    label: "Activity",    icon: Activity },
]

const tasksNav = [
  { id: "tasks",       label: "My Tasks",    icon: CheckSquare },
  { id: "add-task",    label: "Add Task",    icon: Plus },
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
  { id: "ai-assistant",    label: "AI Assistant",    icon: Bot },
  { id: "smart-suggestions",label: "Smart Suggestions", icon: Sparkles },
]

function NavGroup({ label, items, activeView, onViewChange, collapsed, invitationsCount = 0, inboxCount = 0 }: {
  label: string
  items: typeof overviewNav
  activeView: string
  onViewChange: (v: string) => void
  collapsed: boolean
  invitationsCount?: number
  inboxCount?: number
}) {
  return (
    <div className="space-y-1">
      {!collapsed && (
        <p className="sr-only">
          {label}
        </p>
      )}
      {items.map(item => {
        const Icon = item.icon
        const active = activeView === item.id
        return (
          <button
            key={item.id}
            aria-current={active ? "page" : undefined}
            onClick={() => onViewChange(item.id)}
            title={collapsed ? item.label : undefined}
            className={cn(
              "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-normal transition-all duration-150 group",
              active
                ? "bg-black/[.065] text-slate-950 font-semibold dark:bg-white/10 dark:text-white"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            )}
          >
            <div className="relative">
              <Icon className={cn("h-4 w-4 shrink-0", active ? "text-foreground" : "text-slate-500 group-hover:text-slate-950 dark:group-hover:text-white")} />
              {item.id === "invitations" && invitationsCount > 0 && (
                <span className={cn(
                  "absolute flex items-center justify-center rounded-full bg-blue-500 text-white font-bold",
                  collapsed ? "-top-1 -right-1 h-2 w-2" : "hidden"
                )} />
              )}
              {item.id === "inbox" && inboxCount > 0 && (
                <span className={cn(
                  "absolute flex items-center justify-center rounded-full bg-blue-500 text-white font-bold",
                  collapsed ? "-top-1 -right-1 h-2 w-2" : "hidden"
                )} />
              )}
            </div>
            {!collapsed && (
              <div className="flex flex-1 items-center justify-between min-w-0">
                <span className="truncate">{item.label}</span>
                {item.id === "invitations" && invitationsCount > 0 && (
                  <span className="flex h-5 items-center justify-center rounded-full bg-neutral-200 px-1.5 text-[11px] font-medium text-neutral-900 shrink-0">
                    {invitationsCount}
                  </span>
                )}
                {item.id === "inbox" && inboxCount > 0 && (
                  <span className="flex h-5 items-center justify-center rounded-full bg-neutral-200 px-1.5 text-[11px] font-medium text-neutral-900 shrink-0">
                    {inboxCount}
                  </span>
                )}
              </div>
            )}
          </button>
        )
      })}
    </div>
  )
}

export function Sidebar({ activeView, onViewChange, invitationsCount = 0, inboxCount = 0, onOpenSearch }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <div className={cn(
      "flex h-full flex-col bg-[#fafafa] dark:bg-slate-950 border-r border-slate-200/80 dark:border-slate-800 transition-[width] duration-200",
      collapsed ? "w-16" : "w-60"
    )}>
      {/* Logo */}
      <div className={cn("h-[72px] flex items-center px-4 shrink-0", collapsed ? "justify-center px-0" : "")}>
        <BrandLogo showText={!collapsed} className={collapsed ? "w-8 dark:invert" : "w-[145px] dark:invert"} />
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-2">
        <NavGroup label="Overview" items={overviewNav} activeView={activeView} onViewChange={onViewChange} collapsed={collapsed} inboxCount={inboxCount} />
        <NavGroup label="Tasks" items={tasksNav} activeView={activeView} onViewChange={onViewChange} collapsed={collapsed} />
        {!collapsed && <div className="border-t border-slate-200 dark:border-slate-800 my-2" />}
        <NavGroup label="Team" items={teamNav} activeView={activeView} onViewChange={onViewChange} collapsed={collapsed} invitationsCount={invitationsCount} />
        {!collapsed && <div className="border-t border-slate-200 dark:border-slate-800 my-2" />}
        <NavGroup label="AI" items={aiNav} activeView={activeView} onViewChange={onViewChange} collapsed={collapsed} />
        <NavGroup label="System" items={settingsNav} activeView={activeView} onViewChange={onViewChange} collapsed={collapsed} />
      </nav>

      {/* Bottom Collapse Button */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 shrink-0">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className={cn(
            "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-normal transition-all duration-150 group",
            "text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800",
            collapsed ? "justify-center px-0" : ""
          )}
          title={collapsed ? "Expand Sidebar" : "Collapse Sidebar"}
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-slate-950 dark:group-hover:text-white" />
          ) : (
            <PanelLeftClose className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-slate-950 dark:group-hover:text-white" />
          )}
        </button>
      </div>
    </div>
  )
}
