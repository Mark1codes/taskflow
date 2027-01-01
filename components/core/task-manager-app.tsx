"use client"
import { normalizeDeadline } from "@/utils/deadline"
import { SignOutScreen } from "@/components/auth/sign-out-screen"

import { useState, useEffect, useRef } from "react"
import { Sidebar, type SidebarTheme } from "@/components/layout/sidebar"
import "./studio.css"
import { Person } from "./studio"
import { Dashboard } from "@/components/core/dashboard"
import { TaskList } from "@/components/tasks/task-list"
import { SharedTasks } from "@/components/tasks/shared-tasks"
import { AddTask } from "@/components/tasks/add-task"
import { Calendar } from "@/components/tasks/calendar-view"
import { KanbanBoard } from "@/components/tasks/kanban-board"
import { Settings } from "@/components/core/settings"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetTrigger } from "@/components/ui/sheet"
import { LogOut, User, SettingsIcon, Menu, Search, Bell, ChevronDown } from "lucide-react"
import { ProfilePage } from "@/components/core/profile-page"
import { CommandPalette } from "@/components/core/command-palette"
import { AIAssistant } from "@/components/ai/ai-assistant"
import { AIWorkPlanner } from "@/components/ai/ai-work-planner"
import { ThemeProvider } from "@/components/layout/theme-provider"
import { FocusMode } from "@/components/core/focus-mode"
import { readFocus } from "./focus-session"
import { ActivityFeed } from "@/components/core/activity-feed"
import { Inbox } from "@/components/tasks/inbox"
import { InvitationsPage } from "@/components/tasks/invitations-page"
import supabase from '@/utils/supabase'

const sidebarThemeKey = "taskflow.sidebar.theme"

interface Task {
  id: string
  title: string
  status: string
  priority: string
  due_date: string
  assignee?: string
  assignee_id?: string
  assignment_status?: string
  category: string
  created_at: string
  updated_at: string
  user_id: string
  description?: string
  completion_note?: string
  completion_reply?: string
  completed_by_id?: string
  completed_by_name?: string
  completed_at?: string
  subtasks?: { id: string; title: string; completed: boolean }[]
  time_spent_minutes?: number
  task_assignees?: { id: string; user_id: string; user_name: string; status: string }[]
}

interface User {
  id: string
  name: string
  email: string
  avatar?: string
}

interface TaskManagerAppProps {
  user: User
  onLogout: () => void | Promise<void>
}

