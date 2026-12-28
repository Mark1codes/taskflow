"use client"

import { useMemo, useState } from "react"
import { AlertCircle, Sparkles, Loader2 } from "lucide-react"
import { StudioEmpty } from "../core/studio-art"
import { TaskPriority } from "../tasks/task-detail-modal"
import { dayKey, dayLabel } from "../core/studio"
import { Button } from "@/components/ui/button"

import supabase from "@/utils/supabase"

interface PlannerTask {
  id: string
  title: string
  description?: string
  status: string
  priority: string
  due_date?: string
  category?: string
}

interface AIWorkPlannerProps {
  tasks: PlannerTask[]
  mode: "suggestions" | "prioritize"
}

const statusLabels: Record<string, string> = {
  todo: "To do",
  "in-progress": "In progress",
  completed: "Completed",
}

function cleanAIText(text: string) {
  return text
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/__(.*?)__/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
}

export function AIWorkPlanner({ tasks, mode }: AIWorkPlannerProps) {
  const [result, setResult] = useState("")
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState("")
  const isPrioritizer = mode === "prioritize"

  const activeTasks = useMemo(() => tasks.filter((task) => task.status !== "completed"), [tasks])
  const completedCount = tasks.filter((task) => task.status === "completed").length

  const generateAnalysis = async () => {
    setIsGenerating(true)
    setError("")
    setResult("")

    const taskContext = tasks.length > 0
      ? tasks.slice(0, 30).map((task) => ({
          title: task.title,
          description: task.description || "",
          status: task.status,
          priority: task.priority,
          dueDate: task.due_date || null,
          category: task.category || "Uncategorized",
        }))
      : []

    const prompt = isPrioritizer
      ? `Prioritize the user's real TaskFlow tasks below. Return a concise ordered list with the task title, why it belongs at that position, and the recommended next action. Do not invent tasks or details. If there are no tasks, say that clearly. Tasks: ${JSON.stringify(taskContext)}`
      : `Analyze the user's real TaskFlow tasks below and provide three practical suggestions based only on this data. Mention the relevant task title for each suggestion. Do not invent tasks or claim access to data not provided. If there are no tasks, recommend creating the first task. Tasks: ${JSON.stringify(taskContext)}`

    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token

      const response = await fetch("/api/ai-chat", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          ...(token && { Authorization: `Bearer ${token}` })
        },
        body: JSON.stringify({ messages: [{ type: "user", content: prompt }] }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || "The assistant could not analyze your tasks.")
      setResult(data.reply || "The assistant did not return an analysis.")
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The assistant is temporarily unavailable.")
    } finally {
      setIsGenerating(false)
    }
  }

  const sample = tasks.slice(0,30)
  return <div className="studio-page">
    <div className="studio-wrap">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-6">
        <h1>{isPrioritizer ? "Auto prioritize" : "Smart suggestions"}</h1>
        <Button onClick={generateAnalysis} disabled={isGenerating} className="gap-2">
          {isGenerating ? <Loader2 size={16} className="animate-spin"/> : <Sparkles size={16}/>}
          {isGenerating ? "Analyzing..." : result ? "Analyze again" : isPrioritizer ? "Prioritize my tasks" : "Analyze my tasks"}
        </Button>
      </header>
      <div className="grid gap-8 pt-7 lg:grid-cols-[minmax(0,1fr)_40%]">
        <section className="min-w-0 lg:order-2 lg:border-l lg:pl-8" aria-live="polite">
          <h2 className="text-xl">Recommendations</h2>
          {error ? <p role="alert" className="mt-6 flex gap-2 text-sm text-red-600"><AlertCircle className="size-5 shrink-0"/>{error}</p>
            : result ? <div className="mt-5 whitespace-pre-wrap border-l-2 border-emerald-600 pl-5 text-sm leading-7 [overflow-wrap:anywhere]">{cleanAIText(result)}</div>
            : <StudioEmpty scene="plan" title={isGenerating ? "Reviewing your tasks..." : tasks.length ? "Ready to review" : "Start with a task"}>
                {tasks.length ? "Analyze your tasks to see suggested next steps based on priorities, deadlines and status." : "Create a task to get recommendations for your workspace."}
              </StudioEmpty>}
        </section>
        <section className="min-w-0">
          <div className="grid grid-cols-3 divide-x border-b pb-6">
            {[["Total",tasks.length],["Open",activeTasks.length],["Completed",completedCount]].map(([label,n])=>
              <div key={label} className="pl-4 first:pl-0"><strong className="text-3xl font-semibold tracking-tight">{n}</strong><p className="text-sm text-muted-foreground">{label}</p></div>)}
          </div>
          <div className="flex items-center justify-between gap-3 py-5"><h2 className="text-xl">Tasks for analysis</h2><span className="text-xs text-muted-foreground">{sample.length} of {tasks.length}</span></div>
          <ul className="divide-y border-y">{sample.map(t=>
            <li key={t.id} className="flex items-center justify-between gap-4 py-4">
              <div className="min-w-0"><p className="text-sm font-medium [overflow-wrap:anywhere]">{t.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">{statusLabels[t.status] || t.status} &middot; {dayLabel(dayKey(t.due_date))} {t.category && " / "+t.category}</p>
              </div>
              <TaskPriority value={t.priority}/>
            </li>)}</ul>
        </section>
      </div>
    </div>
  </div>
}
