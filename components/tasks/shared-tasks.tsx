"use client"

import { TaskList } from "./task-list"
import { StudioEmpty } from "../core/studio-art"

interface SharedTasksProps {
  onRefresh?: () => Promise<void>
  tasks: any[]
  onUpdateTask: (taskId: string, updates: any) => Promise<boolean>
  onRemoveTask: (taskId: string, action: "delete" | "leave") => Promise<boolean>
  user: any
  isLoading?: boolean
  onStartFocus?: (task: any) => void
  openTaskId?: string | null
  onClearOpenTask?: () => void
}

export function SharedTasks({ onRefresh, tasks, onUpdateTask, onRemoveTask, user, isLoading, onStartFocus, openTaskId, onClearOpenTask }: SharedTasksProps) {
  // Filter tasks where the current user is an accepted assignee BUT NOT the creator
  const sharedTasks = tasks.filter(t => 
    t.user_id !== user?.id && 
    t.task_assignees?.some((a: any) => a.user_id === user?.id && a.status === 'accepted')
  )

  if (!isLoading && sharedTasks.length === 0) {
    return (
      <div className="studio-page">
        <div className="studio-wrap">
          <h1 className="border-b pb-6">Shared with Me</h1>
          <div className="pt-[8vh]">
            <StudioEmpty scene="shared" title="No shared tasks yet">
              Accept a task invitation to see it here alongside your other collaborations.
            </StudioEmpty>
          </div>
        </div>
      </div>
    )
  }

  return (
      <TaskList heading="Shared with Me" shared onRefresh={onRefresh}
        tasks={sharedTasks} 
        onUpdateTask={onUpdateTask} 
        onRemoveTask={onRemoveTask}
        user={user} 
        isLoading={isLoading} 
        onStartFocus={onStartFocus} 
        openTaskId={openTaskId}
        onClearOpenTask={onClearOpenTask}
      />

  )
}
