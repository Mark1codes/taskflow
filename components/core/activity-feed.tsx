"use client"

import { useState, useEffect } from "react"
import { Person, byDay, dayKey, localKey } from "./studio"
import { RefreshCw, Activity } from "lucide-react"
import supabase from '@/utils/supabase'
import { getAvatarDisplayUrl } from "@/utils/avatar"
import { Skeleton } from "@/components/ui/skeleton"

function Placeholder({ className }: { className: string }) {
  return <Skeleton aria-hidden="true" className={`motion-reduce:animate-none ${className}`} />
}

function ActivitySkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading activity</span>
      <div aria-hidden="true">
        <Placeholder className="my-2 h-5 w-40" />
        <ol className="studio-log">
          {["58%", "42%", "68%", "50%", "61%"].map(width => (
            <li key={width} className="flex items-center gap-3">
              <Placeholder className="size-8 shrink-0 rounded-full" />
              <div className="flex min-w-0 flex-1 flex-col gap-2 border-b py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="w-full max-w-lg space-y-2">
                  <Placeholder className="h-3.5 w-3/4" />
                  <div style={{ width }}><Placeholder className="h-3" /></div>
                </div>
                <Placeholder className="h-3 w-14 shrink-0" />
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}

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

  const [range, setRange] = useState(7)
  const [refresh, setRefresh] = useState(0)
  const [error, setError] = useState("")

  useEffect(() => {
    let stopped = false
    const load = async () => {
      setIsLoading(true)
      setError("")
      setActivities([])
      const start = new Date()
      start.setHours(0, 0, 0, 0)
      start.setDate(start.getDate() - range + 1)
      type Row = { id: number; actor_id: string | null; action: ActivityEvent["action"]; title: string; occurred_at: string }
      const rows: Row[] = []
      // A stable cursor keeps new events from shifting page boundaries.
      while (!stopped) {
        let request = supabase.from("task_activity")
          .select("id,actor_id,action,title,occurred_at")
          .gte("occurred_at", start.toISOString()).order("id", { ascending: false }).limit(250)
        if (rows.length) request = request.lt("id", rows[rows.length - 1].id)
        const { data, error } = await request
        if (error) throw error
        if (!data.length) break
        rows.push(...data)
      }
      if (stopped) return
      const people = new Map<string, { name: string; avatar?: string }>()
      const ids = [...new Set(rows.flatMap(row => row.actor_id ? [row.actor_id] : []))]
      for (let i = 0; i < ids.length && !stopped; i += 75) {
        const { data } = await supabase.from("users")
          .select("id,full_name,avatar_url,avatar_path").in("id", ids.slice(i, i + 75))
        await Promise.all((data || []).map(async person => {
          const avatar = await getAvatarDisplayUrl(supabase, person.avatar_path, person.avatar_url || "")
          people.set(person.id, { name: person.full_name, avatar })
        }))
      }
      if (stopped) return
      const events = rows.map(row => {
        const actor = row.actor_id ? people.get(row.actor_id) : null
        return {
          id: String(row.id), action: row.action, title: row.title, timestamp: row.occurred_at,
          user_name: row.actor_id === user?.id ? "Me" : actor?.name || "A team member",
          avatar: actor?.avatar,
        }
      })
      events.sort((a,b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
      setActivities(events)
    }
    load().catch(() => {
      if (!stopped) setError("Could not load task history. Refresh to try again.")
    }).finally(() => { if (!stopped) setIsLoading(false) })
    return () => { stopped = true }
  }, [range, refresh, user?.id])

  const verbs = { created:"created", updated:"updated", focused:"logged focus time on", completed:"completed" }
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
            <button onClick={()=>setRefresh(n=>n+1)} disabled={isLoading} aria-label="Refresh activity" className="rounded-md p-2 hover:bg-muted"><RefreshCw size={16} className={isLoading?"motion-safe:animate-spin":""}/></button>
            <select aria-label="Activity period" value={range} onChange={e=>setRange(Number(e.target.value))} className="rounded-md border bg-card px-3 py-2 text-sm">
              <option value={7}>Last 7 days</option><option value={30}>Last 30 days</option>
            </select>
          </div>
        </div>
        <div className="my-6 flex flex-col gap-5 border-b py-5 sm:flex-row sm:items-center">
          <div className="sm:border-r sm:pr-8">
            {isLoading ? <Placeholder className="mb-1 h-8 w-12" /> : <strong className="font-display text-4xl">{visible.length}</strong>}
            <p className="text-sm">Recent activities</p>
          </div>
          <div className="flex min-w-0 flex-1 gap-1">
            {dates.map((d,i)=><div key={localKey(d)} className="min-w-0 flex-1 text-center" title={isLoading ? undefined : short(d)+" - "+buckets[i].reduce((a,b)=>a+b,0)+" events"}>
              <div className="flex h-16 items-end justify-center gap-px border-b pb-px sm:gap-1">
                {isLoading ? <Placeholder className={`w-full max-w-8 rounded-b-none ${["h-5","h-9","h-7","h-12","h-8","h-6","h-10"][i%7]}`} /> :
                  buckets[i].map((count,index)=><span key={index} className="w-full max-w-2 rounded-t-sm bg-[#298359]" style={{height:count ? count/peak*100+"%" : "0%"}}/>)}
              </div>
              <span className="mt-1 block text-[11px] text-muted-foreground">{range===7 ? <><span className="hidden md:inline">{d.toLocaleDateString("en-US",{weekday:"short"})} </span>{d.getDate()}</> : i%7===0 ? d.getDate() : ""}</span>
            </div>)}
          </div>
        </div>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        {isLoading && <ActivitySkeleton />}
        {!isLoading && !error && !visible.length && <div className="studio-empty" role="status"><Activity/><h2>No activity in this period</h2></div>}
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

      </div>
    </div>
  )
}
