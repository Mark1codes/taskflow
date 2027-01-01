"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import type { User } from "@supabase/supabase-js"
import dynamic from "next/dynamic"
import supabase from "@/utils/supabase"
import { getAvatarDisplayUrl } from "@/utils/avatar"
import { BrandLogo } from "@/components/layout/brand-logo"

const TaskManagerApp = dynamic(() => import("@/components/core/task-manager-app").then(m => m.TaskManagerApp), {
  ssr: false, loading: WorkspaceLoader,
})

function WorkspaceLoader() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center gap-8">
        <BrandLogo className="w-[144px]" />

        {/* Animated progress bar */}
        <div className="w-48 h-0.5 bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-500 rounded-full"
            style={{
              animation: "taskflow-load 1.4s ease-in-out infinite",
            }}
          />
        </div>

        {/* Pulsing dots */}
        <div className="flex items-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-1.5 w-1.5 rounded-full bg-blue-400"
              style={{ animation: `taskflow-dot 1.2s ease-in-out ${i * 0.2}s infinite` }}
            />
          ))}
        </div>

        <style>{`
          @keyframes taskflow-load {
            0% { transform: translateX(-100%); width: 40%; }
            50% { width: 60%; }
            100% { transform: translateX(300%); width: 40%; }
          }
          @keyframes taskflow-dot {
            0%, 80%, 100% { opacity: 0.2; transform: scale(0.8); }
            40% { opacity: 1; transform: scale(1.2); }
          }
        `}</style>
      </div>
    </div>
  )
}

const createUserData = async (authUser: User) => {
  try {
    const { data: profileData, error: profileError } = await supabase
      .from('users')
      .select('full_name')
      .eq('id', authUser.id)
      .single()

    if (profileError && profileError.code === 'PGRST116') {
      const { error: insertError } = await supabase
        .from('users')
        .insert({
          id: authUser.id,
          full_name: authUser.user_metadata?.full_name || authUser.email?.split("@")[0] || "User",
        })

      if (insertError) {
        console.error("Failed to create user record:", insertError)
      }
    }

    const avatar = await getAvatarDisplayUrl(
      supabase,
      authUser.user_metadata?.avatar_path,
      authUser.user_metadata?.avatar_url || ""
    )

    return {
      id: authUser.id,
      name: profileData?.full_name || authUser.user_metadata?.full_name || authUser.email?.split("@")[0] || "User",
      email: authUser.email || "",
      avatar,
    }
  } catch (error) {
    console.error("Error creating user data:", error)
    const avatar = await getAvatarDisplayUrl(
      supabase,
      authUser.user_metadata?.avatar_path,
      authUser.user_metadata?.avatar_url || ""
    )

    return {
      id: authUser.id,
      name: authUser.user_metadata?.full_name || authUser.email?.split("@")[0] || "User",
      email: authUser.email || "",
      avatar,
    }
  }
}

export function Workspace() {
  const router = useRouter()
  const [user, setUser] = useState<Awaited<ReturnType<typeof createUserData>> | null>(null)

  useEffect(() => {
    let active = true
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || event === "PASSWORD_RECOVERY") {
        active = false
        router.replace(event === "SIGNED_OUT" ? "/login" : "/reset-password")
      } else if (event === "SIGNED_IN" && user && session?.user.id !== user.id) {
        window.location.reload()
      }
    })
    if (!user) {
      supabase.auth.getSession().then(async ({ data: { session } }) => {
        if (!active) return
        if (!session) return router.replace("/login")
        const profile = await createUserData(session.user)
        if (active) setUser(profile)
      }).catch(() => { if (active) router.replace("/login") })
    }
    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [router, user])

  if (!user) return <WorkspaceLoader />
  return <TaskManagerApp user={user} onLogout={async () => {
    const { error } = await supabase.auth.signOut()
    if (error) {
      const { error: localError } = await supabase.auth.signOut({ scope: "local" })
      if (localError) throw localError
    }
  }} />
}
