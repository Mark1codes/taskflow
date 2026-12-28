"use client"

import { useState, useEffect } from "react"
import { Person, byDay, dayKey, localKey } from "./studio"
import { RefreshCw, Activity } from "lucide-react"
import supabase from '@/utils/supabase'
import { getAvatarDisplayUrl } from "@/utils/avatar"

interface ActivityEvent {
  id: string
  title: string
  action: 'created' | 'completed' | 'updated' | 'focused'
  user_name: string
  avatar?: string
  timestamp: string
}

interface ActivityFeedProps {
  user?: any
}

export function ActivityFeed({ user }: ActivityFeedProps) {
  const [activities, setActivities] = useState<ActivityEvent[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const fetchActivities = async () => {
    setIsLoading(true)
    try {
      // Fetch the 20 most recently updated tasks
      const { data, error } = await supabase
        .from('task')
        .select(`id, title, status, created_at, updated_at, assignee, user_id, time_spent_minutes, completed_by_name, completed_by_id`)
        .order('updated_at', { ascending: false })
        .limit(20)

      if (error) throw error

      // Fetch owner and completer details for avatars and names
      const userIds = Array.from(new Set(
        data.flatMap(t => [t.user_id, t.completed_by_id]).filter(Boolean)
      ))
      
      let usersData: any[] = []
      if (userIds.length > 0) {
        const { data: ud } = await supabase.from('users').select('id, full_name, avatar_url, avatar_path').in('id', userIds)
        if (ud) usersData = ud
      }

      const userMap = new Map()
      for (const u of usersData) {
        const avatar = await getAvatarDisplayUrl(supabase, u.avatar_path, u.avatar_url || "")
        userMap.set(u.id, { name: u.full_name, avatar })
      }

      // Transform into a feed of events based on timestamps
      const events: ActivityEvent[] = []
      
      const getActor = (task: any, action: string) => {
        const owner = userMap.get(task.user_id) || { name: "A team member", avatar: undefined }
        
        if (action === 'completed' && task.completed_by_name) {
          if (task.completed_by_name === user?.name) return { name: "Me", avatar: user?.avatar }
          
          const completer = task.completed_by_id ? userMap.get(task.completed_by_id) : undefined
          return { name: task.completed_by_name, avatar: completer?.avatar }
        }
        
        if (action === 'created') {
          if (task.user_id === user?.id) return { name: "Me", avatar: user?.avatar }
          return owner
        }
        
        if (task.assignee) {
          if (task.assignee === user?.name) return { name: "Me", avatar: user?.avatar }
          return { name: task.assignee, avatar: undefined }
        }
        
        if (task.user_id === user?.id) return { name: "Me", avatar: user?.avatar }
        return owner
      }

      data.forEach((task: any) => {
        const isCreate = task.created_at === task.updated_at
        
        if (isCreate) {
          const actor = getActor(task, 'created')
          events.push({
            id: task.id + '-create',
            title: task.title,
            action: 'created',
            user_name: actor.name,
            avatar: actor.avatar,
            timestamp: task.created_at
          })
        } else if (task.status === 'completed') {
          const actor = getActor(task, 'completed')
          events.push({
            id: task.id + '-complete',
            title: task.title,
            action: 'completed',
            user_name: actor.name,
            avatar: actor.avatar,
            timestamp: task.updated_at
          })
        } else if (task.time_spent_minutes > 0) {
          const actor = getActor(task, 'focused')
          events.push({
            id: task.id + '-focus',
            title: task.title,
            action: 'focused',
            user_name: actor.name,
            avatar: actor.avatar,
            timestamp: task.updated_at
          })
        } else {
          const actor = getActor(task, 'updated')
          events.push({
            id: task.id + '-update',
            title: task.title,
            action: 'updated',
            user_name: actor.name,
            avatar: actor.avatar,
            timestamp: task.updated_at
          })
        }
      })

      // Sort by newest first
      events.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      
      setActivities(events)
    } catch (error) {
      console.error("Error fetching activities:", error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchActivities()
  }, [])

  const verbs = { created:"created", updated:"updated", focused:"logged focus time on", completed:"completed" }
  const [range,setRange] = useState(7)
  const dates = Array.from({length:range},(_,i)=>{
    const d = new Date()
    d.setDate(d.getDate()-range+1+i)
    return d
  })
  const visible = activities.filter(item=>dayKey(item.timestamp)>=localKey(dates[0]))
  const buckets = dates.map(d=>{
    const hours = Array<number>(range===7 ? 8 : 1).fill(0)
    for(const event of visible){
      if(dayKey(event.timestamp)===localKey(d)) hours[Math.floor(new Date(event.timestamp).getHours()*hours.length/24)]++
    }
    return hours
  })
  const peak = Math.max(1,...buckets.flat())
  const short = (d:Date)=>d.toLocaleDateString("en-US",{month:"short",day:"numeric"})
  return (
    <div className="studio-page">
      <div className="studio-wrap">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div><h1>Activity</h1><p className="mt-1 text-muted-foreground">Task history &middot; {short(dates[0])} &ndash; {short(new Date())}</p></div>
          <div className="flex items-center gap-2">
            <button onClick={fetchActivities} disabled={isLoading} aria-label="Refresh activity" className="rounded-md p-2 hover:bg-muted"><RefreshCw size={16} className={isLoading?"animate-spin":""}/></button>
            <select aria-label="Activity period" value={range} onChange={e=>setRange(Number(e.target.value))} className="rounded-md border bg-card px-3 py-2 text-sm">
              <option value={7}>Last 7 days</option><option value={30}>Last 30 days</option>
            </select>
          </div>
        </div>
        <div className="my-6 flex flex-col gap-5 border-b py-5 sm:flex-row sm:items-center">
          <div className="sm:border-r sm:pr-8"><strong className="font-display text-4xl">{visible.length}</strong><p className="text-sm">Recent activities</p></div>
          <div className="flex min-w-0 flex-1 gap-1">
            {dates.map((d,i)=><div key={localKey(d)} className="min-w-0 flex-1 text-center" title={short(d)+" - "+buckets[i].reduce((a,b)=>a+b,0)+" events"}>
              <div className="flex h-16 items-end justify-center gap-px border-b pb-px sm:gap-1">
                {buckets[i].map((count,index)=><span key={index} className="w-full max-w-2 rounded-t-sm bg-[#298359]" style={{height:count ? count/peak*100+"%" : "0%"}}/>)}
              </div>
              <span className="mt-1 block text-[11px] text-muted-foreground">{range===7 ? <><span className="hidden md:inline">{d.toLocaleDateString("en-US",{weekday:"short"})} </span>{d.getDate()}</> : i%7===0 ? d.getDate() : ""}</span>
            </div>)}
          </div>
        </div>
        {!visible.length && <div className="studio-empty" role="status"><Activity/><h2>{isLoading?"Loading activity...":"No activity in this period"}</h2></div>}
        {byDay(visible).map(([day,events])=>
          <section key={day} className="mb-6">
            <h2 className="text-lg">{new Date(day+"T12:00").toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric",year:"numeric"})}</h2>
            <ol className="studio-log">
              {events.map(event=><li key={event.id} className="flex items-center gap-3">
                <Person name={event.user_name} src={event.avatar}/>
                <div className="flex min-w-0 flex-1 flex-col justify-between gap-1 border-b py-3 text-sm sm:flex-row sm:items-center">
                  <div><b>{event.user_name} {verbs[event.action]}{event.action!=="focused" && " a task"}</b><p className="break-words text-muted-foreground">{event.title}</p></div>
                  <time className="shrink-0 text-xs text-muted-foreground">{new Date(event.timestamp).toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"})}</time>
                </div>
              </li>)}
            </ol>
          </section>)}
        <p className="text-xs text-muted-foreground">Based on the 20 most recently updated tasks.</p>
      </div>
    </div>
  )
}
