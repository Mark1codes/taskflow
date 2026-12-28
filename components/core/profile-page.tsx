"use client"

import type React from "react"
import supabase from '@/utils/supabase'
import { passwordError } from "@/utils/password-validation"
import { AVATAR_BUCKET, getAvatarDisplayUrl } from "@/utils/avatar"
import { useState, useEffect, useCallback, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { PreferenceRow, useWorkspacePreferences } from "./workspace-preferences"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { User, Mail, MapPin, Camera, Eye, EyeOff, Shield, Bell, Globe, Loader2 } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface ProfilePageProps {
  user: any
  onUpdateUser: (userData: any) => void
}

export function ProfilePage({ user, onUpdateUser }: ProfilePageProps) {
  const [activeTab, setActiveTab] = useState("profile")
  const [profileData, setProfileData] = useState({
    name: user.name || "",
    email: user.email || "",
    phone: "",
    location: "",
    bio: "",
    website: "",
  })

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  })

  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  })

  const {preferences, setPreferences, savePreferences} = useWorkspacePreferences(user.id, user.name)

  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState("")
  const [messageType, setMessageType] = useState<"success" | "error">("success")
  const [isAvatarUploading, setIsAvatarUploading] = useState(false)
  const [avatarSrc, setAvatarSrc] = useState(user.avatar || "")
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Load user profile data on component mount
  useEffect(() => {
    // The authenticated user already contains the core profile fields. Render those
    // immediately and hydrate optional profile fields without blocking navigation.
    void loadProfileData()
  }, [user.id])

  useEffect(() => {
    setAvatarSrc(user.avatar || "")
  }, [user.avatar])

  const loadProfileData = async () => {
    try {
      const { data: profileInfo, error: profileError } = await supabase
        .from('profile')
        .select('phone_number, bio, location, website')
        .eq('user_id', user.id)
        .maybeSingle()

      if (profileError && profileError.code !== 'PGRST116') {
        console.error('Error loading profile data:', profileError)
      }

      // Optional fields arrive after the page is already usable.
      setProfileData(prev => ({
        ...prev,
        phone: profileInfo?.phone_number || "",
        bio: profileInfo?.bio || "",
        location: profileInfo?.location || "",
        website: profileInfo?.website || "",
      }))
    } catch (error) {
      console.error('Error loading profile:', error)
      setMessage("Failed to load profile data")
      setMessageType("error")
    }
  }

  const clearMessage = useCallback(() => {
    setTimeout(() => {
      setMessage("")
    }, 5000)
  }, [])

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isLoading) return

    setIsLoading(true)
    setMessage("Saving profile...")
    setMessageType("success")

    try {
      const now = new Date().toISOString()
      const userUpdate = {
        full_name: profileData.name.trim(),
        updated_at: now,
      }
      const profileUpdate = {
        phone_number: profileData.phone.trim(),
        bio: profileData.bio.trim(),
        location: profileData.location.trim(),
        website: profileData.website.trim(),
        updated_at: now,
      }

      const authRequest = profileData.email.trim() !== user.email
        ? supabase.auth.updateUser({ email: profileData.email.trim() })
        : Promise.resolve({ error: null })

      const [userResult, profileResult, authResult] = await Promise.all([
        supabase.from("users").update(userUpdate).eq("id", user.id),
        supabase.from("profile").update(profileUpdate).eq("user_id", user.id),
        authRequest,
      ])

      if (userResult.error) throw userResult.error
      if (profileResult.error) throw profileResult.error
      if (authResult.error) throw authResult.error

      onUpdateUser({ ...user, name: profileData.name.trim(), email: profileData.email.trim() })
      setMessage("Profile updated successfully!")
      clearMessage()
    } catch (error: any) {
      console.error("Error updating profile:", error)
      setMessage("Failed to save profile: " + (error.message || "Please try again."))
      setMessageType("error")
      clearMessage()
    } finally {
      setIsLoading(false)
    }
  }

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isLoading) return
    setMessage("")
    const { currentPassword, newPassword, confirmPassword } = passwordData
    const fail = (reason: string) => {
      setMessage(reason)
      setMessageType("error")
    }
    if (!currentPassword) return fail("Enter your current password.")
    if (newPassword !== confirmPassword) return fail("New passwords don't match.")
    if (newPassword === currentPassword) return fail("Choose a different password.")
    const validationError = passwordError(newPassword)
    if (validationError) return fail(validationError)

    setIsLoading(true)
    try {
      // Verify against the signed-in account even if server-side checks are optional.
      const { data: { user: account }, error: sessionError } = await supabase.auth.getUser()
      if (sessionError || !account?.email || account.id !== user.id) {
        return fail("Please sign in again before changing your password.")
      }
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: account.email,
        password: currentPassword,
      })
      if (authError || data.user?.id !== account.id) {
        return fail(authError?.code === "invalid_credentials"
          ? "Your current password is incorrect."
          : authError?.message || "Could not verify your account. Please sign in again.")
      }
      const { error } = await supabase.auth.updateUser({
        current_password: currentPassword,
        password: newPassword,
      })
      if (error) return fail(error.message)

      setMessage("Password updated successfully!")
      setMessageType("success")
      setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" })
      setShowPasswords({ current: false, new: false, confirm: false })
      clearMessage()
    } catch {
      fail("Could not update your password. Check your connection and try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const handlePreferencesSubmit = () => {
    const saved = savePreferences()
    setMessage(saved ? "Preferences saved on this browser." : "Could not save your preferences.")
    setMessageType(saved ? "success" : "error")
    clearMessage()
  }

  const withTimeout = async <T,>(promise: Promise<T>, timeoutMs: number, timeoutMessage: string): Promise<T> => {
    let timeoutId: ReturnType<typeof setTimeout> | undefined
    const timeout = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(() => reject(new Error(timeoutMessage)), timeoutMs)
    })

    try {
      return await Promise.race([promise, timeout])
    } finally {
      if (timeoutId) clearTimeout(timeoutId)
    }
  }

  const optimizeAvatar = (file: File): Promise<File> =>
    new Promise((resolve) => {
      const sourceUrl = URL.createObjectURL(file)
      const image = new Image()
      image.onload = () => {
        const scale = Math.min(1, 320 / Math.max(image.width, image.height))
        const canvas = document.createElement("canvas")
        canvas.width = Math.max(1, Math.round(image.width * scale))
        canvas.height = Math.max(1, Math.round(image.height * scale))
        const context = canvas.getContext("2d")
        context?.drawImage(image, 0, 0, canvas.width, canvas.height)
        canvas.toBlob((blob) => {
          URL.revokeObjectURL(sourceUrl)
          resolve(blob ? new File([blob], "avatar.webp", { type: "image/webp" }) : file)
        }, "image/webp", 0.72)
      }
      image.onerror = () => {
        URL.revokeObjectURL(sourceUrl)
        resolve(file)
      }
      image.src = sourceUrl
    })
  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith("image/")) {
      setMessage("Please choose an image file.")
      setMessageType("error")
      clearMessage()
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setMessage("Please choose an image smaller than 10MB.")
      setMessageType("error")
      clearMessage()
      event.target.value = ""
      return
    }

    const previousAvatar = user.avatar || ""
    const localPreview = URL.createObjectURL(file)
    setIsAvatarUploading(true)
    setAvatarSrc(localPreview)
    onUpdateUser({ ...user, avatar: localPreview })
    setMessage("Processing image...")
    setMessageType("success")

    try {
      const avatarFile = await withTimeout(
        optimizeAvatar(file),
        8000,
        "The image took too long to prepare. Please try a smaller picture."
      )
      const filePath = user.id + "/" + Date.now() + "-" + avatarFile.name.replace(/[^a-zA-Z0-9._-]/g, "-")
      setMessage("Uploading...")
      const { error: uploadError } = await supabase.storage.from(AVATAR_BUCKET).upload(filePath, avatarFile, {
        upsert: true,
        cacheControl: "31536000",
        contentType: avatarFile.type,
      })
      if (uploadError) {
        throw new Error(
          uploadError.message.includes("bucket")
            ? "The avatars bucket was not found. Create a Supabase Storage bucket named avatars."
            : uploadError.message.includes("policy") || uploadError.message.includes("row-level security")
              ? "Supabase blocked the upload. Check the avatars bucket policies for authenticated users."
              : uploadError.message
        )
      }

      const { data } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(filePath)
      if (!data.publicUrl) {
        throw new Error("Supabase did not return an avatar URL.")
      }

      const displayUrl = await getAvatarDisplayUrl(supabase, filePath, data.publicUrl)
      const displayCheck = await fetch(displayUrl, { method: "GET", cache: "no-store" })
      if (!displayCheck.ok) {
        throw new Error(
          "The image uploaded, but the browser cannot read it. Add a select/read policy for authenticated users on the avatars bucket."
        )
      }

      const { error: userError } = await supabase.auth.updateUser({
        data: { avatar_url: data.publicUrl, avatar_path: filePath },
      })
      if (userError) throw new Error(userError.message)
      
      // Also update the public users table so the new avatar reflects in task lists and kanban boards
      await supabase.from("users").update({ avatar_url: data.publicUrl }).eq("id", user.id)

      setAvatarSrc(displayUrl)
      onUpdateUser({ ...user, avatar: displayUrl })
      setMessage("Profile picture updated!")
      clearMessage()
    } catch (error: any) {
      console.error("Error uploading profile picture:", error)
      setAvatarSrc(previousAvatar)
      onUpdateUser({ ...user, avatar: previousAvatar })
      setMessage("Profile picture was not saved: " + (error.message || "Please check your avatars bucket setup."))
      setMessageType("error")
      clearMessage()
    } finally {
      setIsAvatarUploading(false)
      URL.revokeObjectURL(localPreview)
      event.target.value = ""
    }
  }

  const tabs = [
    { id: "profile", label: "Profile", icon: User },
    { id: "security", label: "Security", icon: Shield },
    { id: "preferences", label: "Preferences", icon: Bell },
  ]

  const initials = user.name.trim().split(/\s+/).slice(0,2).map((word:string)=>word[0]).join("").toUpperCase()
  const fields = [
    ["name","Full name","text","Your name"],
    ["email","Email address","email","Your email"],
    ["phone","Phone number","tel","Add a phone number"],
    ["location","Location","text","City, country"],
    ["website","Website","url","https://example.com"],
  ] as const

  return (
    <div className="studio-page">
      <div className="mx-auto max-w-5xl">
        <h1>Profile</h1>
        <div role="group" aria-label="Profile sections" className="mt-5 flex gap-4 border-b sm:gap-7">
          {tabs.map(({id, label, icon:Icon})=>(
            <button key={id} aria-pressed={activeTab===id} onClick={()=>setActiveTab(id)}
              className="-mb-px flex items-center gap-2 border-b-2 border-transparent py-3 text-sm font-medium text-muted-foreground hover:text-foreground aria-pressed:border-foreground aria-pressed:text-foreground">
              <Icon className="hidden size-4 sm:block"/>{label}
            </button>
          ))}
        </div>

        {message && <Alert variant={messageType==="error"?"destructive":"default"} className="mt-5">
          <AlertDescription>{message}</AlertDescription>
        </Alert>}

        <div className="grid items-start gap-7 py-7 lg:grid-cols-[minmax(220px,29%)_minmax(0,1fr)] lg:gap-10">
          <aside className="min-w-0 overflow-hidden rounded-xl border bg-card">
            <svg viewBox="0 0 320 110" preserveAspectRatio="xMidYMid slice" className="h-20 w-full lg:h-28" aria-hidden="true">
              <rect width="320" height="110" fill="#e8f3ed"/>
              <circle cx="240" cy="38" r="19" fill="#fff8d8"/>
              <path d="M0 60Q54 22 131 59T320 38V110H0Z" fill="#c2dece"/>
              <path d="M0 75Q65 118 156 76T320 65V110H0Z" fill="#88b8a1"/>
              <path d="M0 96Q80 50 184 88T320 77V110H0Z" fill="#367961"/>
              <g fill="#225a48">
                {[ [183,73,26],[199,70,38],[214,69,21],[283,99,34],[301,95,48] ].map(([x,y,h])=>
                  <path key={x} d={"M"+x+" "+(y-h)+"l"+h/4+" "+h+"h-"+h/2+"Z"}/>)}
              </g>
              <path d="M101 27q5-1 8 4 3-6 8-6m12 13q4-1 6 3 2-4 6-4" stroke="#275947" strokeLinecap="round" fill="none"/>
            </svg>
            <div className="px-5 pb-5">
              <div className="relative -mt-9 mb-4 w-fit">
                <Avatar className="size-[76px] border-4 border-card">
                  <AvatarImage key={avatarSrc} src={avatarSrc || undefined} alt={user.name} referrerPolicy="no-referrer" className="object-cover"/>
                  <AvatarFallback className="bg-[#e6f1ea] text-xl font-semibold text-emerald-950">{initials || "?"}</AvatarFallback>
                </Avatar>
                <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={handleAvatarUpload}/>
                <button type="button" className="absolute bottom-0 right-0 grid size-7 place-items-center rounded-full border bg-card shadow-sm hover:bg-muted" disabled={isAvatarUploading}
                  onClick={()=>fileInputRef.current?.click()} aria-label="Upload profile picture" title="Upload profile picture">
                  {isAvatarUploading ? <Loader2 className="size-4 animate-spin"/> : <Camera size={14}/>}
                </button>
              </div>
              <div className="[overflow-wrap:anywhere]">
                <h2 className="text-xl">{profileData.name || user.name}</h2>
                {profileData.bio && <p className="mt-2 line-clamp-4 whitespace-pre-wrap text-sm leading-6">{profileData.bio}</p>}
                <div className="mt-4 space-y-3 border-t pt-4 text-xs leading-5 text-muted-foreground">
                  <p className="flex items-start gap-2"><Mail className="mt-0.5 size-4 shrink-0"/>{profileData.email || user.email}</p>
                  {profileData.location && <p className="flex items-start gap-2"><MapPin className="mt-0.5 size-4 shrink-0"/>{profileData.location}</p>}
                  {profileData.website && <p className="flex items-start gap-2"><Globe className="mt-0.5 size-4 shrink-0"/>{profileData.website}</p>}
                </div>
              </div>
            </div>
          </aside>

          <div className="min-w-0">
            {activeTab==="profile" && (
              <form onSubmit={handleProfileSubmit} className="space-y-6">
                <h2 className="text-xl">Personal information</h2>
                <div className="grid gap-5 sm:grid-cols-2">
                  {fields.map(([key,label,type,placeholder])=>(
                    <div className={key==="website"?"space-y-2 sm:col-span-2":"space-y-2"} key={key}>
                      <Label htmlFor={key}>{label}</Label>
                      <Input id={key} type={type} placeholder={placeholder} value={profileData[key]}
                        required={key==="name" || key==="email"}
                        onChange={e=>setProfileData(prev=>({...prev,[key]:e.target.value}))}/>
                    </div>
                  ))}
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="bio">Bio</Label>
                    <textarea id="bio" value={profileData.bio} onChange={e=>setProfileData(prev=>({...prev,bio:e.target.value}))}
                      className="block min-h-28 w-full resize-y rounded-md border border-input bg-background p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      placeholder="What do you work on?"/>
                  </div>
                </div>
                <div className="flex justify-end border-t pt-5">
                  <Button type="submit" disabled={isLoading}>{isLoading?"Saving...":"Save changes"}</Button>
                </div>
              </form>
            )}
            {activeTab==="security" && (
              <section>
                <form onSubmit={handlePasswordSubmit} className="space-y-5">
                  <h2 className="text-xl">Change password</h2>
                  {([
                    ["currentPassword","current","Current password"],
                    ["newPassword","new","New password"],
                    ["confirmPassword","confirm","Confirm new password"],
                  ] as const).map(([field,key,label])=>(
                    <div key={field} className="space-y-2">
                      <Label htmlFor={field}>{label}</Label>
                      <div className="relative">
                        <Input id={field} required disabled={isLoading} type={showPasswords[key]?"text":"password"} className="pr-12"
                          aria-describedby={key==="new" ? "password-rules" : undefined}
                          autoComplete={key==="current"?"current-password":"new-password"}
                          value={passwordData[field]} onChange={e=>setPasswordData(prev=>({...prev,[field]:e.target.value}))}/>
                        <button type="button" aria-label={(showPasswords[key]?"Hide ":"Show ")+label.toLowerCase()}
                          className="absolute inset-y-0 right-0 grid w-10 place-items-center text-muted-foreground hover:text-foreground"
                          onClick={()=>setShowPasswords(prev=>({...prev,[key]:!prev[key]}))}>
                          {showPasswords[key]?<EyeOff size={16}/>:<Eye size={16}/>}
                        </button>
                      </div>
                      {key==="new" && <p id="password-rules" className="text-xs text-muted-foreground">
                        Use at least 8 characters, including uppercase and lowercase letters, a number and a symbol.
                      </p>}
                    </div>
                  ))}
                  <div className="flex justify-end"><Button type="submit" disabled={isLoading}>{isLoading?"Updating...":"Update password"}</Button></div>
                </form>
              </section>
            )}
            {activeTab==="preferences" && (
              <div className="space-y-6">
                {([
                  ["Notifications",[
                    ["emailNotifications","Email notifications","Task updates by email"],
                    ["pushNotifications","Push notifications","Updates on your device"],
                    ["weeklyReports","Weekly summary","A weekly overview of your progress"],
                  ]],
                  ["Display",[
                    ["compactMode","Compact mode","Show more content in less space"],
                    ["showCompleted","Show completed tasks","Include finished work in task lists"],
                  ]],
                ] as const).map(([title,items])=>(
                  <section key={title}>
                    <h2 className="mb-5 text-xl">{title}</h2>
                    <div className="divide-y">
                      {items.map(([field,label,detail])=>
                        <PreferenceRow key={field} label={label} detail={detail} checked={preferences[field]}
                          onChange={value=>setPreferences(prev=>({...prev,[field]:value}))}/>)}
                    </div>
                  </section>
                ))}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-5">
                  <p className="text-xs text-muted-foreground">Saved on this browser</p>
                  <Button onClick={handlePreferencesSubmit} disabled={isLoading}>Save preferences</Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
