"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { StudioArt } from "../core/studio-art"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Bot, SendHorizontal, Sparkles, Loader2, AlertCircle, Plus,
  Trash2, History, Paperclip, FileText, MessageSquare
} from "lucide-react"
import supabase from "@/utils/supabase"

interface Task {
  id: string
  title: string
  status: string
  priority: string
  due_date?: string
  assignee?: string
  category?: string
  description?: string
  completion_note?: string
}

interface AIAssistantProps {
  tasks?: Task[]
  user?: { id: string; name: string; email: string } | null
  onTaskCreated?: (task: any) => void
  persistedSessionId?: string | null
  onSessionChange?: (id: string | null) => void
}

interface Session {
  id: string
  title: string
  created_at: string
  updated_at: string
}

interface Message {
  id: string
  type: "ai" | "user"
  content: string
  created_at: string
}

function cleanAIText(text: string) {
  return text
    .replace(/TASK_CREATE:\{[\s\S]*?\}\s*$/, '')
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/__(.*?)__/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .trim()
}

function parseTaskCreate(text: string): Record<string, string> | null {
  const match = text.match(/TASK_CREATE:(\{[\s\S]*?\})\s*$/)
  if (!match) return null
  try {
    return JSON.parse(match[1])
  } catch {
    return null
  }
}

function TaskCreateCard({ taskData, onConfirm, onCancel }: { taskData: any; onConfirm: () => void; onCancel: () => void }) {
  return (
    <div className="bg-secondary/50 p-4 rounded-lg border border-border mt-2 space-y-3">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <Sparkles className="w-4 h-4 text-primary" />
        Task suggestion found
      </div>
      <div className="text-sm space-y-1 text-muted-foreground">
        <p><strong>Title:</strong> {taskData.title}</p>
        {taskData.priority && <p><strong>Priority:</strong> {taskData.priority}</p>}
      </div>
      <div className="flex gap-2">
        <Button size="sm" onClick={onConfirm}>Confirm & Create</Button>
        <Button size="sm" variant="ghost" onClick={onCancel}>Dismiss</Button>
      </div>
    </div>
  )
}

function AIOnboardingScreen({ onComplete }: { onComplete: () => void }) {
  return <div className="studio-page">
    <div className="studio-wrap">
      <h1 className="border-b pb-6">AI Assistant</h1>
      <div className="mx-auto grid max-w-4xl items-center gap-8 py-10 md:grid-cols-2 md:py-[12vh]">
        <div className="rounded-2xl bg-muted/50 py-5 md:py-24 md:[&>svg]:w-80"><StudioArt scene="assistant"/></div>
        <div className="space-y-6 md:pl-5">
          <h2 className="text-3xl leading-tight">What would you like to work on?</h2>
          <ul className="divide-y border-y text-sm leading-6">
            <li className="flex items-center gap-3 py-4"><MessageSquare size={18}/>Plan your day around open tasks</li>
            <li className="flex items-center gap-3 py-4"><FileText size={18}/>Summarize a PDF, DOCX or text file</li>
            <li className="flex items-center gap-3 py-4"><Sparkles size={18}/>Turn a conversation into a task</li>
          </ul>
          <Button onClick={onComplete} className="gap-2">Start a conversation <SendHorizontal size={15}/></Button>
        </div>
      </div>
    </div>
  </div>
}

