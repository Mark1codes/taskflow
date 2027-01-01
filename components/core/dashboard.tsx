"use client"

import { useState } from "react"
import { Plus, Check } from "lucide-react"
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { CompleteTaskDialog } from "@/components/tasks/complete-task-dialog"
import { Person, dayKey, localKey } from "./studio"

interface Task {
  id: string
  title: string
  status: string
  priority: string
  due_date: string
  completed_at?: string
  task_assignees?: {user_name:string; status:string}[]
  assignee?: string
  category: string
  created_at: string
  updated_at: string
  user_id: string
  time_spent_minutes?: number
}

interface DashboardProps {
  previewDate?: Date
  tasks: Task[]
  isLoading?: boolean
  avatar?: string
  name: string
  onOpen: (id:string) => void
  onUpdate: (id:string, changes:{status:string; completion_note?:string}) => Promise<boolean>
  onAdd: () => void
}


function Placeholder({ className }: { className: string }) {
  return <Skeleton aria-hidden="true" className={"motion-reduce:animate-none " + className}/>
}

function TaskRowsSkeleton() {
  return (
    <div aria-hidden="true">
      {["w-3/4", "w-1/2", "w-2/3"].map(width => (
        <div key={width} className="flex items-center gap-3 border-b py-3.5">
          <Placeholder className="size-[18px] shrink-0 rounded"/>
          <div className="grid min-w-0 flex-1 grid-cols-[1fr_78px] items-center gap-3 sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_76px_78px]">
            <Placeholder className={"h-3 " + width}/>
            <div className="hidden items-center gap-2 sm:flex">
              <Placeholder className="size-8 shrink-0 rounded-full"/>
              <Placeholder className="h-3 w-16"/>
            </div>
            <Placeholder className="hidden h-3 w-12 sm:block"/>
            <Placeholder className="h-6 w-14"/>
          </div>
        </div>
      ))}
    </div>
  )
}