export function TaskManagerApp({ user: initialUser, onLogout }: TaskManagerAppProps) {
  const [activeView, setActiveView] = useState("dashboard")
  const [sidebarTheme, setSidebarTheme] = useState<SidebarTheme>("porcelain")
  useEffect(() => {
    try {
      if (localStorage.getItem(sidebarThemeKey) === "graphite") setSidebarTheme("graphite")
    } catch {
      // Private browsing can restrict storage. Keep the in-memory preference.
    }
  }, [])

  const changeSidebarTheme = (theme: SidebarTheme) => {
    setSidebarTheme(theme)
    try {
      localStorage.setItem(sidebarThemeKey, theme)
    } catch {
      // The theme still works for this session.
    }
  }

  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
  const [tasks, setTasks] = useState<Task[]>([])
  const [currentUser, setCurrentUser] = useState<User | null>(initialUser)
  const [signOutState, setSignOutState] = useState<"idle" | "pending" | "failed">("idle")
  const [isLoading, setIsLoading] = useState(Boolean(initialUser))
  const [focusId, setFocusId] = useState<string | null>(null)
  const [mini, setMini] = useState(false)
  const focusedTask = tasks.find(task => task.id === focusId)
  useEffect(() => {
    if (initialUser?.id) setFocusId(readFocus(initialUser.id).taskId)
  }, [initialUser?.id])

  function startFocus(task: Pick<Task, "id">) {
    // Reopen a minimized session instead of overwriting unsaved minutes.
    setFocusId(focusedTask?.id ?? task.id)
    setMini(false)
  }
  const [aiSessionId, setAiSessionId] = useState<string | null>(null)
  const [pendingInvitations, setPendingInvitations] = useState<Task[]>([])
  const [openTaskId, setOpenTaskId] = useState<string | null>(null)
  const [readInboxTaskIds, setReadInboxTaskIds] = useState<string[]>([])
  const [searchOpen, setSearchOpen] = useState(false)

  const handleViewTaskFromInbox = (task: Task) => {
    const isShared = task.user_id !== currentUser?.id;
    setActiveView(isShared ? "shared-tasks" : "tasks");
    setOpenTaskId(task.id);
  }

  // Sync activeView with URL hash so refreshes stay on the same page
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace("#", "")
      if (hash) {
        setActiveView(hash)
      } else {
        setActiveView("dashboard")
      }
    }
    
    handleHashChange() // Read initial hash on mount

    window.addEventListener("hashchange", handleHashChange)
    return () => window.removeEventListener("hashchange", handleHashChange)
  }, [])

  useEffect(() => {
    const currentHash = window.location.hash.replace("#", "")
    // Update hash when activeView changes (except if it's the default dashboard without a hash)
    if (currentHash !== activeView && !(currentHash === "" && activeView === "dashboard")) {
      window.location.hash = activeView
    }
  }, [activeView])

  useEffect(() => {
    const saved = localStorage.getItem('read_inbox_task_ids')
    if (saved) {
      try { setReadInboxTaskIds(JSON.parse(saved)) } catch {}
    }
  }, [])

  useEffect(() => {
    if (initialUser) {
      setCurrentUser(initialUser)
      fetchTasks(initialUser.id)
      fetchPendingInvitations(initialUser.id)
    }
  }, [initialUser?.id])
  // Load color theme
  useEffect(() => {
    const savedTheme = localStorage.getItem("taskflow-color-theme") || "neutral"
    document.documentElement.setAttribute("data-theme", savedTheme)
  }, [])

  // Dynamically update the browser tab title on every view change
  useEffect(() => {
    const viewTitles: Record<string, string> = {
      dashboard:    "Dashboard",
      tasks:        "My Tasks",
      "add-task":   "Add Task",
      kanban:       "Kanban Board",
      calendar:     "Calendar",
      invitations:  "Invitations",
      "ai-assistant":   "AI Assistant",
      "ai-planner": "AI Work Planner",
      settings:     "Settings",
      profile:      "Profile",
    }
    const pageName = viewTitles[activeView] || "TaskFlow"
    document.title = `${pageName} — TaskFlow`
  }, [activeView])

  // Set up real-time subscription for tasks.
  // Own tasks update live for assigners. Shared tasks are also refreshed when
  // assignment rows change so assignee/assigner views do not drift apart.
  useEffect(() => {
    if (!currentUser?.id) return

    const channel = supabase
      .channel('task_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'task',
          // No filter here so we receive updates for shared tasks too
        },
        (payload: any) => {
          console.log('Real-time update:', payload)
          
          switch (payload.eventType) {
            case 'INSERT':
              // Only auto-insert if we are the owner. Otherwise, wait for the assignee trigger.
              if (payload.new && payload.new.user_id === currentUser.id) {
                setTasks(prev => {
                  const exists = prev.some(task => task.id === payload.new.id)
                  if (exists) return prev
                  return [normalizeDeadline(payload.new as Task), ...prev]
                })
              }
              break
            case 'UPDATE':
              if (payload.new) {
                setTasks(prev => {
                  // Only update if we already have this task in our UI (either as owner or assignee)
                  const exists = prev.some(task => task.id === payload.new.id)
                  if (!exists) return prev
                  
                  return prev.map(task => {
                    if (task.id === payload.new.id) {
                      // Preserve the task_assignees data which isn't in the flat task payload
                      return normalizeDeadline({ ...task, ...payload.new } as Task)
                    }
                    return task
                  })
                })
              }
              break
            case 'DELETE':
              if (payload.old) {
                setTasks(prev => prev.filter(task => task.id !== payload.old.id))
              }
              break
          }
        }
      )
      .subscribe()

    const assigneeChannel = supabase
      .channel('task_assignee_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'task_assignees',
          filter: `user_id=eq.${currentUser.id}`
        },
        () => {
          void fetchTasks(currentUser.id)
          void fetchPendingInvitations(currentUser.id)
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
      supabase.removeChannel(assigneeChannel)
    }
  }, [currentUser?.id])

  // Fetch tasks where current user is the creator OR the named assignee (accepted only)
  const taskRequest = useRef(0)
  const fetchTasks = async (userId: string) => {
    const request = ++taskRequest.current
    try {
      setIsLoading(true)

      // 1. Fetch tasks I own
      const { data: ownedTasks, error: err1 } = await supabase
        .from('task')
        .select('*, task_assignees(*)')
        .eq('user_id', userId)

      // 2. Fetch tasks assigned to me (accepted)
      const { data: assignmentRefs } = await supabase
        .from('task_assignees')
        .select('task_id')
        .eq('user_id', userId)
        .eq('status', 'accepted')

      let assignedTasks: any[] = []
      if (assignmentRefs && assignmentRefs.length > 0) {
        const ids = assignmentRefs.map(r => r.task_id)
        const uniqueIds = ids.filter(id => !ownedTasks?.some(t => t.id === id))
        if (uniqueIds.length > 0) {
          const { data } = await supabase
            .from('task')
            .select('*, task_assignees(*)')
            .in('id', uniqueIds)
          assignedTasks = data || []
        }
      }

      if (err1) console.error('Error fetching tasks:', err1)

      const allTasks = [...(ownedTasks || []), ...assignedTasks]
      allTasks.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      
      if (request !== taskRequest.current) return
      setTasks(allTasks.map(t => normalizeDeadline(t)))
    } catch (error) {
      console.error('Error fetching tasks:', error)
      if (request === taskRequest.current) setTasks([])
    } finally {
      if (request === taskRequest.current) setIsLoading(false)
    }
  }

  // Fetch tasks assigned to me that are still pending acceptance
  const fetchPendingInvitations = async (userId: string) => {
    const { data: refs } = await supabase
      .from('task_assignees')
      .select('task_id')
      .eq('user_id', userId)
      .eq('status', 'pending')
      
    if (!refs || refs.length === 0) {
      setPendingInvitations([])
      return
    }

    const { data } = await supabase
      .from('task')
      .select('*, task_assignees(*)')
      .in('id', refs.map(r => r.task_id))
      
    setPendingInvitations((data || []).map(t => normalizeDeadline(t)))
  }

  const handleAcceptInvitation = async (taskId: string) => {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return
    const res = await fetch('/api/tasks/respond-invitation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ taskId, action: 'accept' }),
    })
    if (res.ok) {
      setPendingInvitations(prev => prev.filter(t => t.id !== taskId))
      if (currentUser) fetchTasks(currentUser.id)
      setActiveView('shared-tasks')
    }
  }

  const handleRejectInvitation = async (taskId: string) => {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return
    const res = await fetch('/api/tasks/respond-invitation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ taskId, action: 'reject' }),
    })
    if (res.ok) {
      setPendingInvitations(prev => prev.filter(t => t.id !== taskId))
    }
  }

  const handleUpdateUser = (updatedUser: User) => {
    setCurrentUser(updatedUser)
  }

  const addTask = (newTask: Task) => {
    setTasks(prevTasks => {
      const saved = normalizeDeadline(newTask)
      return prevTasks.some(task => task.id === saved.id)
        ? prevTasks.map(task => task.id === saved.id ? { ...task, ...saved } : task)
        : [saved, ...prevTasks]
    })
  }

  const updateTask = async (taskId: string, updates: Partial<Task>) => {
    if (!currentUser) return false
    try {
      const existingTask = tasks.find(task => task.id === taskId)
      const now = new Date().toISOString()
      const enrichedUpdates: Partial<Task> = {
        ...updates,
        updated_at: now,
      }

      if (updates.status === 'completed') {
        enrichedUpdates.completed_by_id = currentUser.id
        enrichedUpdates.completed_by_name = currentUser.name
        enrichedUpdates.completed_at = now
      }

      // Optimistic update - update UI immediately
      setTasks(prevTasks => 
        prevTasks.map(task => 
          task.id === taskId 
            ? { ...task, ...enrichedUpdates }
            : task
        )
      )

      // Then sync with database
      let query = supabase
        .from('task')
        .update(enrichedUpdates)
        .eq('id', taskId)

      // Owners can update their own tasks. Accepted assignees can update shared
      // task progress fields when Supabase RLS allows it.
      if (existingTask?.user_id === currentUser.id) {
        query = query.eq('user_id', currentUser.id)
      }

      const { error } = await query.select("id").single()

      if (error) {
        console.error("Error updating task:", error)
        // Revert optimistic update on error
        await fetchTasks(currentUser.id)
        return false
      }
      return true
    } catch (error) {
      console.error("Error updating task:", error)
      // Revert optimistic update on error
      if (currentUser) await fetchTasks(currentUser.id)
      return false
    }
  }

  const removeTask = async (taskId: string, action: "delete" | "leave") => {
    const task = tasks.find(t => t.id === taskId)
    if (!currentUser || !task) return false
    if (action === "leave") {
      if (task.user_id === currentUser.id) return false
      const { data: { session } } = await supabase.auth.getSession()
      if (!session || session.user.id !== currentUser.id) return false
      const response = await fetch("/api/tasks/respond-invitation", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
        body: JSON.stringify({ taskId, action }),
      })
      if (!response.ok || (await response.json()).success !== true) return false
    } else {
      if (task.user_id !== currentUser.id) return false
      const { error, count } = await supabase.from("task")
        .delete({ count: "exact" })
        .eq("id", taskId)
        .eq("user_id", currentUser.id)
      if (error || count !== 1) return false
    }

    // Ignore refreshes that started before the removal was confirmed.
    taskRequest.current++
    setIsLoading(false)
    setTasks(prev => prev.filter(t => t.id !== taskId))
    return true
  }

  const handleViewChange = (view: string) => {
    setActiveView(view)
    setIsMobileSidebarOpen(false)
  }

  const handleLogoutClick = async () => {
    if (signOutState === "pending") return

    setSignOutState("pending")
    try {
      // Workspace redirects on SIGNED_OUT. Keep the current view intact if it fails.
      await onLogout()
    } catch {
      setSignOutState("failed")
    }
  }

  // Filter tasks with valid due dates for calendar
  const getCalendarTasks = () => {
    return tasks.filter(task => task.due_date && task.due_date.trim() !== '')
  }

  // Format active view label nicely
  const viewLabel = (v: string) => {
    const map: Record<string, string> = {
      "add-task": "Add Task",
      "ai-assistant": "AI Assistant",
      "smart-suggestions": "Smart Suggestions",
    }
    return map[v] || v.replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase())
  }

  const inboxNotificationKeys = tasks
    .filter(t =>
      (
        t.user_id !== currentUser?.id &&
        t.task_assignees?.some(a => a.user_id === currentUser?.id && a.status === 'accepted') &&
        t.status !== 'completed'
      ) ||
      (
        t.user_id === currentUser?.id &&
        t.status === 'completed' &&
        t.completed_by_id &&
        t.completed_by_id !== currentUser?.id
      )
    )
    .map(t => t.status === 'completed' ? `${t.id}:completed` : `${t.id}:assigned`)
  const inboxNotificationKeySignature = inboxNotificationKeys.join('|')

  useEffect(() => {
    if (activeView === 'inbox' && inboxNotificationKeys.length > 0) {
      const newIds = Array.from(new Set([...readInboxTaskIds, ...inboxNotificationKeys]))
      if (newIds.length !== readInboxTaskIds.length) {
        setReadInboxTaskIds(newIds)
        localStorage.setItem('read_inbox_task_ids', JSON.stringify(newIds))
      }
    }
  }, [activeView, inboxNotificationKeySignature, readInboxTaskIds])

  const inboxCount = inboxNotificationKeys.filter(id => !readInboxTaskIds.includes(id)).length

  if (!currentUser) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <h2 className="text-xl font-semibold mb-2">Authentication Required</h2>
          <p className="text-muted-foreground">Please log in to access the app.</p>
        </div>
      </div>
    )
  }

  const renderContent = () => {
    switch (activeView) {
      case "dashboard":
        return <Dashboard onOpen={id => { const task = tasks.find(t => t.id === id); if (task) handleViewTaskFromInbox(task) }} onUpdate={updateTask} name={currentUser.name} avatar={currentUser.avatar} onAdd={() => handleViewChange("add-task")} tasks={tasks} isLoading={isLoading} />
      case "inbox":
        return <Inbox loadingTasks={isLoading && tasks.length === 0} tasks={tasks} user={currentUser} readKeys={readInboxTaskIds} onViewTask={handleViewTaskFromInbox} />
      case "add-task":
        return <AddTask tasks={tasks} onAddTask={addTask} onBack={() => setActiveView("tasks")} user={currentUser} />
      case "tasks":
        return <TaskList onAdd={() => handleViewChange("add-task")} onRefresh={() => fetchTasks(currentUser.id)} tasks={tasks} onUpdateTask={updateTask} onRemoveTask={removeTask} user={currentUser} isLoading={isLoading} onStartFocus={startFocus} openTaskId={openTaskId} onClearOpenTask={() => setOpenTaskId(null)} />
      case "shared-tasks":
        return <SharedTasks onRefresh={() => fetchTasks(currentUser.id)} tasks={tasks} onUpdateTask={updateTask} onRemoveTask={removeTask} user={currentUser} isLoading={isLoading} onStartFocus={startFocus} openTaskId={openTaskId} onClearOpenTask={() => setOpenTaskId(null)} />
      case "calendar":
        return <Calendar tasks={getCalendarTasks()} onUpdateTask={updateTask} />
      case "kanban":
        return <KanbanBoard onAdd={() => handleViewChange("add-task")} tasks={tasks} onUpdateTask={updateTask} onStartFocus={startFocus} user={currentUser} />
      case "activity":
        return <ActivityFeed user={currentUser} />
      case "invitations":
        return (
          <InvitationsPage
            invitations={pendingInvitations}
            onAccept={handleAcceptInvitation}
            onReject={handleRejectInvitation}
            onGoToDashboard={() => handleViewChange("dashboard")}
          />
        )
      case "settings":
        return <Settings user={currentUser} sidebarTheme={sidebarTheme} onSidebarThemeChange={changeSidebarTheme} />
      case "profile":
        return <ProfilePage user={currentUser} onUpdateUser={handleUpdateUser} />
      case "ai-assistant":
        return <AIAssistant tasks={tasks} user={currentUser} onTaskCreated={addTask} persistedSessionId={aiSessionId} onSessionChange={setAiSessionId} />
      case "smart-suggestions":
        return <AIWorkPlanner tasks={tasks} mode="suggestions" />
      default:
        return <Dashboard onOpen={id => { const task = tasks.find(t => t.id === id); if (task) handleViewTaskFromInbox(task) }} onUpdate={updateTask} name={currentUser.name} avatar={currentUser.avatar} onAdd={() => handleViewChange("add-task")} tasks={tasks} isLoading={isLoading} />
    }
  }

  const sidebarProps = {
    theme: sidebarTheme,
    activeView,
    onViewChange: handleViewChange,
    invitationsCount: pendingInvitations.length,
    inboxCount,
    tasks,
    onFocus: (id: string) => {
      const task = tasks.find(t => t.id === id)
      if (task) {
        setIsMobileSidebarOpen(false)
        startFocus(task)
      }
    },
  }

  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} disableTransitionOnChange>
    <div className="studio flex h-dvh overflow-hidden bg-white dark:bg-slate-950">
      {/* Desktop sidebar */}
      <div className="hidden lg:block shrink-0">
        <Sidebar {...sidebarProps} />
      </div>

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top header */}
        <header className="flex h-16 shrink-0 items-center justify-between border-b px-3 sm:px-7">
          <div className="flex items-center gap-3">
            {/* Mobile sidebar */}
            <Sheet open={isMobileSidebarOpen} onOpenChange={setIsMobileSidebarOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="lg:hidden h-9 w-9 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white shrink-0"
                >
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Toggle menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className={`studio w-60 border-0 p-0 [&>button]:top-6 ${sidebarTheme === "graphite" ? "bg-[#18181a] text-white" : "bg-[#f9f9f9] text-neutral-900"}`}>
                <SheetHeader className="sr-only">
                  <SheetTitle>Navigation Menu</SheetTitle>
                  <SheetDescription>Mobile sidebar menu</SheetDescription>
                </SheetHeader>
                <Sidebar {...sidebarProps} mobile />
              </SheetContent>
            </Sheet>


            <span className="sr-only">{viewLabel(activeView)}</span>
            <button onClick={() => setSearchOpen(true)} aria-label="Search tasks and commands" className="flex h-9 w-[38vw] max-w-lg items-center gap-2 rounded-md border bg-card px-3 text-sm text-muted-foreground hover:bg-muted">
              <Search size={16} className="shrink-0"/><span className="truncate">Search tasks and commands...</span>
            </button>
            {activeView === "calendar" && (
              <span className="hidden sm:inline text-xs text-slate-500 border border-slate-200 px-2 py-0.5 rounded-full dark:border-slate-800">
                {getCalendarTasks().length} scheduled
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-5">
            <button onClick={() => handleViewChange("inbox")} aria-label={"Inbox, " + inboxCount + " unread"} className="relative rounded-md p-2 hover:bg-muted">
              <Bell size={19}/>{inboxCount > 0 && <span className="absolute right-1 top-1 size-2 rounded-full bg-primary"/>}
            </button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button aria-label="Account menu" className="flex items-center gap-3 border-l pl-4 text-sm">
                  <Person name={currentUser.name} src={currentUser.avatar}/>
                  <span className="hidden max-w-40 truncate sm:block">{currentUser.name}</span>
                  <ChevronDown size={15}/>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-52" align="end" forceMount>
                <div className="px-3 py-2 border-b border-slate-100">
                  <p className="font-semibold text-sm text-slate-900">{currentUser.name}</p>
                  <p className="text-xs text-slate-500 truncate">{currentUser.email}</p>
                </div>
                <div className="py-1">
                  <DropdownMenuItem onClick={() => handleViewChange("settings")} className="gap-2">
                    <SettingsIcon className="h-4 w-4 text-slate-400" />
                    Settings
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleViewChange("profile")} className="gap-2">
                    <User className="h-4 w-4 text-slate-400" />
                    Profile
                  </DropdownMenuItem>
                </div>
                <div className="border-t border-slate-100 py-1">
                  <DropdownMenuItem onClick={handleLogoutClick} disabled={signOutState === "pending"} className="gap-2 text-red-500 focus:text-red-600">
                    <LogOut className="h-4 w-4" />
                    {signOutState === "pending" ? "Signing out…" : "Sign out"}
                  </DropdownMenuItem>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {signOutState === "pending" && <SignOutScreen />}
        {signOutState === "failed" && (
          <div role="alert" className="flex items-center justify-between gap-3 border-b bg-background px-5 py-3 text-sm">
            <span>We couldn't sign you out. Check your connection and try again.</span>
            <Button variant="outline" size="sm" onClick={handleLogoutClick}>Try again</Button>
          </div>
        )}
        <main className="min-h-0 flex-1 overflow-hidden">{renderContent()}</main>
      </div>
    </div>
    
    {focusedTask && (
      <FocusMode key={currentUser.id + ":" + focusedTask.id} userId={currentUser.id}
        task={focusedTask} mini={mini} onMinimize={setMini}
        onSave={(minutes, complete) => updateTask(focusedTask.id, {
          ...(minutes > 0 && { time_spent_minutes: (focusedTask.time_spent_minutes || 0) + minutes }),
          ...(complete && { status: "completed" }),
        })}
        onClose={() => setFocusId(null)}
      />
    )}

    <CommandPalette 
      open={searchOpen} 
      setOpen={setSearchOpen} 
      tasks={tasks}
      onSelectTask={(taskId) => {
        const isShared = tasks.find(t => t.id === taskId)?.user_id !== currentUser?.id
        setActiveView(isShared ? "shared-tasks" : "tasks")
        setOpenTaskId(taskId)
      }}
      onNavigate={handleViewChange}
    />
    </ThemeProvider>
  )
}
