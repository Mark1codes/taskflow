"use client"

import type React from "react"
import { useState } from "react"
import supabase from "@/utils/supabase"
import { BrandLogo } from "@/components/layout/brand-logo"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { ArrowLeft, Mail, CheckCircle2 } from "lucide-react"

interface ForgotPasswordPageProps {
  onBack: () => void
}

export function ForgotPasswordPage({ onBack }: ForgotPasswordPageProps) {
  const [email, setEmail] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError("")
    
    try {
      const { error: authError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin
      })
      
      if (authError) {
        setError(authError.message)
      } else {
        setSuccess(true)
      }
    } catch (err: any) {
      setError("An unexpected error occurred: " + err.message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <main className="flex min-h-screen items-center justify-center px-5 py-8 sm:px-10">
        <div className="w-full max-w-[476px] rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
          <div className="mb-9 flex items-center justify-between">
            <button onClick={onBack} className="group flex items-center gap-2 text-sm text-slate-500 transition-colors hover:text-slate-950">
              <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" /> Back to login
            </button>
            <BrandLogo className="w-[110px]" />
          </div>
          
          <div className="mb-9">
            <h1 className="text-3xl font-semibold tracking-[-0.03em] text-slate-950">Forgot password?</h1>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              Enter your email address and we'll send you a link to reset your password.
            </p>
          </div>

          {error && <Alert variant="destructive" className="mb-5"><AlertDescription>{error}</AlertDescription></Alert>}
          
          {success ? (
            <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-6 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100">
                <CheckCircle2 className="h-6 w-6 text-emerald-600" />
              </div>
              <h3 className="mb-2 font-semibold text-emerald-900">Check your email</h3>
              <p className="text-sm text-emerald-700">
                We've sent a password reset link to <strong>{email}</strong>. Please check your inbox and spam folder.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium text-slate-800">
                  Email address
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input 
                    id="email" 
                    type="email" 
                    placeholder="name@example.com" 
                    value={email} 
                    onChange={e => {setEmail(e.target.value); setError("")}} 
                    className="h-12 rounded-md border-slate-200 bg-white pl-10 text-sm shadow-sm focus-visible:border-blue-500 focus-visible:ring-2 focus-visible:ring-blue-500/15" 
                    required 
                  />
                </div>
              </div>
              
              <Button type="submit" className="h-12 w-full rounded-md bg-blue-600 text-sm font-medium text-white shadow-sm hover:bg-blue-700" disabled={isLoading || !email}>
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Sending link…
                  </span>
                ) : (
                  "Send reset link"
                )}
              </Button>
            </form>
          )}
        </div>
      </main>
    </div>
  )
}
