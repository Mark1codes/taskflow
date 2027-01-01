"use client"

import type React from "react"
import Link from "next/link"
import supabase from "@/utils/supabase"
import { passwordError } from "@/utils/password-validation"
import { useState } from "react"
import { BrandLogo } from "@/components/layout/brand-logo"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { ArrowLeft, ArrowUpRight, Check, Eye, EyeOff, Lock, Mail, User } from "lucide-react"

interface SignUpPageProps { onSignUp: (userData: any) => void; onLogin: () => void; onBack: () => void }

{/* TODO: Google OAuth — re-enable when Google provider is configured in Supabase
function GoogleIcon() {
  return <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"/><path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z"/><path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
}
*/}
export function SignUpPage({ onSignUp, onLogin, onBack }: SignUpPageProps) {
  const [formData, setFormData] = useState({ name: "", email: "", password: "", confirmPassword: "" })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [acceptedPolicies, setAcceptedPolicies] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [confirmationSent, setConfirmationSent] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setConfirmationSent(false)
    if (!acceptedPolicies) {
      setError("Please agree to the Terms of Service and Privacy Policy to continue.")
      return
    }
    setIsLoading(true)
    setError("")
    if (formData.password !== formData.confirmPassword) { setError("Passwords don't match"); setIsLoading(false); return }
    const validationError = passwordError(formData.password)
    if (validationError) { setError(validationError); setIsLoading(false); return }
    try {
      const { data, error: authError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          data: {
            full_name: formData.name,
            policies_accepted: acceptedPolicies,
            terms_version: "2026-08-09",
            privacy_version: "2026-08-09",
          },
        },
      })
      if (authError) { setError(authError.message); setIsLoading(false); return }
      if (data.user && !data.session) {
        setConfirmationSent(true)
      } else if (data.session && data.user) {
        const { error: insertError } = await supabase.from("users").insert({ id: data.user.id, full_name: formData.name })
        if (insertError && !insertError.message.includes("duplicate key")) { setError("Failed to create user profile: " + insertError.message); setIsLoading(false); return }
        onSignUp({ id: data.user.id, name: formData.name, email: data.user.email || "", avatar: data.user.user_metadata?.avatar_url || "" })
      }
    } catch (err: any) { setError("An unexpected error occurred: " + err.message) }
    setIsLoading(false)
  }

  {/* TODO: Google OAuth handler — re-enable when Google provider is configured in Supabase
  const handleGoogleSignIn = async () => {
    setIsLoading(true); setError("")
    try { const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${window.location.origin}/auth/callback` } }); if (error) setError(error.message) }
    catch (err: any) { setError("Google sign-in failed: " + err.message) }
    setIsLoading(false)
  }
  */}

  const handleChange = (field: string, value: string) => { setFormData(prev => ({ ...prev, [field]: value })); if (error) setError("") }
  const fieldClass = "h-11 rounded-md border-slate-200 bg-white pl-10 text-sm shadow-sm focus-visible:border-blue-500 focus-visible:ring-2 focus-visible:ring-blue-500/15"

  return (
    <div className="min-h-screen bg-slate-50">
      <main className="flex min-h-screen items-center justify-center overflow-y-auto px-5 py-8 sm:px-10">
        <div className="w-full max-w-[476px] rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
          <div className="mb-9 flex items-center justify-between"><button onClick={onBack} className="group flex items-center gap-2 text-sm text-slate-500 transition-colors hover:text-slate-950"><ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" /> Back to home</button><BrandLogo className="w-[110px]" /></div>
          <div className="mb-8"><h1 className="text-3xl font-semibold tracking-[-0.03em] text-slate-950">Create your workspace.</h1><p className="mt-3 text-sm leading-6 text-slate-500">A clear starting point for your most important work.</p></div>
          {confirmationSent && <p role="status" className="mb-5 text-sm">Check your email to confirm your account, then sign in.</p>}
          {error && <Alert variant="destructive" className="mb-5"><AlertDescription>{error}</AlertDescription></Alert>}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2"><Label htmlFor="name" className="text-sm font-medium text-slate-800">Full name</Label><div className="relative"><User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><Input id="name" type="text" placeholder="Jane Smith" value={formData.name} onChange={e => handleChange("name", e.target.value)} className={fieldClass} required /></div></div>
            <div className="space-y-2"><Label htmlFor="email" className="text-sm font-medium text-slate-800">Work email</Label><div className="relative"><Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><Input id="email" type="email" placeholder="name@example.com" value={formData.email} onChange={e => handleChange("email", e.target.value)} className={fieldClass} required /></div></div>
            <div className="space-y-2"><Label htmlFor="password" className="text-sm font-medium text-slate-800">Password</Label><div className="relative"><Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><Input id="password" type={showPassword ? "text" : "password"} placeholder="Min 8 chars, A-z, 0-9, !@#" value={formData.password} onChange={e => handleChange("password", e.target.value)} className={`${fieldClass} pr-10`} required /><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700">{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div>
              {formData.password && <div className="flex gap-1 pt-1">
                {[formData.password.length >= 8, /[A-Z]/.test(formData.password), /[a-z]/.test(formData.password), /[0-9]/.test(formData.password), /[^A-Za-z0-9]/.test(formData.password)].map((met, i) => (
                  <div key={i} className={`h-1 flex-1 rounded-full transition-colors ${met ? "bg-emerald-500" : "bg-slate-200"}`} />
                ))}
              </div>}
            </div>
            <div className="space-y-2"><Label htmlFor="confirm" className="text-sm font-medium text-slate-800">Confirm password</Label><div className="relative"><Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><Input id="confirm" type={showConfirm ? "text" : "password"} placeholder="Repeat your password" value={formData.confirmPassword} onChange={e => handleChange("confirmPassword", e.target.value)} className={`${fieldClass} pr-10`} required /><button type="button" aria-label={showConfirm ? "Hide password" : "Show password"} onClick={() => setShowConfirm(!showConfirm)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700">{showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div></div>
            <div className="flex items-start gap-2.5 py-1">
              <input id="accept-policies" type="checkbox" required checked={acceptedPolicies}
                disabled={isLoading} onChange={event => setAcceptedPolicies(event.target.checked)}
                className="mt-0.5 size-4 shrink-0 cursor-pointer accent-neutral-900 focus-visible:outline-offset-2" />
              <label htmlFor="accept-policies" className="cursor-pointer text-sm leading-5 text-neutral-600">
                I agree to the <Link href="/terms" target="_blank" rel="noopener noreferrer" className="font-medium text-neutral-900 underline underline-offset-2">Terms of Service</Link> and <Link href="/privacy" target="_blank" rel="noopener noreferrer" className="font-medium text-neutral-900 underline underline-offset-2">Privacy Policy</Link>.
              </label>
            </div>
            <Button type="submit" className="mt-2 h-12 w-full rounded-md bg-blue-600 text-sm font-medium text-white shadow-sm hover:bg-blue-700" disabled={isLoading || !acceptedPolicies}>{isLoading ? <span className="flex items-center gap-2"><span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />Creating account…</span> : <span className="flex items-center justify-center gap-2">Create workspace <ArrowUpRight className="h-4 w-4" /></span>}</Button>
          </form>
          {/* TODO: Google OAuth UI — re-enable when Google provider is configured in Supabase
          <div className="relative my-7"><div className="absolute inset-0 flex items-center"><Separator /></div><div className="relative flex justify-center"><span className="bg-slate-50 px-3 font-mono text-xs text-slate-500">or continue with</span></div></div>
          <Button variant="outline" className="h-12 w-full rounded-md border-slate-200 bg-white text-sm font-medium text-slate-700 shadow-sm hover:border-slate-300 hover:text-slate-950" onClick={handleGoogleSignIn} disabled={isLoading}><GoogleIcon /> <span className="ml-2">Google</span></Button>
          */}
          <p className="mt-8 text-center text-sm text-slate-500">Already have a workspace? <button onClick={onLogin} className="font-medium text-blue-600 hover:text-blue-700">Sign in</button></p>
          <div className="mt-5 flex items-center justify-center gap-2 text-xs text-slate-500"><Check className="h-3.5 w-3.5 text-emerald-500" /> No payment required</div>
        </div>
      </main>
    </div>
  )
}
