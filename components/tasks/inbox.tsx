"use client"

import { useState, useEffect } from "react"
import { ArrowLeft, CheckSquare, Square, Inbox as Tray, Calendar, Flag, Layers } from "lucide-react"
import { Person, dayLabel, dayKey, localKey } from "@/components/core/studio"
import { TaskComments } from "./task-comments"
import { Button } from "@/components/ui/button"
import supabase from "@/utils/supabase"

interface InboxProps {
  loadingTasks?: boolean
  tasks: any[]
  user: any
  readKeys: string[]
  onViewTask: (task: any) => void
}

function InboxPreview({ rows }: { rows: number }) {
  return (
    <div role="status">
      <span className="sr-only">Loading notifications</span>
      <div aria-hidden="true" className="inbox-preview grid md:grid-cols-[43%_minmax(0,1fr)]">
        <div className="py-3 md:border-r md:pr-3">
          {Array.from({ length: Math.min(rows, 6) }, (_, index) => (
            <div key={index} className={index === 0
              ? "flex items-center gap-3 rounded-lg bg-foreground/[.04] px-3 py-4"
              : "flex items-center gap-3 border-b px-3 py-4"}>
              <span className="size-8 shrink-0 rounded-full bg-foreground/10"/>
              <div className="flex-1 space-y-3 py-1">
                <div className="flex items-center justify-between">
                  <span className="h-3 w-[52%] rounded bg-foreground/10"/>
                  <span className="h-2 w-12 rounded bg-foreground/[.07]"/>
                </div>
                <span className="block h-3 rounded bg-foreground/[.07]" style={{width: ["68%", "44%", "58%"][index % 3]}}/>
              </div>
            </div>
          ))}
        </div>
        <div className="hidden py-6 pl-7 md:block">
          <div className="flex items-center gap-3">
            <span className="size-8 rounded-full bg-foreground/10"/>
            <div className="space-y-2">
              <div className="h-3 w-28 rounded bg-foreground/10"/>
              <div className="h-2 w-20 rounded bg-foreground/[.07]"/>
            </div>
          </div>
          <div className="mb-3 mt-7 h-6 w-2/3 rounded bg-foreground/10"/>
          <div className="h-3 w-1/2 rounded bg-foreground/[.07]"/>
          <div className="my-6 flex gap-3 rounded-lg border p-4">
            <span className="size-4 rounded border-2"/>
            <div className="flex-1 space-y-4">
              <div className="h-4 w-3/5 rounded bg-foreground/10"/>
              <div className="flex gap-4">
                <span className="h-3 w-20 rounded bg-foreground/[.07]"/>
                <span className="h-3 w-14 rounded bg-foreground/[.07]"/>
              </div>
            </div>
          </div>
          <div className="h-3 w-5/6 rounded bg-foreground/[.07]"/>
          <div className="mt-3 h-3 w-2/3 rounded bg-foreground/[.07]"/>
        </div>
      </div>
    </div>
  )
}

