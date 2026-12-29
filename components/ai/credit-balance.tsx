"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Clock3, Coins } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import supabase from "@/utils/supabase"

type Feature = "assistant" | "suggestions"

type AssistantQuota = { limit: number; remaining: number; resetAt: string | null }

export function CreditBalance({ quota, feature }: { quota: AssistantQuota | null; feature: Feature }) {
  const suggestions = feature === "suggestions"
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-emerald-900/10 bg-[#f1f8f4] px-3 text-xs font-medium text-emerald-900 hover:bg-emerald-100 focus-visible:ring-2 focus-visible:ring-emerald-700">
          <Coins size={15} aria-hidden="true"/>
          <span aria-live="polite" className="tabular-nums">
            {quota ? quota.remaining + (quota.remaining === 1 ? " credit" : " credits") : "Credits"}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="w-72 max-w-[90vw] space-y-3 rounded-xl p-4 text-sm">
        <div className="flex items-center justify-between">
          <strong className="font-semibold">{suggestions ? "Smart Suggestions" : "Assistant"} credits</strong>
          {quota?.limit && <span className="tabular-nums text-muted-foreground">{quota.remaining} of {quota.limit}</span>}
        </div>
        {quota?.limit && <div className="flex gap-1" aria-hidden="true">
          {Array.from({length: quota.limit}, (_, i) => (
            <span key={i} className={"h-1.5 flex-1 rounded-full " + (i < quota.remaining ? "bg-emerald-600" : "bg-muted")}/>
          ))}
        </div>}
        <p className="text-xs leading-5 text-muted-foreground">
          {suggestions ? "Each analysis uses 1 credit. Assistant replies have a separate balance." : "Each reply uses 1 credit. Smart Suggestions has a separate balance."}
        </p>
        <div className="flex items-center gap-2 border-t pt-3 text-xs">
          <Clock3 size={14} aria-hidden="true"/>
          {quota?.resetAt ? <time dateTime={quota.resetAt}>Refills {new Date(quota.resetAt).toLocaleString(undefined, {
            month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
          })}</time> : quota ? "Refills 24 hours after first use." : "Balance currently unavailable."}
        </div>
      </PopoverContent>
    </Popover>
  )
}

export function useCredits(feature: Feature, userId?: string) {
  const request = useRef(0)
  const [quota, updateQuota] = useState<AssistantQuota | null>(null)
  const exhausted = quota?.remaining === 0
  const setQuota = (next: AssistantQuota) => {
    request.current++
    updateQuota(next)
  }
  const refreshQuota = useCallback(async () => {
    const id = ++request.current
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) return
      const response = await fetch("/api/ai-chat?feature=" + feature, {
        headers: { Authorization: "Bearer " + session.access_token }, cache: "no-store",
      })
      const next = response.ok ? (await response.json()).quota : null
      if (id === request.current) updateQuota(next)
    } catch {
      if (id === request.current) updateQuota(null)
    }
  }, [feature])

  useEffect(() => {
    void refreshQuota()
    window.addEventListener("focus", refreshQuota)
    return () => window.removeEventListener("focus", refreshQuota)
  }, [refreshQuota, userId])

  useEffect(() => {
    if (!quota?.resetAt) return
    const delay = Math.max(1000, Date.parse(quota.resetAt) - Date.now() + 500)
    const timer = window.setTimeout(refreshQuota, delay)
    return () => window.clearTimeout(timer)
  }, [quota, refreshQuota])
  return { quota, setQuota, exhausted, refreshQuota }
}
