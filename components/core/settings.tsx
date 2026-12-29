"use client"

import { useEffect, useState } from "react"
import { Check, Mail, Monitor, Moon, Smartphone, Sun } from "lucide-react"
import styles from "./theme-switch.module.css"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { SidebarTheme } from "@/components/layout/sidebar"
import { PreferenceRow, useWorkspacePreferences } from "./workspace-preferences"

interface SettingsProps {
  user: {id:string; name:string}
  sidebarTheme: SidebarTheme
  onSidebarThemeChange: (theme:SidebarTheme)=>void
}

const accents = [
  ["neutral","Neutral","#171717"], ["blue","Indigo blue","#2563eb"],
  ["slate","Slate","#48586d"], ["emerald","Emerald","#10b981"], ["violet","Violet","#7c3aed"],
]
const zones = [
  ["UTC-8", "Pacific (UTC-8)"], ["UTC-7", "Mountain (UTC-7)"],
  ["UTC-6", "Central (UTC-6)"],  ["UTC-5", "Eastern (UTC-5)"],
  ["UTC+0", "GMT (UTC+0)"],       ["UTC+1", "Central Europe (UTC+1)"],
  ["UTC+3", "Moscow (UTC+3)"],    ["UTC+5", "Pakistan (UTC+5)"],
  ["UTC+7", "Indochina (UTC+7)"], ["UTC+8", "China / SGT (UTC+8)"],
  ["UTC+9", "Japan (UTC+9)"],     ["UTC+10", "AEST (UTC+10)"],
]

function ThemePreview({dark, accent}: {dark:boolean; accent:string}) {
  return <div aria-hidden="true" className="flex h-24 overflow-hidden rounded-lg bg-white">
    <div className={"w-[32%] space-y-2 p-2 "+(dark?"bg-[#18181a]":"bg-[#f9f9f9]")}>
      <div className={"mb-3 h-1.5 w-3/4 rounded "+(dark?"bg-white":"bg-neutral-800")}/>
      <div className={"flex h-3 items-center justify-end rounded px-1 "+(dark?"bg-neutral-700":"bg-white shadow-sm")}>
        <span className="size-1 rounded-full bg-emerald-400"/>
      </div>
      <div className="h-1 w-4/5 rounded bg-neutral-400/50"/>
      <div className="h-1 w-3/5 rounded bg-neutral-400/50"/>
      <div className={"h-2.5 rounded-sm "+(dark?"bg-white":"bg-neutral-900")}/>
    </div>
    <div className="min-w-0 flex-1 px-3 py-4">
      <div className="mb-4 flex justify-between"><span className="h-2 w-1/2 rounded-sm bg-neutral-800"/><span className="h-2 w-1/5 rounded-sm" style={{background:accent}}/></div>
      {[1,2,3].map(i=><div key={i} className="flex items-center gap-2 border-t border-neutral-100 py-1">
        <span className="size-2 rounded-sm border border-neutral-300"/><span className="h-1 w-1/2 rounded bg-neutral-200"/>
        <span className="ml-auto h-1 w-1/6 rounded bg-neutral-200"/>
      </div>)}
    </div>
  </div>
}

function Section({title, description, children}: {title:string; description:string; children:React.ReactNode}) {
  return <section className="grid gap-5 border-t py-7 lg:grid-cols-[30%_minmax(0,1fr)] lg:gap-10">
    <div><h2 className="text-xl">{title}</h2><p className="mt-2 max-w-xs text-sm leading-6 text-muted-foreground">{description}</p></div>
    <div className="min-w-0">{children}</div>
  </section>
}