export function Inbox({ tasks, user, readKeys, onViewTask, loadingTasks = false }: InboxProps) {
  const [readOnEntry] = useState(() => new Set(readKeys))
  const [userMap, setUserMap] = useState<Record<string, {name: string; avatarUrl?: string}>>({})
  const [isLoadingUsers, setIsLoadingUsers] = useState(true)

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        if (!session) return
        const res = await fetch('/api/users', {
          headers: { Authorization: `Bearer ${session.access_token}` }
        })
        if (res.ok) {
          const json = await res.json()
          const map: Record<string, {name: string; avatarUrl?: string}> = {}
          json.users?.forEach((u: any) => map[u.id] = { name: u.full_name, avatarUrl: u.avatar_url })
          setUserMap(map)
        }
      } catch (err) {} finally {
        setIsLoadingUsers(false)
      }
    }
    fetchUsers()
  }, [])

  const notifications = tasks
    .map((task) => {
      const isAcceptedAssignee = task.task_assignees?.some((a: any) => a.user_id === user?.id && a.status === 'accepted')

      if (task.user_id !== user?.id && isAcceptedAssignee && task.status !== 'completed') {
        return {
          key: `${task.id}:assigned`,
          type: 'assigned' as const,
          task,
          actorId: task.user_id,
          fallbackActorName: 'Someone',
          timestamp: task.updated_at || task.created_at
        }
      }

      if (task.user_id === user?.id && task.status === 'completed' && task.completed_by_id && task.completed_by_id !== user?.id) {
        return {
          key: `${task.id}:completed`,
          type: 'completed' as const,
          task,
          actorId: task.completed_by_id,
          fallbackActorName: task.completed_by_name || 'Assignee',
          timestamp: task.completed_at || task.updated_at
        }
      }

      return null
    })
    .filter(Boolean) as Array<{
      key: string
      type: 'assigned' | 'completed'
      task: any
      actorId?: string
      fallbackActorName: string
      timestamp?: string
    }>
    
  // Sort notifications by timestamp (newest first)
  notifications.sort((a, b) => {
    if (!a.timestamp || !b.timestamp) return 0;
    return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
  });

  const [filter, setFilter] = useState("All")
  const today = localKey(new Date())
  const due = notifications.filter(n => n.type === "assigned" && dayKey(n.task.due_date) === today)
  const visible = filter === "All" ? notifications : filter === "Due" ? due :
    notifications.filter(n => n.type === (filter === "Assignments" ? "assigned" : "completed"))

  const [selected,setSelected] = useState("")
  const [reply,setReply] = useState(false)
  const current = visible.find(n=>n.key===selected) || visible[0]
  const actor = (n:typeof notifications[number]) => userMap[n.actorId || ""] || {name:n.fallbackActorName, avatarUrl:undefined}
  const subject = (n:typeof notifications[number]) => n.type==="assigned" ? "Assigned a task to you" : "Completed a task"
  const time = (ts?:string) => ts ? new Date(ts).toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"}) : ""
  const task = current?.task
  return (
    <div className="studio-page">
      <div className="studio-wrap">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5">
          <div><h1>Inbox</h1><p className="mt-1 text-muted-foreground">Task notifications{!loadingTasks && <> &middot; {visible.filter(n=>!readOnEntry.has(n.key)).length} new</>}</p></div>
          <select aria-label="Filter notifications" className="rounded-md border bg-card px-3 py-2 text-sm" value={filter} onChange={e=>{setFilter(e.target.value);setSelected("");setReply(false)}}>
            <option value="All">All notifications</option><option>Assignments</option><option>Completions</option><option value="Due">Due today ({due.length})</option>
          </select>
        </div>
        {loadingTasks || (isLoadingUsers && visible.length > 0) ? <InboxPreview rows={loadingTasks ? 5 : visible.length}/> :
          !current ? <div className="studio-empty"><Tray size={32}/><h2 className="text-xl">{notifications.length ? "No matching notifications" : "Your inbox is clear"}</h2>
            <p>{notifications.length ? "Choose another filter to see more updates." : "Assignments and completed tasks will appear here."}</p>
          </div> :
          <div className="grid md:grid-cols-[43%_minmax(0,1fr)]">
            <div className={"py-3 md:border-r md:pr-3 "+(selected?"hidden md:block":"")}>
              {visible.map(n=>{
                const person=actor(n)
                return <button key={n.key} aria-pressed={n.key===current.key} onClick={()=>{setSelected(n.key);setReply(false)}}
                  className="flex w-full items-center gap-3 border-b px-3 py-4 text-left hover:bg-muted/60 aria-pressed:rounded-lg aria-pressed:border-transparent aria-pressed:bg-black/[.05] dark:aria-pressed:bg-white/10">
                  <Person name={person.name} src={person.avatarUrl}/>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center justify-between gap-1">
                      <span className="flex items-center gap-2 text-sm font-semibold">
                        {!readOnEntry.has(n.key) && <span className="size-2 rounded-full bg-[#258057]" aria-label="New"/>}
                        {subject(n)}
                      </span>
                      <span className="text-xs text-muted-foreground">{dayKey(n.timestamp)===today ? time(n.timestamp) : dayLabel(dayKey(n.timestamp))}</span>
                    </span>
                    <span className="mt-1 block truncate text-sm text-muted-foreground">{n.task.title}</span>
                  </span>
                </button>
              })}
            </div>
            <article className={"min-w-0 py-6 md:pl-7 "+(selected?"":"hidden md:block")}>
              <button className="mb-5 flex items-center gap-2 text-sm md:hidden" onClick={()=>{setSelected("");setReply(false)}}><ArrowLeft size={16}/>All updates</button>
              <div className="flex items-center gap-3 text-sm"><Person name={actor(current).name} src={actor(current).avatarUrl}/>
                <div><b>{actor(current).name}</b><p className="text-xs text-muted-foreground">{dayLabel(dayKey(current.timestamp))} {time(current.timestamp)}</p></div>
              </div>
              <h2 className="mb-2 mt-6 text-2xl">{subject(current)}</h2>
              <p className="text-sm">{actor(current).name} {current.type==="assigned"?"assigned you a task.":"completed your task."}</p>
              <button className="my-5 w-full rounded-lg border p-4 text-left hover:bg-muted/50" onClick={()=>onViewTask(task)}>
                <span className="flex items-center gap-3 font-semibold">{current.type==="completed"?<CheckSquare size={18}/>:<Square size={18}/>}<span className="truncate">{task.title}</span></span>
                <span className="mt-3 flex flex-wrap gap-4 text-xs">
                  {task.due_date && <span className="flex items-center gap-2"><Calendar size={15}/>Due {dayLabel(dayKey(task.due_date))}</span>}
                  <span className="flex items-center gap-2 capitalize"><Flag size={15}/>{task.priority}</span>
                  {task.category && <span className="flex items-center gap-2"><Layers size={15}/>{task.category}</span>}
                </span>
              </button>
              <p className="whitespace-pre-wrap break-words text-sm leading-6">{task.completion_note || task.description}</p>
              <div className="mt-6 flex gap-3">
                <Button onClick={()=>onViewTask(task)}>View task</Button>
                <Button variant="outline" aria-expanded={reply} onClick={()=>setReply(!reply)}>{reply?"Hide replies":"Reply"}</Button>
              </div>
              {reply && <div className="mt-5"><TaskComments key={task.id} taskId={task.id} currentUser={user}/></div>}
            </article>
          </div>}
      </div>
    </div>
  )
}
