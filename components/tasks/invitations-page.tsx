"use client"
import { StudioEmpty } from "../core/studio-art"
import { Person, dayLabel, dayKey } from "../core/studio"
import { TaskPriority } from "./task-detail-modal"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import supabase from "@/utils/supabase"

interface PendingTask {
  id: string
  title: string
  description?: string
  priority: string
  due_date?: string
  assignee?: string
  category?: string
  user_id: string
}

interface InvitationsPageProps {
  invitations: PendingTask[]
  onAccept: (taskId: string) => Promise<void>
  onReject: (taskId: string) => Promise<void>
  onGoToDashboard: () => void
}

interface UserInfo { name:string; avatarUrl?:string }

export function InvitationsPage({ invitations, onAccept, onReject, onGoToDashboard }: InvitationsPageProps) {
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [userMap, setUserMap] = useState<Record<string, UserInfo>>({})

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
          const map: Record<string, UserInfo> = {}
          json.users?.forEach((u: any) => map[u.id] = { name: u.full_name, avatarUrl: u.avatar_url })
          setUserMap(map)
        }
      } catch (err) {
        console.error("Failed to fetch users for invitations:", err)
      }
    }
    fetchUsers()
  }, [])

  const handleAccept = async (id: string) => {
    setLoadingId(id)
    try { await onAccept(id) } finally { setLoadingId(null) }
  }

  const handleReject = async (id: string) => {
    setLoadingId(id)
    try { await onReject(id) } finally { setLoadingId(null) }
  }

  return <div className="studio-page">
    <div className="studio-wrap">
      <header className="border-b pb-6">
        <h1>Invitations</h1>
        <p className="mt-1 text-sm text-muted-foreground">{invitations.length} pending</p>
      </header>
      {!invitations.length ? <div className="pt-[8vh]">
        <StudioEmpty scene="mail" title="No pending invitations">
          New task invitations will appear here. Accepted tasks move to Shared with Me.
          <div className="mt-6"><Button variant="outline" onClick={onGoToDashboard}>Back to dashboard</Button></div>
        </StudioEmpty>
      </div> : invitations.map(task => {
        const sender = userMap[task.user_id]
        return <article key={task.id} className="grid items-center gap-5 border-b py-6 xl:grid-cols-[minmax(0,1fr)_190px_auto]">
          <div className="min-w-0 space-y-2 [overflow-wrap:anywhere]">
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <TaskPriority value={task.priority}/>{task.category}
              {task.due_date && <span>Due {dayLabel(dayKey(task.due_date))}</span>}
            </div>
            <h2 className="text-xl">{task.title}</h2>
            {task.description && <p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{task.description}</p>}
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Person name={sender?.name || "Team member"} src={sender?.avatarUrl}/>
            <div><p className="text-xs text-muted-foreground">Invited by</p>{sender?.name || "Team member"}</div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" disabled={!!loadingId} onClick={()=>handleReject(task.id)}>Reject</Button>
            <Button disabled={!!loadingId} onClick={()=>handleAccept(task.id)}>Accept</Button>
          </div>
        </article>
      })}
    </div>
  </div>
}
