"use client"

import { useEffect, useState } from "react"
import { Switch } from "@/components/ui/switch"

const defaults = {
  emailNotifications: true,
  pushNotifications: false,
  desktop: true,
  weeklyReports: true,
  compactMode: false,
  showCompleted: true,
  timezone: "UTC+8",
  defaultPriority: "medium",
  defaultAssignee: "",
  autoAssignDueDates: false,
}

export function useWorkspacePreferences(id: string, name: string) {
  const key = "taskflow.preferences." + id
  const [preferences, setPreferences] = useState({...defaults, defaultAssignee:name})
  useEffect(() => {
    const initial = {...defaults, defaultAssignee:name}
    try {
      const saved = JSON.parse(localStorage.getItem(key) || "{}")
      for (const field of Object.keys(initial) as (keyof typeof defaults)[]) {
        if (typeof saved?.[field] === typeof initial[field]) Object.assign(initial, {[field]: saved[field]})
      }
    } catch {
      // Keep defaults when local storage is unavailable.
    }
    setPreferences(initial)
  }, [key, name])

  function savePreferences() {
    try {
      localStorage.setItem(key, JSON.stringify(preferences))
      return true
    } catch {
      return false
    }
  }
  return {preferences, setPreferences, savePreferences}
}

export function PreferenceRow({ label, detail, checked, onChange }: {
  label:string
  detail:string
  checked:boolean
  onChange:(checked:boolean)=>void
}) {
  return <label className="flex cursor-pointer items-center justify-between gap-6 py-4 first:pt-0 last:pb-0">
    <span>
      <span className="block text-sm font-medium">{label}</span>
      <span className="mt-1 block text-xs leading-5 text-muted-foreground">{detail}</span>
    </span>
    <Switch aria-label={label} checked={checked} onCheckedChange={onChange}/>
  </label>
}
