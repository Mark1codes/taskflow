"use client"
import { StudioEmpty } from "../core/studio-art"
import { Person, dayKey, dayLabel, localKey } from "../core/studio"
import { Skeleton } from "@/components/ui/skeleton"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Search, ChevronDown, CircleDashed, CircleDot, MoreHorizontal, LogOut, Trash2, CheckCircle2, RefreshCw, Plus, ArrowUpDown, Timer, ListChecks, Clock, Lock, Paperclip } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { CompleteTaskDialog } from "./complete-task-dialog"
import { TaskDetailModal, TaskPriority } from "./task-detail-modal"
import { EditTaskModal } from "./edit-task-modal"
import supabase from '@/utils/supabase' // used by fetchTasks for manual refresh

interface Task {
  id: string
  title: string
  description?: string
  status: string
  priority: string
  due_date: string
  assignee?: string
  category: string
  user_id: string
  created_at: string
  updated_at: string
  completion_note?: string
  completion_reply?: string
  completed_by_id?: string
  completed_by_name?: string
  completed_at?: string
  subtasks?: { id: string; title: string; completed: boolean }[]
  time_spent_minutes?: number
  blocked_by_id?: string
  task_assignees?: { id: string; user_id: string; user_name: string; status: string }[]
}

interface TaskListProps {
  onAdd?: () => void
  heading?: string
  shared?: boolean
  onRefresh?: () => Promise<void>
  tasks: Task[]
  onUpdateTask: (taskId: string, updates: any) => Promise<boolean>
  onRemoveTask: (taskId: string, action: "delete" | "leave") => Promise<boolean>
  user: any
  isLoading?: boolean
  onStartFocus?: (task: any) => void
  openTaskId?: string | null
  onClearOpenTask?: () => void
}

const statusConfig: Record<string, {label:string; icon:typeof CircleDot; color:string}> = {
  todo: {label:"To do", icon:CircleDashed, color:"text-muted-foreground"},
  "in-progress": {label:"In progress", icon:CircleDot, color:"text-amber-600"},
  completed: {label:"Completed", icon:CheckCircle2, color:"text-emerald-700 dark:text-emerald-400"},
}

const statusOrder = ["todo", "in-progress", "completed"]

