"use client"

import { Person, dayKey, dayLabel } from "../core/studio"
import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Calendar, Clock, Users, Signal, Circle, CheckCircle2, MessageSquare, Layers } from "lucide-react"
import supabase from '@/utils/supabase'
import { TaskComments } from "./task-comments"

interface TaskDetailModalProps {
  task: any | null
  isOpen: boolean
  onClose: () => void
  onComplete?: (taskId: string) => void
  onUpdateTask?: (taskId: string, updates: any) => void
  currentUser?: any
}

export function TaskPriority({value = "medium"}: {value?: string}) {
  return <span className="studio-priority" data-priority={value}><Signal size={13}/>{value}</span>
}

export function TaskDetailModal({ task, isOpen, onClose, onComplete, onUpdateTask, currentUser }: TaskDetailModalProps) {
  const [userMap, setUserMap] = useState<Record<string, {name: string; avatarUrl?: string}>>({})
  useEffect(() => {
    if (!isOpen || !task) return
    const fetchUsers = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) return
      try {
        const res = await fetch('/api/users', { headers: { Authorization: `Bearer ${session.access_token}` } })
        if (res.ok) {
          const json = await res.json()
          const map: Record<string, {name: string; avatarUrl?: string}> = {}
          json.users?.forEach((u: any) => map[u.id] = { name: u.full_name, avatarUrl: u.avatar_url })
          setUserMap(map)
        }
      } catch (err) {
        console.error("Failed to fetch users:", err)
      }
    }
    fetchUsers()
  }, [isOpen, task])

  if (!task) return null
  const finished = task.status === "completed"
  const status = finished ? "Done" : task.status === "in-progress" ? "In progress" : "To do"
  const due = dayKey(task.due_date)
  const steps = task.subtasks || []

  return (
    <Dialog open={isOpen} onOpenChange={open => !open && onClose()}>
      <DialogContent className="studio-detail">
        <header className="flex items-center gap-2 border-b px-5 py-4 text-sm text-muted-foreground sm:px-7">
          <Layers size={16}/> Task details
          <span aria-hidden>/</span>
          <span className="flex items-center gap-1.5 font-medium text-foreground">
            {finished ? <CheckCircle2 size={15} className="text-emerald-600"/> : <Circle size={14}/>}
            {status}
          </span>
          <DialogDescription className="sr-only">Task properties, subtasks and comments</DialogDescription>
        </header>
        <div className="studio-detail-body">
          <section className="studio-info">
            <DialogTitle className="text-2xl font-semibold leading-tight tracking-[-0.035em]">{task.title}</DialogTitle>
            <dl className="my-6 grid grid-cols-[auto_1fr] items-center gap-x-6 gap-y-4 text-sm">
              <dt><Users/>Assignees</dt>
              <dd className="grid gap-2">
                {task.task_assignees?.length ? task.task_assignees.map((a:any) => (
                  <div key={a.id || a.user_id} className="flex items-center gap-2">
                    <Person name={a.user_name || "User"} src={a.user_id === currentUser?.id ? currentUser.avatar : userMap[a.user_id]?.avatarUrl}/>
                    <span className={a.status === "declined" ? "line-through" : ""}>{a.user_name}{a.status !== "accepted" && <small> ({a.status})</small>}</span>
                  </div>
                )) : task.assignee || "Unassigned"}
              </dd>
              <dt><Calendar/>Due date</dt><dd>{due ? dayLabel(due) : "No due date"}</dd>
              <dt><Signal/>Priority</dt><dd><TaskPriority value={task.priority}/></dd>
              {task.category && <><dt><Layers/>Category</dt><dd>{task.category}</dd></>}
              {task.time_spent_minutes > 0 && <><dt><Clock/>Time spent</dt><dd>{task.time_spent_minutes} min</dd></>}
            </dl>
            {task.description && <div className="border-t pt-5">
              <h3 className="text-sm font-semibold">Description</h3>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{task.description}</p>
            </div>}
            {!!steps.length && <div className="mt-6 space-y-3 border-t pt-5 text-sm">
              <h3 className="font-semibold">Subtasks <span className="ml-1 font-normal text-muted-foreground">{steps.filter((st:any) => st.completed).length}/{steps.length}</span></h3>
              {steps.map((st:any) => <div className="flex gap-2" key={st.id}>
                {st.completed ? <CheckCircle2 className="size-4 shrink-0 text-emerald-600"/> : <Circle className="size-4 shrink-0 text-muted-foreground"/>}
                <span className={st.completed ? "text-muted-foreground line-through" : ""}>{st.title}</span>
              </div>)}
            </div>}
            {finished && task.completion_note && <p className="mt-5 whitespace-pre-wrap border-t pt-5 text-sm"><strong className="mb-2 block">Completion note</strong>{task.completion_note}</p>}
          </section>
          <section className="studio-discussion">
            <h3 className="flex items-center gap-2 text-sm font-semibold"><MessageSquare size={16}/>Activity &amp; comments</h3>
            <TaskComments key={task.id} taskId={task.id} currentUser={currentUser}/>
          </section>
        </div>
        <footer className="flex justify-end gap-2 border-t px-5 py-3 sm:px-7">
          <Button variant="outline" onClick={onClose}>Close</Button>
          {!finished && onComplete && <Button className="gap-2 bg-foreground text-background hover:bg-foreground/85" onClick={() => onComplete(task.id)}>
            <CheckCircle2 size={16}/>Mark complete
          </Button>}
        </footer>
      </DialogContent>
    </Dialog>
  )
}
