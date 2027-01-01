"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import supabase from "@/utils/supabase"

// Supabase consumes the fragment while initializing its browser session.
let recoveryLink = typeof window !== "undefined" &&
  [window.location.search, window.location.hash].some(part => new URLSearchParams(part.slice(1)).get("type") === "recovery")

export function SessionRedirect() {
  const router = useRouter()
  useEffect(() => {
    let active = true
    const url = new URL(window.location.href)
    const callback = url.pathname === "/auth/callback"
    const replace = (path: string) => {
      if (active) router.replace(path)
    }
    const { data } = supabase.auth.onAuthStateChange(event => {
      if (event === "PASSWORD_RECOVERY") {
        recoveryLink = false
        replace("/reset-password")
        active = false
      } else if (event === "SIGNED_IN" && !recoveryLink) {
        replace("/dashboard")
      }
    })
    async function resume() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!active) return
      if (recoveryLink) {
        recoveryLink = false
        replace(session ? "/reset-password" : "/forgot-password")
        return
      }
      if (session) {
        const hash = /^#(dashboard|inbox|add-task|tasks|shared-tasks|calendar|kanban|activity|invitations|settings|profile|ai-assistant|smart-suggestions)$/.test(url.hash) ? url.hash : ""
        return replace("/dashboard" + hash)
      }
      if (callback) {
        const code = url.searchParams.get("code")
        const result = code && await supabase.auth.exchangeCodeForSession(code)
        return replace(result && result.data.session ? "/dashboard" : "/login")
      }
      if (url.searchParams.get("action") === "signup") replace("/signup")
    }
    resume().catch(() => { if (callback) replace("/login") })
    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [router])
  return null
}
