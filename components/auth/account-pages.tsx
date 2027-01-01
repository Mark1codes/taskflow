"use client"

import { useRouter } from "next/navigation"
import supabase from "@/utils/supabase"
import { ForgotPasswordPage } from "./forgot-password-page"
import { LoginPage } from "./login-page"
import { ResetPasswordPage } from "./reset-password-page"
import { SignUpPage } from "./signup-page"

export function Login() {
  const router = useRouter()
  return <LoginPage onLogin={() => router.replace("/dashboard")}
    onSignUp={() => router.push("/signup")} onBack={() => router.push("/")}
    onForgotPassword={() => router.push("/forgot-password")} />
}

export function Signup() {
  const router = useRouter()
  return <SignUpPage onSignUp={() => router.replace("/dashboard")}
    onLogin={() => router.push("/login")} onBack={() => router.push("/")} />
}

export function Forgot() {
  const router = useRouter()
  return <ForgotPasswordPage onBack={() => router.push("/login")} />
}

export function Reset() {
  const router = useRouter()
  return <ResetPasswordPage onSuccess={async () => {
    await supabase.auth.signOut({ scope: "local" })
    router.replace("/login")
  }} />
}
