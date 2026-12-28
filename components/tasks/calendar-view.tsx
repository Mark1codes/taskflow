
"use client"

import { dayKey, localKey } from "../core/studio"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight, CheckCircle, Circle, CircleDashed } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { StudioEmpty } from "../core/studio-art"
import { TaskPriority } from "./task-detail-modal"

interface Task {
  id: string
  title: string
  description?: string
  status: string
  priority: string
  due_date: string
  assignee?: string
  category?: string
  created_at: string
  updated_at: string
}

interface CalendarViewProps {
  tasks: Task[]
  onUpdateTask: (taskId: string, updates: any) => void
}

export function Calendar({ tasks, onUpdateTask }: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)

  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
  }

  const getFirstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay()
  }

  const getTasksForDate = (date: Date) => {
    const key = localKey(date)
    return tasks.filter(task => dayKey(task.due_date) === key)
  }

  const navigateMonth = (direction: "prev" | "next") => {
    setCurrentDate((prev) => {
      const newDate = new Date(prev.getFullYear(), prev.getMonth(), 1)
      if (direction === "prev") {
        newDate.setMonth(prev.getMonth() - 1)
      } else {
        newDate.setMonth(prev.getMonth() + 1)
      }
      return newDate
    })
  }

  const handleDateClick = (day: number) => {
    const clickedDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), day)
    setSelectedDate(clickedDate)
    setIsPreviewOpen(true)
  }

  const toggleTaskStatus = async (taskId: string, currentStatus: string) => {
    const statusOrder = ["todo", "in-progress", "completed"]
    const currentIndex = statusOrder.indexOf(currentStatus)
    const nextStatus = statusOrder[(currentIndex + 1) % statusOrder.length]
    
    onUpdateTask(taskId, { status: nextStatus })
  }

  const daysInMonth = getDaysInMonth(currentDate)
  const firstDayOfMonth = getFirstDayOfMonth(currentDate)
  const monthName = currentDate.toLocaleDateString("en-US", { month: "long", year: "numeric" })

  const days: (number | null)[] = []

  // Empty cells for days before the first day of the month
  for (let i = 0; i < firstDayOfMonth; i++) {
    days.push(null)
  }

  // Days of the month
  for (let day = 1; day <= daysInMonth; day++) {
    days.push(day)
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "in-progress":
        return "In Progress"
      case "todo":
        return "To Do"
      case "completed":
        return "Completed"
      default:
        return status
    }
  }

  const formatDate = (dateString: string) => {
    if (!dateString) return null
    try {
      return new Date(dayKey(dateString) + "T12:00").toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      })
    } catch {
      return dateString
    }
  }

  const isOverdue = (dueDateString: string) => {
    if (!dueDateString) return false
    const key = dayKey(dueDateString)
    return Boolean(key && key < localKey(new Date()))
  }

  const selectedDateTasks = selectedDate ? getTasksForDate(selectedDate) : []
  const selectedDateString = selectedDate ? selectedDate.toLocaleDateString('en-US', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  }) : ""

  const today = new Date()
  const todayTasks = getTasksForDate(today)
  const upcoming = tasks.filter(t => dayKey(t.due_date) > localKey(today) && t.status !== "completed")
    .sort((a,b)=>dayKey(a.due_date).localeCompare(dayKey(b.due_date))).slice(0,4)
  const openDay = (date:Date) => {
    setSelectedDate(date)
    setIsPreviewOpen(true)
  }

  return <div className="studio-page">
    <div className="studio-wrap">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-6">
        <h1>Calendar</h1>
        <div className="flex items-center gap-1">
          <Button variant="outline" size="sm" className="mr-2" onClick={()=>{setCurrentDate(new Date());setSelectedDate(null)}}>Today</Button>
          <Button variant="ghost" size="icon" aria-label="Previous month" onClick={()=>navigateMonth("prev")}><ChevronLeft size={17}/></Button>
          <h2 className="min-w-32 text-center text-base sm:min-w-40 sm:text-lg">{monthName}</h2>
          <Button variant="ghost" size="icon" aria-label="Next month" onClick={()=>navigateMonth("next")}><ChevronRight size={17}/></Button>
        </div>
      </header>
      <div className="grid items-start gap-7 pt-6 xl:grid-cols-[minmax(0,1fr)_270px]">
        <section className="min-w-0">
          <div className="grid grid-cols-7 pb-3 text-center text-xs font-medium text-muted-foreground">
            {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d=><span key={d}>{d}</span>)}
          </div>
          <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border bg-border">
            {Array.from({length: Math.ceil(days.length/7)*7},(_,i)=>{
              const day=days[i]
              if(!day) return <div key={i} className="bg-muted"/>
              const date=new Date(currentDate.getFullYear(),currentDate.getMonth(),day)
              const items=getTasksForDate(date)
              const isToday=localKey(date)===localKey(today)
              return <button key={i} onClick={()=>handleDateClick(day)} aria-current={isToday?"date":undefined}
                aria-label={monthName+" day "+day+", "+items.length+" tasks"}
                className="flex h-16 min-w-0 flex-col items-center gap-1 bg-card p-1 transition-colors hover:bg-muted focus-visible:z-10 sm:h-28 sm:items-start sm:p-2">
                <span className={isToday ? "grid size-6 place-items-center rounded-full bg-foreground text-xs text-background" : "grid size-6 place-items-center text-xs"}>{day}</span>
                {!!items.length && <span className="rounded bg-emerald-100 px-1.5 text-xs text-emerald-900 sm:hidden">{items.length}</span>}
                {items.slice(0,2).map(t=><span key={t.id} title={t.title} data-status={t.status} className="studio-event">{t.title}</span>)}
                {items.length>2 && <span className="hidden text-[11px] text-muted-foreground sm:block">+{items.length-2} more</span>}
              </button>
            })}
          </div>
          <div className="flex flex-wrap gap-5 py-4 text-xs text-muted-foreground">
            {["todo","in-progress","completed"].map(status=><span key={status} className="flex items-center gap-2"><i className="studio-event-key" data-status={status}/>{getStatusLabel(status)}</span>)}
          </div>
        </section>
        <aside className="min-w-0 xl:border-l xl:pl-6">
          <h2 className="text-xl">Today</h2>
          <p className="mb-4 mt-1 text-sm text-muted-foreground">{today.toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"})}</p>
          {!todayTasks.length && <StudioEmpty scene="calendar" title="No tasks due today">Select a date to review its schedule.</StudioEmpty>}
          {[todayTasks,upcoming].map((group,i)=> <div key={i}>
            {i===1 && group.length>0 && <h2 className="mb-3 mt-7 text-lg">Coming up</h2>}
            {group.map(t=><button key={t.id} className="block w-full space-y-2 border-t py-4 text-left hover:bg-muted/50" onClick={()=>openDay(new Date(dayKey(t.due_date)+"T12:00"))}>
              <span className="block text-sm font-medium [overflow-wrap:anywhere]">{t.title}</span>
              <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <TaskPriority value={t.priority}/>{i===1 && formatDate(t.due_date)} {t.assignee} {t.category}
              </span>
            </button>)}
          </div>)}
        </aside>
      </div>
    </div>
    <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
      <DialogContent className="max-h-[88dvh] w-[95vw] max-w-xl overflow-auto rounded-xl">
        <DialogHeader className="pr-6 text-left">
          <DialogTitle className="text-xl tracking-tight">{selectedDateString}</DialogTitle>
          <DialogDescription>{selectedDateTasks.length} scheduled</DialogDescription>
        </DialogHeader>
        {!selectedDateTasks.length && <StudioEmpty scene="calendar" title="Nothing scheduled">No tasks are due on this date.</StudioEmpty>}
        {selectedDateTasks.map(task=>{
          const Status=task.status==="completed"?CheckCircle:task.status==="todo"?CircleDashed:Circle
          return <article key={task.id} className="flex items-start gap-3 border-t pt-4">
            <button onClick={()=>toggleTaskStatus(task.id,task.status)} aria-label={"Update status of "+task.title} title="Toggle status" className="mt-1 text-emerald-700"><Status size={18}/></button>
            <div className="min-w-0 flex-1 space-y-2 [overflow-wrap:anywhere]">
              <h3 className="font-semibold">{task.title}</h3>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <TaskPriority value={task.priority}/>{getStatusLabel(task.status)} {task.assignee} {task.category}
              </div>
              {task.description && <p className="whitespace-pre-wrap text-sm leading-6">{task.description}</p>}
              <p className="text-xs text-muted-foreground">{task.created_at && "Created "+formatDate(task.created_at)}
                {task.status!=="completed" && isOverdue(task.due_date) && <span className="ml-2 text-red-600">Overdue</span>}</p>
            </div>
          </article>
        })}
      </DialogContent>
    </Dialog>
  </div>
}