export function AIAssistant({ tasks = [], user, onTaskCreated, persistedSessionId, onSessionChange }: AIAssistantProps) {
  const firstName = user?.name?.trim().split(/\s+/)[0] || "there"

  const [hasOnboarded, setHasOnboarded] = useState<boolean | null>(null)
  
  useEffect(() => {
    const onboarded = localStorage.getItem('taskflow_ai_onboarded')
    setHasOnboarded(onboarded === 'true')
  }, [])

  const handleOnboardingComplete = () => {
    localStorage.setItem('taskflow_ai_onboarded', 'true')
    setHasOnboarded(true)
  }

  const [sessions, setSessions] = useState<Session[]>([])
  const [activeSessionId, setActiveSessionId] = useState<string | null>(persistedSessionId ?? null)
  const [messages, setMessages] = useState<Message[]>([])
  const [inputMessage, setInputMessage] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [attachedFile, setAttachedFile] = useState<{ name: string; text: string } | null>(null)
  const [isParsingFile, setIsParsingFile] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sessionsLoading, setSessionsLoading] = useState(true)
  const [creatingTaskId, setCreatingTaskId] = useState<string | null>(null)

  // Syncs session ID to parent so it survives navigation
  const updateActiveSessionId = (id: string | null) => {
    setActiveSessionId(id)
    onSessionChange?.(id)
  }

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const welcomeMessage: Message = {
    id: "welcome",
    type: "ai",
    content: tasks.length > 0
      ? `Hi ${firstName}! I have access to your ${tasks.length} task${tasks.length !== 1 ? "s" : ""} (${tasks.filter(t => t.status === "completed").length} completed, ${tasks.filter(t => t.status !== "completed").length} pending). Ask me anything — I can analyse patterns, suggest priorities, or help you plan your day!`
      : `Hi ${firstName}! I'm your AI assistant. How can I help you today? You can also upload a PDF, DOCX, or TXT file for me to analyse.`,
    created_at: new Date().toISOString(),
  }

  const suggestions = [
    "Analyse my task completion patterns",
    "Suggest an optimal work schedule",
    "Help me prioritise my tasks",
    "Create a project timeline",
  ]

  useEffect(() => {
    if (messages.some(message => message.id !== "welcome")) messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, isLoading])

  const fetchSessions = useCallback(async () => {
    if (!user?.id) return
    setSessionsLoading(true)
    try {
      const { data } = await supabase
        .from("ai_sessions")
        .select("*")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false })
      setSessions(data || [])
    } finally {
      setSessionsLoading(false)
    }
  }, [user?.id])

  useEffect(() => {
    fetchSessions()
  }, [fetchSessions])

  // If returning to the page with an existing session, reload its messages
  useEffect(() => {
    if (persistedSessionId && !messages.length) {
      loadSession(persistedSessionId)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Show welcome message when no active session
  useEffect(() => {
    if (!activeSessionId) {
      setMessages([welcomeMessage])
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSessionId, tasks.length])

  const loadSession = async (sessionId: string) => {
    setError(null)
    setAttachedFile(null)
    const { data } = await supabase
      .from("ai_messages")
      .select("*")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true })
    setMessages(data || [])
    updateActiveSessionId(sessionId)
  }

  const createSession = async (firstMessage: string): Promise<string | null> => {
    const title = firstMessage.slice(0, 70) + (firstMessage.length > 70 ? "…" : "")
    const { data } = await supabase
      .from("ai_sessions")
      .insert({ user_id: user!.id, title })
      .select()
      .single()
    if (data) {
      setSessions(prev => [data, ...prev])
      updateActiveSessionId(data.id)
      return data.id
    }
    return null
  }

  const saveMessage = async (sessionId: string, type: "user" | "ai", content: string) => {
    await supabase.from("ai_messages").insert({ session_id: sessionId, type, content })
    await supabase.from("ai_sessions").update({ updated_at: new Date().toISOString() }).eq("id", sessionId)
  }

  const deleteSession = async (e: React.MouseEvent, sessionId: string) => {
    e.stopPropagation()
    await supabase.from("ai_sessions").delete().eq("id", sessionId)
    setSessions(prev => prev.filter(s => s.id !== sessionId))
    if (activeSessionId === sessionId) {
      updateActiveSessionId(null)
    }
  }

  const handleNewChat = () => {
    updateActiveSessionId(null)
    setAttachedFile(null)
    setError(null)
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 10 * 1024 * 1024) {
      setError("File too large. Maximum size is 10MB.")
      return
    }

    setIsParsingFile(true)
    setError(null)

    try {
      if (file.type === "text/plain" || file.name.endsWith(".txt")) {
        const text = await file.text()
        setAttachedFile({ name: file.name, text: text.slice(0, 8000) })
      } else {
        const formData = new FormData()
        formData.append("file", file)
        const res = await fetch("/api/parse-file", { method: "POST", body: formData })
        const data = await res.json()
        if (data.text) {
          setAttachedFile({ name: file.name, text: data.text })
          if (data.truncated) {
            setError(`Note: File was truncated to 8,000 characters (original: ${data.originalLength.toLocaleString()} chars).`)
          }
        } else {
          setError(data.error || "Could not parse file.")
        }
      }
    } catch {
      setError("Failed to process file.")
    } finally {
      setIsParsingFile(false)
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

  const handleSendMessage = async (text?: string) => {
    const content = (text ?? inputMessage).trim()
    if (!content || isLoading) return

    setError(null)
    setInputMessage("")

    const displayContent = attachedFile
      ? `${content}\n\n📎 ${attachedFile.name}`
      : content

    const userMessage: Message = {
      id: Date.now().toString(),
      type: "user",
      content: displayContent,
      created_at: new Date().toISOString(),
    }

    // Filter out the welcome message for sending to API (it's not a real DB message)
    const priorMessages = messages.filter(m => m.id !== "welcome")
    const updatedMessages = [...priorMessages, userMessage]
    setMessages(updatedMessages)
    setIsLoading(true)

    // Create or use session
    let sessionId = activeSessionId
    if (!sessionId && user?.id) {
      sessionId = await createSession(content)
    }
    if (sessionId) {
      await saveMessage(sessionId, "user", displayContent)
    }

    const fileToSend = attachedFile
    setAttachedFile(null)

    try {
      const taskSummary = tasks.length > 0
        ? tasks.map(t =>
            `- [${t.status}] (${t.priority}) "${t.title}"${t.due_date ? ` due ${t.due_date}` : ""}${t.assignee ? ` → ${t.assignee}` : ""}${t.category ? ` [${t.category}]` : ""}${t.completion_note ? ` | Note: ${t.completion_note}` : ""}`
          ).join("\n")
        : null

      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token

      const res = await fetch("/api/ai-chat", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          ...(token && { Authorization: `Bearer ${token}` })
        },
        body: JSON.stringify({
          messages: updatedMessages.map(m => ({ type: m.type, content: m.content })),
          taskContext: taskSummary,
          userName: user?.name ?? null,
          fileContext: fileToSend ? `File: "${fileToSend.name}"\n\n${fileToSend.text}` : null,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error ?? "Failed to get a response. Please try again.")
      } else {
        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          type: "ai",
          content: data.reply,
          created_at: new Date().toISOString(),
        }
        setMessages(prev => [...prev, aiMessage])
        if (sessionId) {
          await saveMessage(sessionId, "ai", data.reply)
          fetchSessions() // refresh sidebar order
        }
      }
    } catch {
      setError("Network error. Please check your connection and try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleCreateTask = async (messageId: string, taskData: any) => {
    if (!user?.id || creatingTaskId) return
    setCreatingTaskId(messageId)
    try {
      const newTask = {
        title: taskData.title || 'Untitled Task',
        status: 'todo',
        priority: taskData.priority || 'medium',
        category: taskData.category || 'General',
        description: taskData.description || null,
        due_date: taskData.due_date && taskData.due_date !== 'null' ? taskData.due_date : null,
        user_id: user.id,
      }
      const { data, error } = await supabase.from('task').insert(newTask).select().single()
      if (error) {
        setError('Failed to create task: ' + error.message)
      } else if (data) {
        onTaskCreated?.(data)
        setMessages(prev => prev.map(m =>
          m.id === messageId
            ? { ...m, content: m.content.replace(/TASK_CREATE:\{[\s\S]*?\}\s*$/, '').trim() + '\n\n✅ Task created successfully!' }
            : m
        ))
      }
    } finally {
      setCreatingTaskId(null)
    }
  }

  if (hasOnboarded === null) {
    return <div className="h-full bg-white" />
  }

  if (hasOnboarded === false) {
    return <AIOnboardingScreen onComplete={handleOnboardingComplete} />
  }

  return (
    <div className="relative h-full flex overflow-hidden bg-card">
      {isSidebarOpen && <button aria-label="Close history" className="absolute inset-0 z-10 bg-black/30 lg:hidden" onClick={()=>setIsSidebarOpen(false)}/>}
      {/* Sessions Sidebar */}
      <div
        hidden={!isSidebarOpen}
        className={`${isSidebarOpen ? "w-64" : "w-0"} absolute inset-y-0 left-0 z-20 lg:static transition-all duration-200 shrink-0 bg-card border-r flex flex-col overflow-hidden`}
      >
        <div className="p-3 border-b border-slate-100 shrink-0">
          <Button
            onClick={()=>{handleNewChat(); setIsSidebarOpen(false)}}
            className="w-full h-9 gap-2 bg-foreground hover:bg-foreground/85 text-white text-sm"
          >
            <Plus className="h-4 w-4" />
            New Chat
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
          {sessionsLoading ? (
            <div className="py-8 flex justify-center"><Loader2 className="h-4 w-4 animate-spin text-slate-300" /></div>
          ) : sessions.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-xs">No past sessions yet</div>
          ) : (
            sessions.map(session => (
              <div
                key={session.id}
                onClick={() => {loadSession(session.id); setIsSidebarOpen(false)}}
                className={`group flex items-start justify-between p-2.5 rounded-lg cursor-pointer transition-colors ${
                  activeSessionId === session.id
                    ? "bg-muted text-foreground"
                    : "hover:bg-slate-50 text-slate-700"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium truncate leading-snug">{session.title}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {new Date(session.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </p>
                </div>
                <button
                  aria-label="Delete conversation" onClick={(e) => deleteSession(e, session.id)}
                  className="lg:opacity-0 group-hover:opacity-100 focus:opacity-100 p-0.5 text-slate-400 hover:text-red-500 transition-opacity shrink-0 ml-1 mt-0.5"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Main chat area */}
      <div className="flex-1 flex flex-col min-w-0 bg-card">
        <header className="flex items-center justify-between gap-3 border-b px-4 py-4 sm:px-7">
          <div className="flex min-w-0 items-center gap-2">
            <Button size="icon" variant="ghost" aria-label="Toggle history" title="Conversation history" onClick={()=>setIsSidebarOpen(!isSidebarOpen)}><History size={18}/></Button>
            <h2 className="truncate text-lg">{sessions.find(s=>s.id===activeSessionId)?.title || "AI Assistant"}</h2>
          </div>
          <Button variant="outline" size="sm" onClick={handleNewChat} className="shrink-0 gap-1"><Plus size={15}/>New chat</Button>
        </header>
        <div className="flex-1 overflow-y-auto px-4 sm:px-7">
          <div className="mx-auto max-w-3xl space-y-6 py-6">
          {!activeSessionId && messages.every(m=>m.id==="welcome") && !isLoading && <div className="pt-3 text-center sm:pt-[5vh]">
            <StudioArt scene="assistant"/>
            <h1 className="mt-4">How can I help, {firstName}?</h1>
            <p className="mt-2 text-sm text-muted-foreground">{tasks.length ? tasks.filter(t=>t.status!=="completed").length+" open tasks · "+tasks.filter(t=>t.status==="completed").length+" completed" : "Ask a question or attach a document to get started."}</p>
          </div>}
          {messages.filter(m=>m.id!=="welcome").map(message => {
            const taskData = message.type === 'ai' ? parseTaskCreate(message.content) : null
            const isCreated = message.content.includes('✅ Task created successfully!')
            return (
              <div
                key={message.id}
                className={`flex ${message.type === "user" ? "justify-end" : "justify-start"}`}
              >
                {message.type === "ai" && (
                  <div className="mr-2 mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-foreground shadow-sm">
                    <Bot className="h-4 w-4 text-white" />
                  </div>
                )}
                <div
                  className={`max-w-[88%] px-4 py-2.5 rounded-2xl [overflow-wrap:anywhere] ${
                    message.type === "user"
                      ? "bg-muted text-foreground rounded-tr-sm"
                      : "bg-transparent text-foreground leading-relaxed"
                  }`}
                >
                  <p className="text-sm whitespace-pre-wrap">{cleanAIText(message.content)}</p>
                  <p className="text-[10px] opacity-50 mt-1">
                    {new Date(message.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </p>
                  {taskData && !isCreated && (
                    <TaskCreateCard
                      taskData={taskData}
                      onConfirm={() => handleCreateTask(message.id, taskData)}
                      onCancel={() => setMessages(prev => prev.map(m =>
                        m.id === message.id
                          ? { ...m, content: m.content.replace(/TASK_CREATE:\{[\s\S]*?\}\s*$/, '').trim() }
                          : m
                      ))}
                    />
                  )}
                </div>
              </div>
            )
          })}

          {/* Typing indicator */}
          {isLoading && (
            <div className="flex justify-start">
              <div className="mr-2 mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-foreground shadow-sm">
                <Bot className="h-4 w-4 text-white" />
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
                <div className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:0ms]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:150ms]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:300ms]" />
                </div>
              </div>
            </div>
          )}

          {/* Quick suggestions — show only on new chat */}
          {!activeSessionId && messages.length <= 1 && !isLoading && (
            <div className="mt-4 space-y-2">
              <p className="sr-only">Quick prompts</p>
              <div className="mx-auto grid max-w-xl gap-2 sm:grid-cols-2">
                {suggestions.map((suggestion, i) => (
                  <button
                    key={i}
                    onClick={() => handleSendMessage(suggestion)}
                    disabled={isLoading}
                    className="rounded-lg border px-4 py-3 text-left text-sm leading-5 hover:bg-muted"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Error banner */}
        {error && (
          <div className="px-4 pb-2">
            <Alert variant={error.startsWith("Note:") ? "default" : "destructive"} className="py-2">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-xs">{error}</AlertDescription>
            </Alert>
          </div>
        )}

        {/* Attached file indicator */}
        {attachedFile && (
          <div className="px-4 pb-2">
            <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 text-xs text-blue-700">
              <FileText className="h-3.5 w-3.5 shrink-0" />
              <span className="flex-1 truncate font-medium">{attachedFile.name}</span>
              <button onClick={() => setAttachedFile(null)} className="hover:text-blue-900 font-bold ml-1">✕</button>
            </div>
          </div>
        )}

        {/* Input area */}
        <div className="mx-auto w-full max-w-3xl px-4 pb-5 pt-2">
          <div className="flex items-center gap-2 rounded-xl border bg-card p-2 focus-within:border-foreground/50">
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.pdf,.docx"
              className="hidden"
              onChange={handleFileUpload}
            />
            <Button
              variant="outline"
              size="icon"
              className="h-10 w-10 shrink-0 border-slate-200 hover:bg-slate-50"
              onClick={() => fileInputRef.current?.click()}
              disabled={isParsingFile || isLoading}
              title="Attach file (PDF, DOCX, TXT)"
            >
              {isParsingFile ? <Loader2 className="h-4 w-4 animate-spin" /> : <Paperclip className="h-4 w-4 text-slate-500" />}
            </Button>
            <Input
              placeholder={`Ask me anything, ${firstName}…`}
              value={inputMessage}
              onChange={e => setInputMessage(e.target.value)}
              onKeyDown={e => e.key === "Enter" && !e.shiftKey && handleSendMessage()}
              className="h-10 min-w-0 flex-1 border-0 bg-transparent text-sm shadow-none focus-visible:ring-0"
              disabled={isLoading}
            />
            <Button
              aria-label="Send message" onClick={() => handleSendMessage()}
              disabled={!inputMessage.trim() || isLoading}
              className="h-10 w-10 shrink-0 bg-foreground hover:bg-foreground/85"
            >
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <SendHorizontal className="h-4 w-4" />}
            </Button>
          </div>
          <p className="text-[10px] text-slate-400 mt-2 text-center">
            Supports PDF, DOCX, and TXT file uploads · Sessions saved to your account
          </p>
        </div>
      </div>
    </div>
  )
}
