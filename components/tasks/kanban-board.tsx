"use client"

import type React from "react"
import { Person, dayKey, localKey } from "../core/studio"
import { TaskPriority } from "./task-detail-modal"
import { Button } from "@/components/ui/button"
import { MoreHorizontal, Search, Circle, CircleDashed, CircleCheck, Calendar, Plus, Timer, ListChecks, Clock, Lock } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu"
import { TaskDetailModal } from "./task-detail-modal"
import { useState } from "react"

interface Task {
  id: string
  title: string
  description?: string
  status: string
  priority: string
  due_date: string
  task_assignees?: {user_name:string; status:string; user_id:string}[]
  assignee?: string
  category: string
  subtasks?: { id: string; title: string; completed: boolean }[]
  time_spent_minutes?: number
  blocked_by_id?: string
}

interface KanbanBoardProps {
  onAdd: () => void
  tasks: Task[]
  onUpdateTask: (taskId: string, updates: any) => void
  onStartFocus?: (task: any) => void
  user?: any
  readOnly?: boolean
}

const columns = [
  { id: "todo", title: "To do", icon: CircleDashed, color: "text-muted-foreground" },
  { id: "in-progress", title: "In progress", icon: Circle, color: "fill-amber-200 text-amber-500" },
  { id: "completed", title: "Done", icon: CircleCheck, color: "text-emerald-600" },
]

