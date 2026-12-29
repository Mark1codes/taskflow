"use client"
import { AIReply } from "./ai-reply"
import { CreditBalance, useCredits } from "./credit-balance"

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


export function AIWorkPlanner({ tasks, mode }: AIWorkPlannerProps) {
  const [result, setResult] = useState("")
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState("")
  const isPrioritizer = mode === "prioritize"
  const { quota, setQuota, exhausted, refreshQuota } = useCredits("suggestions")

  const activeTasks = useMemo(() => tasks.filter((task) => task.status !== "completed"), [tasks])
  const completedCount = tasks.filter((task) => task.status === "completed").length

  const generateAnalysis = async () => {
    if (exhausted || isGenerating || !tasks.length) return
    setIsGenerating(true)
    setError("")
    setResult("")

    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token

      const response = await fetch("/api/ai-chat", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          ...(token && { Authorization: `Bearer ${token}` })
        },
        body: JSON.stringify({ feature: "suggestions", taskIds: sample.map(task => String(task.id)), prioritize: isPrioritizer }),
      })
      const data = await response.json()
      if (data.quota) setQuota(data.quota)
      if (!response.ok && data.quota?.remaining === 0) return
      if (!response.ok) throw new Error(data.error || "The assistant could not analyze your tasks.")
      setResult(data.reply || "The assistant did not return an analysis.")
    } catch (requestError) {
      void refreshQuota()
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
        <div className="flex flex-wrap items-center gap-3">
        <CreditBalance quota={quota} feature="suggestions"/>
        <Button onClick={generateAnalysis} disabled={isGenerating || exhausted || !tasks.length} className="gap-2">
          {isGenerating ? <Loader2 size={16} className="animate-spin"/> : <Sparkles size={16}/>}
          {isGenerating ? "Analyzing..." : result ? "Analyze again" : isPrioritizer ? "Prioritize my tasks" : "Analyze my tasks"}
        </Button>
        </div>
      </header>
      <div className="grid gap-8 pt-7 lg:grid-cols-[minmax(0,1fr)_40%]">
        <section className="min-w-0 lg:order-2 lg:border-l lg:pl-8" aria-live="polite">
          <h2 className="text-xl">Recommendations</h2>
          {exhausted && quota?.resetAt && <p role="status" className="mt-3 rounded-lg border bg-muted p-3 text-sm">
            You’ve used all your Smart Suggestions credits. They refill on{" "}
            <time dateTime={quota.resetAt}>{new Date(quota.resetAt).toLocaleString(undefined, {
              month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
            })}</time>.
          </p>}
          {error ? <p role="alert" className="mt-6 flex gap-2 text-sm text-red-600"><AlertCircle className="size-5 shrink-0"/>{error}</p>
            : result ? <div className="mt-5 border-l-2 border-emerald-600 pl-5 text-sm leading-7 [overflow-wrap:anywhere]"><AIReply content={result}/></div>
            : !exhausted && <StudioEmpty scene="plan" title={isGenerating ? "Reviewing your tasks..." : tasks.length ? "Ready to review" : "Start with a task"}>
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