export function TaskList({ onAdd, shared, onRefresh, heading = "My Tasks", tasks: initialTasks, onUpdateTask, onRemoveTask, user, isLoading = false, onStartFocus, openTaskId, onClearOpenTask }: TaskListProps) {
  const [tasks, setTasks] = useState<Task[]>(initialTasks)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [priorityFilter, setPriorityFilter] = useState("all")
  const [sort, setSort] = useState("default")
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set())
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState("")
  const [taskToComplete, setTaskToComplete] = useState<Task | null>(null)
  const [viewingTask, setViewingTask] = useState<Task | null>(null)
  const [editingTask, setEditingTask] = useState<Task | null>(null)

  useEffect(() => {
    if (openTaskId && tasks.length > 0) {
      const task = tasks.find(t => t.id === openTaskId)
      if (task) {
        setViewingTask(task)
        if (onClearOpenTask) onClearOpenTask()
      }
    }
  }, [openTaskId, tasks, onClearOpenTask])
  const [attachmentError, setAttachmentError] = useState(false)
  const [attachmentsMap, setAttachmentsMap] = useState<Record<string, any[]>>({})
  const [userMap, setUserMap] = useState<Record<string, {name: string; avatarUrl?: string}>>({})
  const [isLoadingUsers, setIsLoadingUsers] = useState(true)

  useEffect(() => {
    const fetchUsers = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) return
      try {
        const res = await fetch('/api/users', {
          headers: { Authorization: `Bearer ${session.access_token}` }
        })
        if (res.ok) {
          const json = await res.json()
          const map: Record<string, {name: string; avatarUrl?: string}> = {}
          json.users?.forEach((u: any) => map[u.id] = { name: u.full_name, avatarUrl: u.avatar_url })
          setUserMap(map)
        }
      } catch (err) {
        console.error("Failed to fetch users for task list:", err)
      } finally {
        setIsLoadingUsers(false)
      }
    }
    fetchUsers()
  }, [])

  useEffect(() => { setTasks(initialTasks) }, [initialTasks])

  useEffect(() => {
    if (!viewingTask) return
    const latest = initialTasks.find(t => t.id === viewingTask.id)
    if (latest) setViewingTask(latest)
  }, [initialTasks, viewingTask?.id])

  // Fetch attachments for all visible tasks whenever the task list changes
  useEffect(() => {
    let cancelled = false
    setAttachmentError(false)
    const ids = initialTasks.map(t => t.id)
    if (ids.length === 0) return
    supabase.from('task_attachments').select('id,task_id,file_name,file_type,url').in('task_id', ids)
      .then(({ data, error }) => {
        if (cancelled) return
        if (error || !data) return setAttachmentError(true)
        const map: Record<string, any[]> = {}
        data.forEach(att => { if (!map[att.task_id]) map[att.task_id] = []; map[att.task_id].push(att) })
        setAttachmentsMap(map)
      })
    return () => { cancelled = true }
  }, [initialTasks])

  // Real-time updates are handled by the parent task-manager-app.tsx.
  // Tasks flow down as props to avoid duplicate Supabase channel subscriptions.

  const fetchTasks = async () => {
    if (!user?.id) return
    setRefreshing(true)
    setError("")
    try {
      if (onRefresh) return await onRefresh()
      const name = user?.name || ''
      let query = supabase
        .from('task')
        .select('*')
        .order('created_at', { ascending: false })

      if (name) {
        query = query.or(`user_id.eq.${user.id},assignee.eq.${name}`)
      } else {
        query = query.eq('user_id', user.id)
      }

      const { data, error: e } = await query
      if (e) setError("Failed to fetch tasks: " + e.message)
      else setTasks(data || [])
    } catch { setError("An unexpected error occurred") }
    finally { setRefreshing(false) }
  }

  const filtered = tasks.filter(t => {
    const q = searchTerm.toLowerCase()
    const matchSearch = t.title.toLowerCase().includes(q)
      || (t.description && t.description.toLowerCase().includes(q))
      || (t.category && t.category.toLowerCase().includes(q))
      || (t.assignee && t.assignee.toLowerCase().includes(q))
      || t.task_assignees?.some(a => a.user_name?.toLowerCase().includes(q))
    return matchSearch
      && (statusFilter === "all" || t.status === statusFilter)
      && (priorityFilter === "all" || t.priority === priorityFilter)
  })

  const toggleStatus = (taskId: string, current: string) => {
    const next = statusOrder[(statusOrder.indexOf(current) + 1) % statusOrder.length]
    
    if (next === "completed") {
      const task = tasks.find(t => t.id === taskId)
      if (task) {
        setTaskToComplete(task)
        return
      }
    }
    
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: next } : t))
    onUpdateTask(taskId, { status: next })
  }

  const handleConfirmComplete = async (note: string) => {
    if (!taskToComplete) return
    const updates: any = { status: 'completed' }
    if (note) updates.completion_note = note
    
    setTasks(prev => prev.map(t => t.id === taskToComplete.id ? { ...t, status: 'completed', completion_note: note } : t))
    onUpdateTask(taskToComplete.id, updates)
  }

  const [removal, setRemoval] = useState<{ task: Task; action: "leave" | "delete" } | null>(null)
  const [removing, setRemoving] = useState(false)
  const [removalError, setRemovalError] = useState(false)
  const leaving = removal?.action === "leave"

  const confirmRemoval = async () => {
    if (!removal || removing) return
    setRemoving(true)
    setRemovalError(false)
    try {
      if (await onRemoveTask(removal.task.id, removal.action)) setRemoval(null)
      else setRemovalError(true)
    } catch {
      setRemovalError(true)
    } finally {
      setRemoving(false)
    }
  }

  const toggleSubtask = (taskId: string, subtaskId: string) => {
    const task = tasks.find(t => t.id === taskId)
    if (!task || !task.subtasks) return
    const newSubtasks = task.subtasks.map(s => s.id === subtaskId ? { ...s, completed: !s.completed } : s)
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, subtasks: newSubtasks } : t))
    onUpdateTask(taskId, { subtasks: newSubtasks })
  }

  const today = localKey(new Date())
  const priorityRank: Record<string, number> = {high:0, medium:1, low:2}
  if (sort === "due") filtered.sort((a,b)=>(dayKey(a.due_date)||"9999").localeCompare(dayKey(b.due_date)||"9999"))
  if (sort === "priority") filtered.sort((a,b)=>(priorityRank[a.priority] ?? 3)-(priorityRank[b.priority] ?? 3))
  if (sort === "title") filtered.sort((a,b)=>a.title.localeCompare(b.title))
  const counts = tasks.reduce<Record<string,number>>((acc,t)=>{
    acc[t.status] = (acc[t.status] || 0) + 1
    return acc
  }, {})
  const reset = () => {
    setSearchTerm("")
    setPriorityFilter("all")
    setStatusFilter("all")
  }
  const toggleExtras = (id:string) => setExpanded(prev=>{
    const next = new Set(prev)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  })

  return (
    <div className="studio-page">
      <div className="studio-wrap studio-tasks">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1>{heading}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {shared ? tasks.length+" assigned to you by teammates" :
                <>{tasks.length-(counts.completed || 0)} open &middot; {tasks.filter(t=>t.status!=="completed" && dayKey(t.due_date)===today).length} due today</>}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" title="Refresh" aria-label="Refresh tasks" onClick={fetchTasks} disabled={refreshing || isLoading}>
              <RefreshCw className={refreshing || isLoading ? "animate-spin" : ""} size={16}/>
            </Button>
            {onAdd && <Button className="gap-2" onClick={onAdd}><Plus size={16}/>Add task</Button>}
          </div>
        </header>
        {attachmentError && <Alert variant="destructive"><AlertDescription>Attachments could not be loaded. Refresh to retry.</AlertDescription></Alert>}
        {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
        {shared && <div className="mt-6 flex h-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
          {statusOrder.map((key,i)=><div key={key} className={["bg-stone-300","bg-amber-400","bg-emerald-700"][i]} style={{width:100*(counts[key] || 0)/Math.max(1,tasks.length)+"%"}}/>)}
        </div>}
        <div className="task-tabs" role="group" aria-label="Filter by status">
          {["all",...statusOrder].map(key=>
            <button key={key} aria-pressed={key===statusFilter} onClick={()=>setStatusFilter(key)}>
              {key==="all" ? "All tasks" : statusConfig[key].label}
              <span>{key==="all" ? tasks.length : counts[key] || 0}</span>
            </button>)}
        </div>
        <div className="task-tools">
          <label className="flex min-w-0 flex-1 items-center gap-2 text-muted-foreground">
            <Search size={16} className="shrink-0"/>
            <input type="search" aria-label="Search tasks" placeholder="Search tasks, people or categories" value={searchTerm}
              onChange={e=>setSearchTerm(e.target.value)} className="h-9 w-full min-w-0 bg-transparent text-sm text-foreground"/>
          </label>
          <select aria-label="Filter priority" value={priorityFilter} onChange={e=>setPriorityFilter(e.target.value)}>
            <option value="all">All priorities</option>
            <option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
          </select>
          <label className="relative">
            <ArrowUpDown size={13} className="pointer-events-none absolute left-3 top-3"/>
            <select aria-label="Sort tasks" value={sort} onChange={e=>setSort(e.target.value)} style={{paddingLeft:32}}>
              <option value="default">Default order</option><option value="due">Due date</option>
              <option value="priority">Priority</option><option value="title">Title A to Z</option>
            </select>
          </label>
          {(searchTerm || priorityFilter!=="all" || statusFilter!=="all") &&
            <button className="text-xs font-medium underline underline-offset-4" onClick={reset}>Clear</button>}
        </div>
        <div className="task-grid task-head" aria-hidden="true">
          <span>Task</span><span>Status</span><span>Assignee</span><span>Due date</span><span>Priority</span>
        </div>
        {isLoading && !tasks.length ? <div role="status" className="divide-y">
          <span className="sr-only">Loading tasks</span>
          {[1,2,3,4,5].map(i=><div key={i} className="flex items-center gap-5 py-6">
            <Skeleton className="h-4 w-2/5 motion-reduce:animate-none"/><Skeleton className="ml-auto h-4 w-1/6 motion-reduce:animate-none"/><Skeleton className="h-5 w-16 motion-reduce:animate-none"/>
          </div>)}
        </div> : !filtered.length ? <StudioEmpty scene="plan" title={tasks.length ? "No matching tasks" : "No tasks yet"}>
          {tasks.length ? <Button variant="outline" onClick={reset}>Clear filters</Button> : "Add a task to start planning your work."}
        </StudioEmpty> : filtered.map(task=>{
          const status = statusConfig[task.status] || statusConfig.todo
          const key = dayKey(task.due_date)
          const overdue = key && key<today && task.status!=="completed"
          const steps = task.subtasks || []
          const files = attachmentsMap[task.id] || []
          const open = expanded.has(task.id)
          const complete = task.status==="completed"
          const assigned = task.task_assignees || []
          const fallback = task.assignee==="Me" ? user?.name || "Me" : task.assignee
          const owner = assigned[0]?.user_name || fallback
          const done = steps.filter(st=>st.completed).length
          return <article key={task.id} className="border-b">
            <div className="task-grid task-row" onClick={()=>setViewingTask(task)}>
              <div className="min-w-0">
                <button onClick={e=>{e.stopPropagation();setViewingTask(task)}} className="block max-w-full truncate text-left text-[15px] lg:text-[14px] font-semibold tracking-tight hover:underline" title={task.title}>
                  {task.blocked_by_id && tasks.some(t=>t.id===task.blocked_by_id && t.status!=="completed") && <Lock aria-label="Blocked" size={14} className="mr-1 inline text-red-600"/>}
                  <span className={complete?"text-muted-foreground line-through":""}>{task.title}</span>
                </button>
                {(task.description || (complete && task.completion_note)) && <p className="mt-1 truncate text-[13px] text-muted-foreground">
                  {complete && task.completion_note ? "Completion note: "+task.completion_note : task.description}
                </p>}
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground empty:hidden">
                  {task.category && <span className="max-w-full truncate">{task.category}</span>}
                  {!!task.time_spent_minutes && <span className="inline-flex items-center gap-1"><Clock size={13}/>{task.time_spent_minutes}m</span>}
                  {!!(steps.length || files.length) && <button aria-expanded={open} aria-label={"Subtasks and files for "+task.title}
                    onClick={e=>{e.stopPropagation();toggleExtras(task.id)}} className="flex items-center gap-1 rounded px-1 hover:bg-muted hover:text-foreground">
                    {!!steps.length && <><ListChecks size={14}/>{done}/{steps.length}</>}
                    {!!files.length && <><Paperclip size={13}/>{files.length}</>}
                    <ChevronDown size={13} className={open?"rotate-180":""}/>
                  </button>}
                </div>
              </div>
              <button aria-label={"Change status of "+task.title} title={"Current status: "+status.label}
                onClick={e=>{e.stopPropagation();toggleStatus(task.id,task.status)}} className="inline-flex w-fit items-center gap-1.5 whitespace-nowrap text-xs font-medium hover:underline">
                <status.icon size={16} className={status.color}/>{status.label}
              </button>
              <div className="flex min-w-0 items-center gap-1.5 text-xs" title={assigned.map(a=>a.user_name+" ("+a.status+")").join(", ") || owner}>
                {owner ? <>
                  {isLoadingUsers ? <Skeleton className="size-6 rounded-full"/> : <Person small name={owner} src={assigned.length ? (assigned[0].user_id===user?.id ? user?.avatar : userMap[assigned[0].user_id]?.avatarUrl) : owner===user?.name ? user.avatar : undefined}/>}
                  <span className={"truncate "+(assigned[0]?.status==="rejected"?"line-through":"")}>{owner}</span>
                  {assigned.length>1 && <span>+{assigned.length-1}</span>}
                  {assigned[0]?.status==="pending" && <Clock size={12} className="shrink-0 text-amber-600" aria-label="Pending"/>}
                </> : <span className="text-muted-foreground">Unassigned</span>}
              </div>
              <span className={overdue?"text-xs font-medium text-red-600":"text-xs text-muted-foreground"} title={key}>
                {key ? dayLabel(key) : "No date"}{overdue && <span className="block text-[11px]">Overdue</span>}
              </span>
              <div><TaskPriority value={task.priority}/></div>
              <div className="task-more">
                <DropdownMenu modal={false}>
                  <DropdownMenuTrigger asChild onClick={e => e.stopPropagation()}>
                    <Button aria-label="Task actions" variant="ghost" size="icon" className="h-7 w-7 shrink-0 text-muted-foreground">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {onStartFocus && task.status !== 'completed' && (
                      <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onStartFocus(task); }} className="gap-2">
                        <Timer className="h-3.5 w-3.5" /> Start Focus Mode
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem onClick={(e) => { e.stopPropagation(); setEditingTask(task); }} className="gap-2">
                      <ListChecks className="h-3.5 w-3.5" /> Edit task
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={(e) => { e.stopPropagation(); toggleStatus(task.id, task.status); }} className="gap-2">
                      <ArrowUpDown className="h-3.5 w-3.5" /> Cycle status
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => {
                      setRemovalError(false)
                      setRemoval({ task, action: task.user_id === user?.id ? "delete" : "leave" })
                    }} className="gap-2 text-red-500 focus:text-red-600">
                      {task.user_id === user?.id
                        ? <><Trash2 size={14} /> Delete task</>
                        : <><LogOut size={14} /> Leave task</>}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
            {open && <div className="space-y-3 rounded-lg bg-muted/40 px-4 py-3 text-sm">
              {!!steps.length && <div className="space-y-2">
                <div className="flex items-center gap-3 text-xs font-medium">Subtasks
                  <div className="h-1 w-24 overflow-hidden rounded bg-foreground/10"><div className="h-full bg-emerald-700" style={{width:100*done/steps.length+"%"}}/></div>
                  {done}/{steps.length}
                </div>
                {steps.map(st=><label key={st.id} className="flex cursor-pointer items-center gap-2 [overflow-wrap:anywhere]">
                  <input type="checkbox" className="accent-emerald-700" checked={st.completed} onChange={()=>toggleSubtask(task.id,st.id)}/>
                  <span className={st.completed?"text-muted-foreground line-through":""}>{st.title}</span>
                </label>)}
              </div>}
              {!!files.length && <div className="flex flex-wrap gap-2">
                {files.map(att=><a key={att.id} href={att.url} target="_blank" rel="noopener noreferrer" className="flex max-w-full items-center gap-2 rounded-md border bg-card p-2 text-xs hover:underline">
                  {att.file_type?.startsWith("image/") ? <img alt="" className="size-9 rounded object-cover" src={att.url}/> : <Paperclip size={14}/>}
                  <span className="truncate">{att.file_name}</span>
                </a>)}
              </div>}
            </div>}
          </article>
        })}
      </div>

      <AlertDialog open={!!removal} onOpenChange={open => { if (!open && !removing) setRemoval(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{leaving ? "Leave this task?" : "Delete this task?"}</AlertDialogTitle>
            <AlertDialogDescription className="break-words">
              {leaving
                ? `You’ll no longer see “${removal?.task.title}” in your workspace. The owner and other collaborators will keep access.`
                : `“${removal?.task.title}” will be permanently deleted for everyone. This can’t be undone.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {removalError && <p role="alert" className="text-sm text-destructive">
            {leaving ? "We couldn’t confirm you left this task." : "We couldn’t confirm the deletion."} Refresh your tasks and try again.
          </p>}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={removing}>Cancel</AlertDialogCancel>
            <Button variant="destructive" disabled={removing} onClick={confirmRemoval}>
              {removing ? (leaving ? "Leaving…" : "Deleting…") : (leaving ? "Leave task" : "Delete task")}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <CompleteTaskDialog
        isOpen={!!taskToComplete}
        onClose={() => setTaskToComplete(null)}
        onConfirm={handleConfirmComplete}
        taskTitle={taskToComplete?.title || ""}
      />

      <EditTaskModal
        isOpen={!!editingTask}
        onClose={() => setEditingTask(null)}
        task={editingTask}
        currentUser={user}
        onRefresh={onRefresh}
        onSave={async (taskId, updates) => {
          const saved = await onUpdateTask(taskId, updates)
          if (saved === false) throw new Error("Could not save task details. Check your connection and permissions.")
        }}
      />

      <TaskDetailModal
        isOpen={!!viewingTask}
        task={viewingTask}
        onClose={() => setViewingTask(null)}
        onComplete={(id) => {
          const t = tasks.find(x => x.id === id)
          if (t) {
            setViewingTask(null)
            setTaskToComplete(t)
          }
        }}
        onUpdateTask={onUpdateTask}
        currentUser={user}
      />
    </div>
  )
}