export function KanbanBoard({ tasks, onUpdateTask, onStartFocus, user, onAdd, readOnly = false }: KanbanBoardProps) {
  const [viewingTask, setViewingTask] = useState<Task | null>(null)
  const [query, setQuery] = useState("")
  const [priority, setPriority] = useState("all")
  const [target, setTarget] = useState("")
  const today = localKey(new Date())
  const filtered = tasks.filter(task =>
    (priority === "all" || task.priority === priority) &&
    [task.title, task.category, task.description, task.assignee, ...(task.task_assignees?.map(a => a.user_name) ?? [])]
      .some(value => value?.toLowerCase().includes(query.trim().toLowerCase()))
  )
  const move = (taskId: string, status: string) => onUpdateTask(taskId, { status })
  const onDrop = (e: React.DragEvent, status: string) => {
    e.preventDefault()
    setTarget("")
    if (readOnly) return
    const id = e.dataTransfer.getData("text/plain")
    if (tasks.some(t => t.id === id && t.status !== status)) move(id, status)
  }

  return (
    <div className="studio-page">
      <div className="studio-wrap">
        <header className="flex items-center justify-between gap-3">
          <div>
            {readOnly ? <p className="preview-title">Board</p> : <h1>Board</h1>}
            <p className="mt-1 text-sm text-muted-foreground">{filtered.length === tasks.length ? tasks.length : filtered.length + " of " + tasks.length} {tasks.length === 1 ? "task" : "tasks"}</p>
          </div>
          <Button onClick={onAdd} disabled={readOnly} className="gap-2 bg-foreground text-background hover:bg-foreground/85"><Plus size={16}/>Add task</Button>
        </header>
        <div className="my-6 flex flex-wrap items-center gap-3 border-y py-3">
          <label className="flex min-w-0 flex-1 items-center gap-2 text-muted-foreground">
            <Search size={16}/>
            <input type="search" aria-label="Search board" placeholder="Search board" value={query} onChange={e => setQuery(e.target.value)}
              className="h-9 w-full min-w-0 bg-transparent text-sm text-foreground focus-visible:outline-offset-2"/>
          </label>
          <select aria-label="Filter priority" value={priority} onChange={e => setPriority(e.target.value)} className="rounded-md border bg-card p-2 text-sm">
            <option value="all">All priorities</option>
            {["High","Medium","Low"].map(p => <option value={p.toLowerCase()} key={p}>{p}</option>)}
          </select>
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          {columns.map(col => {
            const items = filtered.filter(t => t.status === col.id)
            return (
              <section key={col.id} aria-label={col.title}
                onDragOver={e => { if (!readOnly) { e.preventDefault(); setTarget(col.id) } }}
                onDragLeave={e => { if (!readOnly && (!(e.relatedTarget instanceof Node) || !e.currentTarget.contains(e.relatedTarget))) setTarget("") }}
                onDrop={e => onDrop(e,col.id)}
                className={target === col.id ? "studio-lane receiving" : "studio-lane"}>
                <header className="flex items-center gap-2 px-2 pb-4 pt-2">
                  <col.icon size={17} className={col.color}/>
                  <h2 className="text-base">{col.title}</h2>
                  <span className="rounded-md bg-foreground/5 px-2 py-0.5 text-xs tabular-nums">{items.length}</span>
                  {col.id === "todo" && <button aria-label="Add to do" disabled={readOnly} className="ml-auto rounded p-1 hover:bg-foreground/10 disabled:cursor-default" onClick={onAdd}><Plus size={16}/></button>}
                </header>
                {items.map(task => {
                  const key = dayKey(task.due_date)
                  const owner = task.task_assignees?.find(a => a.status === "accepted")
                  const name = owner?.user_name || (task.assignee === "Me" ? user?.name : task.assignee)
                  const steps = task.subtasks || []
                  const done = steps.filter(s => s.completed).length
                  return (
                    <article key={task.id} draggable={!readOnly} onDragEnd={() => setTarget("")}
                      onDragStart={e => { if (!readOnly) e.dataTransfer.setData("text/plain",task.id) }}
                      className="studio-ticket">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <TaskPriority value={task.priority}/>
                        <span className="truncate">{task.category}</span>
                        {!readOnly && <DropdownMenu>
                          <DropdownMenuTrigger asChild onClick={e => e.stopPropagation()}>
                            <Button aria-label="Task actions" variant="ghost" size="icon" className="relative z-10 ml-auto h-6 w-6 shrink-0 text-muted-foreground hover:text-slate-600">
                              <MoreHorizontal className="h-3.5 w-3.5" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {onStartFocus && task.status !== 'completed' && (
                              <>
                                <DropdownMenuItem onClick={() => onStartFocus(task)} className="text-blue-600 focus:text-blue-700 gap-2">
                                  <Timer className="h-3.5 w-3.5" /> Start Focus Mode
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                              </>
                            )}
                            <DropdownMenuItem onClick={() => move(task.id, "todo")}>Move → To Do</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => move(task.id, "in-progress")}>Move → In Progress</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => move(task.id, "completed")}>Move → Done</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>}
                      </div>


                      <h3 className="mt-3 text-[15px] lg:text-[14px] font-semibold leading-snug tracking-tight">
                        {readOnly ? <span className="[overflow-wrap:anywhere]">{task.title}</span> : <button className="text-left [overflow-wrap:anywhere] after:absolute after:inset-0" onClick={() => setViewingTask(task)}>
                          {task.blocked_by_id && tasks.some(t => t.id === task.blocked_by_id && t.status !== "completed") && <Lock className="mr-1 inline size-4" aria-label="Blocked"/>}
                          {task.title}
                        </button>}
                      </h3>
                      {task.description && <p className="mt-1 line-clamp-2 break-words text-[13px] leading-5 text-muted-foreground">{task.description}</p>}
                      {!!steps.length && <div className="mt-4 flex items-center gap-2 text-xs">
                        <ListChecks size={14}/>{done}/{steps.length}
                        <progress className="h-1 min-w-0 flex-1 accent-emerald-600" aria-label="Subtasks" value={done} max={steps.length}/>
                      </div>}
                      <footer className="mt-4 flex items-center gap-2 border-t pt-3 text-xs text-muted-foreground">
                        {name && <><Person name={name} src={owner ? (owner.user_id === user?.id ? user?.avatar : undefined) : task.assignee === "Me" ? user?.avatar : undefined}/><span className="truncate">{name}</span></>}
                        {!!task.time_spent_minutes && <span className="shrink-0"><Clock className="inline size-3"/> {task.time_spent_minutes}m</span>}
                        {key && <time dateTime={key} data-late={key < today && task.status !== "completed"} className="ml-auto flex shrink-0 items-center gap-1 data-[late=true]:text-red-600">
                          <Calendar size={13}/>{key === today ? "Today" : new Date(key+"T12:00").toLocaleDateString("en-US",{month:"short",day:"numeric"})}
                        </time>}
                      </footer>
                    </article>
                  )
                })}
                {!items.length && <p className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">{query || priority !== "all" ? "No matching tasks" : "Drop tasks here"}</p>}
              </section>
            )
          })}
        </div>
      </div>
      <TaskDetailModal
        isOpen={!!viewingTask}
        task={viewingTask}
        onClose={() => setViewingTask(null)}
        onComplete={(id) => {
          move(id, "completed")
          setViewingTask(null)
        }}
        onUpdateTask={onUpdateTask}
        currentUser={user}
      />
    </div>
  )
}