export function Settings({user, sidebarTheme, onSidebarThemeChange}:SettingsProps) {
  const {preferences, setPreferences, savePreferences} = useWorkspacePreferences(user.id,user.name)
  const [saved, setSaved] = useState("")
  const [colorTheme, setColorTheme] = useState("neutral")
  useEffect(()=>{setColorTheme(document.documentElement.dataset.theme || "neutral")},[])
  useEffect(()=>{
    if (!saved) return
    const timer = setTimeout(()=>setSaved(""),3000)
    return ()=>clearTimeout(timer)
  },[saved])

  function changeAccent(value:string) {
    setColorTheme(value)
    document.documentElement.dataset.theme = value
    try { localStorage.setItem("taskflow-color-theme",value) }
    catch { setSaved("Accent changed for this session only.") }
  }

  const accent = accents.find(([id])=>id===colorTheme)?.[2] || accents[0][2]
  return <div className="studio-page">
    <div className="mx-auto max-w-5xl">
      <header className="flex flex-wrap items-center justify-between gap-3 pb-6">
        <h1>Settings</h1>
        <Button onClick={()=>setSaved(savePreferences() ? "Preferences saved on this browser." : "Could not save preferences.")}>Save changes</Button>
      </header>
      {saved && <div role="status" className="fixed bottom-6 left-1/2 z-40 -translate-x-1/2 rounded-lg bg-foreground px-4 py-3 text-sm text-background shadow-md">{saved}</div>}
      <Section title="Appearance" description="Sidebar and accent changes apply immediately.">
        <fieldset>
          <legend className="sr-only">Sidebar theme</legend>
          <div className="mb-3 flex items-center justify-between gap-3">
            <span aria-hidden="true" className="text-sm font-medium">Sidebar theme</span>
            <div className={styles.themeSwitch} data-theme={sidebarTheme}>
              {(["porcelain", "graphite"] as const).map(option => {
                const Icon = option === "porcelain" ? Sun : Moon
                const label = option === "porcelain" ? "Porcelain light sidebar" : "Graphite dark sidebar"
                return (
                  <button key={option} type="button" aria-label={label} title={label}
                    aria-pressed={sidebarTheme === option} onClick={() => onSidebarThemeChange(option)}>
                    <Icon size={15} aria-hidden="true"/>
                  </button>
                )
              })}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {(["porcelain","graphite"] as const).map(theme=>
              <button key={theme} aria-pressed={sidebarTheme===theme} onClick={()=>onSidebarThemeChange(theme)} className="min-w-0 text-left">
                <div className={"rounded-xl border p-1 transition-colors "+(sidebarTheme===theme?"border-foreground ring-1 ring-foreground":"hover:border-muted-foreground")}>
                  <ThemePreview dark={theme==="graphite"} accent={accent}/>
                </div>
                <span className="mt-2 flex items-center justify-between text-sm font-medium capitalize">{theme}
                  {sidebarTheme===theme && <Check size={16} className="text-emerald-700"/>}
                </span>
              </button>)}
          </div>
        </fieldset>
        <fieldset className="mt-6">
          <legend className="mb-2 text-sm font-medium">Accent colour</legend>
          <div className="flex flex-wrap gap-2">
            {accents.map(([id,label,colour])=>
              <button key={id} aria-pressed={colorTheme===id} onClick={()=>changeAccent(id)}
                className="flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs hover:bg-muted aria-pressed:border-foreground">
                <span className="grid size-4 place-items-center rounded-full" style={{background:colour}}>{colorTheme===id && <Check size={12} strokeWidth={3} color="white"/>}</span>{label}
              </button>)}
          </div>
        </fieldset>
      </Section>
      <Section title="Notifications" description="Choose your preferred channels for task updates on this browser.">
        <div className="divide-y">
          {([
            ["emailNotifications","Email notifications","Task updates by email", Mail],
            ["pushNotifications","Push notifications","Updates on your device", Smartphone],
            ["desktop","Desktop notifications","Alerts on this computer", Monitor],
          ] as const).map(([field,label,detail,Icon])=>
            <div key={field} className="grid grid-cols-[20px_1fr] items-center gap-3 py-3 first:pt-0 last:pb-0">
              <Icon size={17} className="text-muted-foreground"/>
              <PreferenceRow label={label} detail={detail} checked={preferences[field]} onChange={value=>setPreferences(p=>({...p,[field]:value}))}/>
            </div>)}
        </div>
      </Section>
      <Section title="Task preferences" description="Save your preferred defaults on this browser.">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="default-priority">Default priority</Label>
            <Select value={preferences.defaultPriority} onValueChange={v=>setPreferences(p=>({...p,defaultPriority:v}))}>
              <SelectTrigger id="default-priority"><SelectValue/></SelectTrigger>
              <SelectContent>{["Low","Medium","High"].map(v=><SelectItem key={v} value={v.toLowerCase()}>{v}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="default-assignee">Default assignee</Label>
            <Input id="default-assignee" value={preferences.defaultAssignee} placeholder="Your name" onChange={e=>setPreferences(p=>({...p,defaultAssignee:e.target.value}))}/>
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="timezone">Time zone</Label>
            <Select value={preferences.timezone} onValueChange={timezone=>setPreferences(p=>({...p,timezone}))}>
              <SelectTrigger id="timezone"><SelectValue/></SelectTrigger>
              <SelectContent className="max-h-56">{zones.map(([v,l])=><SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
        <div className="mt-5"><PreferenceRow label="Auto-assign due dates" detail="Set a due date for new tasks automatically" checked={preferences.autoAssignDueDates} onChange={autoAssignDueDates=>setPreferences(p=>({...p,autoAssignDueDates}))}/></div>
      </Section>
    </div>
  </div>
}