export function Dashboard({previewDate, tasks, name, avatar, isLoading, onOpen, onAdd, onUpdate}: DashboardProps) {
  const [pending,setPending] = useState<Task | null>(null)
  const loading = isLoading && tasks.length === 0
  const now = previewDate ?? new Date()
  const Heading = previewDate ? "p" : "h1"
  const today = localKey(now)
  const scheduled = tasks.filter(t=>dayKey(t.due_date)===today)
  const finished = (t:Task) => t.status==="completed"
  const completed = tasks.filter(finished).length
  const rate = tasks.length ? Math.round(completed/tasks.length*100) : 0
  const upcoming = tasks.filter(t=>!finished(t) && dayKey(t.due_date)>today)
    .sort((a,b)=>dayKey(a.due_date).localeCompare(dayKey(b.due_date))).slice(0,5)
  const overdue = tasks.filter(t=>!finished(t) && t.due_date && dayKey(t.due_date)<today)
  const minutes = tasks.reduce((sum,t)=>sum+(t.time_spent_minutes || 0),0)
  const monday = new Date(now)
  monday.setDate(now.getDate() - (now.getDay()+6)%7)
  const data = Array.from({length:7},(_,i)=>{
    const d = new Date(monday)
    d.setDate(monday.getDate()+i)
    const key = localKey(d)
    return {
      day:d.toLocaleDateString("en-US",{weekday:"short"}),
      future:key>today,
      completed:tasks.filter(t=>finished(t) && dayKey(t.completed_at || t.updated_at)===key).length,
    }
  })
  const peak = Math.max(1,...data.map(d=>d.completed))
  const start = localKey(monday)
  const end = localKey(new Date(monday.getFullYear(),monday.getMonth(),monday.getDate()+6))
  const weekTasks = tasks.filter(t=>dayKey(t.due_date)>=start && dayKey(t.due_date)<=end)
  const done = weekTasks.filter(finished).length
  const percent = weekTasks.length ? Math.round(100*done/weekTasks.length) : 0
  const metrics = [
    ["Open tasks",tasks.length-completed],["Due today",scheduled.filter(t=>!finished(t)).length],
    ["In progress",tasks.filter(t=>t.status==="in-progress").length],["Completed",completed]
  ]
  const trend = Array.from({length:7},(_,i)=>{
    const d = new Date(now)
    d.setDate(now.getDate()-6+i)
    const key = localKey(d)
    return {day:d.toLocaleDateString("en-US",{weekday:"short"}),
      created:tasks.filter(t=>dayKey(t.created_at)===key).length,
      completed:tasks.filter(t=>finished(t) && dayKey(t.completed_at||t.updated_at)===key).length}
  })

  function owner(t:Task) {
    return t.task_assignees?.find(a=>a.status==="accepted")?.user_name || t.assignee || name
  }

  function rows(items:Task[]) {
    return <div className="text-sm">
      <div className="grid grid-cols-[1fr_78px] gap-3 border-b py-3 text-xs text-muted-foreground sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_76px_78px]">
        <span className="pl-8">Task</span><span className="hidden sm:block">Assignee</span><span className="hidden sm:block">Due</span><span>Priority</span>
      </div>
      {loading && <TaskRowsSkeleton/>}
      {items.map(t=><div key={t.id} className="flex items-center gap-3 border-b py-3.5 hover:bg-muted/40">
        <button role="checkbox" aria-checked={finished(t)} aria-label={t.title}
          onClick={()=>finished(t) ? onUpdate(t.id,{status:"todo"}) : setPending(t)}
          className="grid size-[18px] shrink-0 place-items-center rounded-[4px] border border-neutral-400 hover:border-primary aria-checked:border-primary aria-checked:bg-primary aria-checked:text-white">
          {finished(t) && <Check size={14}/>}
        </button>
        <button onClick={()=>onOpen(t.id)} className="grid min-w-0 flex-1 grid-cols-[1fr_78px] items-center gap-3 text-left sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_76px_78px]">
          <span className={finished(t) ? "truncate line-through" : "truncate font-medium"}>{t.title}</span>
          <span className="hidden items-center gap-2 sm:flex"><Person name={owner(t)} src={owner(t)===name ? avatar : undefined}/><span className="truncate text-xs">{owner(t)}</span></span>
          <span className="hidden text-xs sm:block">{dayKey(t.due_date)===today ? "Today" : dayKey(t.due_date) ? new Date(dayKey(t.due_date)+"T12:00").toLocaleDateString("en-US",{month:"short",day:"numeric"}) : "No date"}</span>
          <span className={"w-fit rounded-md px-2 py-1 text-xs capitalize "+(t.priority==="high"?"bg-red-100 text-red-900":t.priority==="medium"?"bg-amber-100 text-amber-950":"bg-emerald-100 text-emerald-900")}>{t.priority}</span>
        </button>
      </div>)}
    </div>
  }

  return (
    <div className="studio-page">
      {loading && <span className="sr-only" role="status">Loading dashboard tasks</span>}
      <div className="studio-wrap" aria-busy={loading}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Heading className={previewDate ? "preview-title" : undefined}>Good {now.getHours()<12 ? "morning" : now.getHours()<18 ? "afternoon" : "evening"}{name.trim() && ", "+name.trim().split(/\s+/)[0]}.</Heading>
            <p className="studio-date mt-2 text-base font-normal tracking-tight text-muted-foreground sm:text-lg">{now.toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric",year:"numeric"})}</p>
          </div>
          <Button onClick={onAdd} className="gap-2 px-5"><Plus size={16}/>Add task</Button>
        </div>
        <dl className="my-9 grid grid-cols-2 gap-y-6 sm:grid-cols-4">
          {metrics.map(([label,value])=><div key={label} className="flex flex-col-reverse border-l pl-5 odd:border-0 odd:pl-0 sm:odd:border-l sm:odd:pl-8 sm:pl-8 sm:first:!border-0 sm:first:!pl-0">
            <dt className="mt-1 text-sm">{label}</dt><dd className="font-display text-4xl font-semibold tracking-tight">{loading ? <Placeholder className="my-1 h-8 w-12 lg:h-6"/> : value}</dd>
          </div>)}
        </dl>
        <div className="grid gap-7 border-y py-7 min-[1080px]:grid-cols-[minmax(0,1fr)_30%]">
          <section className="min-w-0">
            <h2 className="text-3xl">Today</h2>
            {loading ? <Placeholder className="mb-3 mt-1 h-5 w-32"/> : <p className="mb-3 mt-1 text-sm text-muted-foreground">{scheduled.length} {scheduled.length===1?"task":"tasks"} &middot; {now.toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric"})}</p>}
            {loading || scheduled.length ? rows(scheduled) : <div className="studio-empty border-t">No tasks due today.<button onClick={onAdd} className="underline">Add a task</button></div>}
          </section>
          <section className="min-w-0 border-t pt-6 min-[1080px]:border-l min-[1080px]:border-t-0 min-[1080px]:pl-7 min-[1080px]:pt-0">
            <div className="flex items-center justify-between"><h2 className="text-xl">Progress</h2><span className="text-sm text-muted-foreground">This week</span></div>
            {loading ? (
              <div aria-hidden="true" className="mx-auto my-5 flex size-40 flex-col items-center justify-center gap-3 rounded-full border-[10px] border-muted">
                <Placeholder className="h-6 w-16"/>
                <Placeholder className="h-3 w-12"/>
              </div>
            ) : <div className="relative mx-auto my-5 grid size-40 place-items-center p-[10px]" aria-label="Completion of tasks due this week">
              <svg viewBox="0 0 160 160" className="absolute inset-0 -rotate-90" aria-hidden="true">
                <circle cx="80" cy="80" r="75" fill="none" stroke="#dde9e3" strokeWidth="10"/>
                {percent>0 && <circle cx="80" cy="80" r="75" fill="none" stroke="#258057" strokeWidth="10" strokeLinecap="round" pathLength="100" strokeDasharray={percent+" 100"}/>}
              </svg>
              <div className="flex size-full flex-col items-center justify-center rounded-full bg-card">
                <strong className="font-display text-4xl tracking-tight">{percent}%</strong><span className="text-sm">{done} of {weekTasks.length}</span>
              </div>
            </div>}
            <h3 className="font-medium">Week trend</h3>
            <div className="mt-3 grid grid-cols-7 text-center text-xs">
              {loading ? data.map(({day}, index) => (
                <div key={day}>
                  <div className="mb-2 flex h-14 items-end justify-center border-b">
                    <Placeholder className={"w-4 rounded-b-none " + ["h-4","h-7","h-6","h-10","h-12","h-5","h-3"][index]}/>
                  </div>
                  {day}
                </div>
              )) : data.map(d=><div key={d.day} title={d.day+" - "+d.completed+" completed"}>
                <div className="mb-2 flex h-14 items-end justify-center border-b"><span className={"w-4 rounded-t-sm "+(d.future?"bg-[#d9e7df]":"bg-[#298359]")} style={{height:Math.max(2,d.completed/peak*100)+"%"}}/></div>
                {d.day}
              </div>)}
            </div>
          </section>
        </div>
        <div className="my-8 grid gap-8 xl:grid-cols-2">
          <section className="min-w-0"><h2 className="text-2xl">Upcoming deadlines</h2>{loading || upcoming.length ? rows(upcoming) : <p className="mt-3 text-sm text-muted-foreground">No upcoming deadlines.</p>}</section>
          <section className="min-w-0"><h2 className="text-2xl">Last seven days</h2>
            {loading ? (
              <div aria-hidden="true">
                <Placeholder className="mt-2 h-5 w-2/3"/>
                <Placeholder className="mt-4 h-40 w-full"/>
              </div>
            ) : <>
            <p className="mt-2 text-sm text-muted-foreground">{rate}% complete overall &middot; {minutes.toFixed(0)} minutes focused</p>
            <ChartContainer config={{completed:{label:"Completed",color:"#258057"},created:{label:"Created",color:"#999"}}} className="mt-4 h-40 w-full">
              <AreaChart data={trend} margin={{left:-32,right:12,top:8}}>
                <CartesianGrid vertical={false}/><XAxis dataKey="day" tickLine={false} axisLine={false}/><YAxis allowDecimals={false} axisLine={false} tickLine={false}/>
                <ChartTooltip content={<ChartTooltipContent/>}/>
                <Area dataKey="created" stroke="#999" fill="none" strokeDasharray="4 4"/>
                <Area type="monotone" dataKey="completed" stroke="#258057" fill="#258057" fillOpacity={0.09}/>
              </AreaChart>
            </ChartContainer>
            </>}
          </section>
        </div>
        {overdue.length>0 && <section className="mb-8"><h2 className="text-2xl">Overdue</h2>{rows(overdue)}</section>}
        {tasks.length>0 && <section><h2 className="text-2xl">Recent tasks</h2>{rows(tasks.slice(0,6))}</section>}
      </div>
      <CompleteTaskDialog isOpen={!!pending} taskTitle={pending?.title || ""} onClose={()=>setPending(null)}
        onConfirm={async note=>{if(pending) await onUpdate(pending.id,{status:"completed",...(note ? {completion_note:note} : {})})}}/>
    </div>
  )
}
