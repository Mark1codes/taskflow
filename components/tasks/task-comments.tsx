"use client"
import { useState, useEffect, useRef } from "react"
import supabase from '@/utils/supabase'
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Person, dayLabel, dayKey } from "../core/studio"
import { Paperclip, Send, Loader2, FileText, Image as ImageIcon, X } from "lucide-react"

interface Attachment {
  name: string
  url: string
  type: string
  size: number
}

interface Comment {
  id: string
  user_id: string
  user_name: string
  content: string
  attachments: Attachment[]
  created_at: string
}

interface TaskCommentsProps {
  taskId: string
  currentUser: any
}

export function TaskComments({ taskId, currentUser }: TaskCommentsProps) {
  const [comments, setComments] = useState<Comment[]>([])
  const [newComment, setNewComment] = useState("")
  const [attachments, setAttachments] = useState<File[]>([])
  const [submitError, setSubmitError] = useState("")
  const uploaded = useRef(new WeakMap<File, Attachment>())
  const [isUploading, setIsUploading] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const [userMap, setUserMap] = useState<Record<string, {name: string; avatarUrl?: string}>>({})

  useEffect(() => {
    setNewComment("")
    setAttachments([])
    setSubmitError("")
    uploaded.current = new WeakMap()
    const loadInitialData = async () => {
      setIsLoading(true)
      await Promise.all([fetchUsers(), fetchComments()])
      setIsLoading(false)
    }
    
    loadInitialData()
    
    // Set up realtime subscription for comments
    const channel = supabase.channel(`comments_${taskId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'task_comments', filter: `task_id=eq.${taskId}` }, (payload) => {
        fetchComments() // Re-fetch to get user avatars/data if needed, or simply append
      })
      .subscribe()
      
    return () => {
      supabase.removeChannel(channel)
    }
  }, [taskId])

  // Scroll to bottom when comments change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [comments])

  const fetchUsers = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) return
      
      const res = await fetch('/api/users', {
        headers: { Authorization: `Bearer ${session.access_token}` }
      })
      if (res.ok) {
        const json = await res.json()
        const map: Record<string, any> = {}
        json.users?.forEach((u: any) => {
          map[u.id] = { name: u.full_name, avatarUrl: u.avatar_url }
        })
        setUserMap(map)
      }
    } catch (err) {
      console.error("Error fetching users for comments:", err)
    }
  }

  const fetchComments = async () => {
    try {
      const { data, error } = await supabase
        .from('task_comments')
        .select('*')
        .eq('task_id', taskId)
        .order('created_at', { ascending: true })
        
      if (error) throw error
      setComments(data || [])
    } catch (err) {
      console.error("Error fetching comments:", err)
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files)
      setAttachments(prev => [...prev, ...filesArray])
      e.target.value = ""
    }
  }

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index))
  }

  const uploadAttachments = async (): Promise<Attachment[]> => {
    const failed: string[] = []
    const bucket = supabase.storage.from("task_attachments")
    for (const file of attachments) {
      if (uploaded.current.has(file)) continue
      const path = taskId + "/" + crypto.randomUUID() + "." + (file.name.split(".").pop() || "bin")
      try {
        const { error } = await bucket.upload(path, file)
        if (error) throw error
        uploaded.current.set(file, {
          name: file.name, url: bucket.getPublicUrl(path).data.publicUrl, type: file.type, size: file.size,
        })
      } catch {
        failed.push(file.name)
      }
    }
    if (failed.length) {
      setSubmitError("Not sent. Upload failed for " + failed.join(", ") + ". Retry or remove these files.")
      return []
    }
    return attachments.map(file => uploaded.current.get(file)!)
  }

  const handleSubmit = async () => {
    if (isSubmitting || (!newComment.trim() && !attachments.length) || !currentUser) return
    setSubmitError("")
    setIsSubmitting(true)
    try {
      let uploadedFiles: Attachment[] = []
      if (attachments.length > 0) {
        setIsUploading(true)
        uploadedFiles = await uploadAttachments()
        if (uploadedFiles.length !== attachments.length) return
        setIsUploading(false)
      }
      
      const { data, error } = await supabase
        .from('task_comments')
        .insert({
          task_id: taskId,
          user_id: currentUser.id,
          user_name: currentUser.name || "User",
          content: newComment.trim(),
          attachments: uploadedFiles
        })
        .select('*')
        .single()
        
      if (error) throw error
      
      // Optimistic update: show the comment and attachment immediately!
      if (data) {
        setComments(prev => {
          // Prevent duplicates if Realtime fires extremely fast
          if (prev.some(c => c.id === data.id)) return prev;
          return [...prev, data];
        });
      }
      
      setNewComment("")
      setAttachments([])
      if (fileInputRef.current) fileInputRef.current.value = ""
      
    } catch (err) {
      setSubmitError("Could not save your comment. Your draft is still here. Please retry.")
    } finally {
      setIsSubmitting(false)
      setIsUploading(false)
    }
  }

  return (
    <div className="studio-thread">
      <div ref={scrollRef} className="studio-messages">
        {isLoading ? (
          <div className="flex justify-center items-center h-20 text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
        ) : comments.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-24 text-slate-400 text-sm">
            <p>No comments yet.</p>
            <p className="text-xs">Start a conversation!</p>
          </div>
        ) : (
          comments.map(comment => {
            const isMe = comment.user_id === currentUser?.id
            const avatarUrl = isMe ? currentUser?.avatar : userMap[comment.user_id]?.avatarUrl
            const commentName = userMap[comment.user_id]?.name || comment.user_name
            
            // Safely parse attachments if Supabase returned them as a JSON string
            let parsedAttachments: any[] = []
            if (comment.attachments) {
              if (Array.isArray(comment.attachments)) {
                parsedAttachments = comment.attachments
              } else if (typeof comment.attachments === 'string') {
                try {
                  const parsed = JSON.parse(comment.attachments)
                  parsedAttachments = Array.isArray(parsed) ? parsed : (typeof parsed === 'string' ? JSON.parse(parsed) : [])
                } catch(e) {
                  console.error("Failed to parse attachments", e)
                }
              }
            }
            
            // Ensure parsedAttachments is always an array
            if (!Array.isArray(parsedAttachments)) parsedAttachments = []

            return (
              <div key={comment.id} className="flex gap-3 text-sm">
                <Person name={commentName || "User"} src={avatarUrl}/>
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap items-baseline gap-x-2">
                    <span className="font-medium">{isMe ? "You" : commentName}</span>
                    <time className="text-xs text-muted-foreground" dateTime={comment.created_at}>
                      {dayLabel(dayKey(comment.created_at))} {new Date(comment.created_at).toLocaleTimeString([], {hour:"numeric",minute:"2-digit"})}
                    </time>
                  </div>
                  <div className="whitespace-pre-wrap leading-relaxed text-foreground/80">
                    {comment.content}
                    {/* Render Attachments */}
                    {parsedAttachments.length > 0 && (
                      <div className="mt-2 space-y-2">
                        {parsedAttachments.map((att, idx) => (
                          <a 
                            key={idx} 
                            href={att.url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 rounded-md border bg-card p-2 text-xs hover:bg-muted"
                          >
                            {(att.type || '').startsWith('image/') ? (
                              <ImageIcon className="w-4 h-4 shrink-0" />
                            ) : (
                              <FileText className="w-4 h-4 shrink-0" />
                            )}
                            <span className="truncate max-w-[150px]">{att.name || 'Attachment'}</span>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>
      
      {/* Input Area */}
      <div className="studio-compose" inert={isSubmitting}>
        {submitError && <p role="alert" className="mb-2 text-xs text-red-600">{submitError}</p>}
        {/* Attachment Previews */}
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-3 pb-2 border-b border-slate-100 dark:border-slate-800">
            {attachments.map((file, idx) => (
              <div key={idx} className="flex items-center gap-2 bg-slate-100 dark:bg-slate-900 rounded-md px-2 py-1 text-xs border border-slate-200 dark:border-slate-800 group pr-1">
                {file.type.startsWith('image/') ? <ImageIcon className="w-3 h-3 text-slate-500" /> : <FileText className="w-3 h-3 text-slate-500" />}
                <span className="truncate max-w-[100px] text-slate-600 dark:text-slate-400">{file.name}</span>
                <button 
                  onClick={() => removeAttachment(idx)}
                  className="p-0.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
        
        <div className="flex items-end gap-2">
          <div className="flex-1 relative">
            <Textarea 
              aria-label="Write a comment" placeholder="Write a comment..." 
              className="min-h-9 resize-none border-0 bg-transparent py-2 pl-1 pr-10 text-sm shadow-none focus-visible:ring-0"
              rows={1}
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  handleSubmit()
                }
              }}
            />
            <input 
              type="file" 
              multiple 
              className="hidden" 
              ref={fileInputRef}
              onChange={handleFileSelect}
            />
            <button 
              type="button"
              className="absolute right-1 bottom-1 p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              aria-label="Attach files" onClick={() => fileInputRef.current?.click()}
            >
              <Paperclip className="w-4 h-4" />
            </button>
          </div>
          <Button 
            aria-label="Send comment" onClick={handleSubmit}
            disabled={isSubmitting || isUploading || (!newComment.trim() && attachments.length === 0)}
            className="h-9 w-9 rounded-md p-0 shrink-0 bg-foreground hover:bg-foreground/85 text-background"
          >
            {isSubmitting || isUploading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
