"use client"
import { deadlineChanges, deadlineInput } from "@/utils/deadline"
import { saveAssignments } from "@/utils/task-assignments"
import { Person } from "../core/studio"
import { useState, useEffect, useRef } from "react"
import { Dialog, DialogContent, DialogHeader, DialogDescription, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Loader2, User, Search, X, CheckCircle2 } from "lucide-react"
import supabase from '@/utils/supabase'

interface EditTaskModalProps {
  isOpen: boolean
  onClose: () => void
  task: any
  currentUser: any
  onRefresh?: () => Promise<void>
  onSave: (taskId: string, updates: any) => Promise<void> | void
}

type AppUser = { id: string; full_name: string; avatar_url?: string }

export function EditTaskModal({ isOpen, onClose, task, currentUser, onSave, onRefresh }: EditTaskModalProps) {
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [priority, setPriority] = useState("")
  const [category, setCategory] = useState("")
  const [dueDate, setDueDate] = useState("")
  const [timed, setTimed] = useState(false)
  const [saveError, setSaveError] = useState("")
  const savedFields = useRef("")
  const savedDeadline = useRef<string | null>(null)
  const assignmentIds = useRef<string[]>([])
  const [isSaving, setIsSaving] = useState(false)

  // Assignee state
  const [users, setUsers] = useState<AppUser[]>([])
  const [directoryError, setDirectoryError] = useState(false)
  const [usersLoading, setUsersLoading] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [selectedUsers, setSelectedUsers] = useState<AppUser[]>([])
  const pickerRef = useRef<HTMLDivElement>(null)

  // Fetch users for the picker
  useEffect(() => {
    if (isOpen) {
      const fetchUsers = async () => {
        setUsersLoading(true)
        setDirectoryError(false)
        try {
          const { data: { session } } = await supabase.auth.getSession()
          if (!session) throw new Error("Sign in required")
          
          const res = await fetch('/api/users', {
            headers: { Authorization: `Bearer ${session.access_token}` }
          })
          
          if (!res.ok) throw new Error("Directory unavailable")
          setUsers((await res.json()).users)
        } catch {
          setUsers([])
          setDirectoryError(true)
        } finally {
          setUsersLoading(false)
        }
      }
      fetchUsers()
    }
  }, [isOpen])

  // Loading avatars must never overwrite a draft.
  useEffect(() => {
    if (!task || !isOpen) return
    setTitle(task.title || "")
    setDescription(task.description || "")
    setPriority(task.priority || "low")
    setCategory(task.category || "")
    const input = deadlineInput(task.due_date)
    setDueDate(input)
    setTimed(input.includes("T"))
    setSaveError("")
    savedFields.current = ""
    savedDeadline.current = task.due_date || null
    assignmentIds.current = (task.task_assignees || []).map((a: any) => a.user_id)
    setSelectedUsers((task.task_assignees || []).map((a: any) => ({
      id: a.user_id, full_name: a.user_name,
    })))
  }, [task, isOpen])

  // Click outside to close picker
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setPickerOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const toggleAssignee = (u: AppUser) => {
    setSelectedUsers(prev => {
      if (prev.some(p => p.id === u.id)) return prev.filter(p => p.id !== u.id)
      return [...prev, u]
    })
    setSearch('')
  }

  const clearAssignees = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation()
    setSelectedUsers([])
    setSearch('')
  }

  const filteredUsers = users.filter(u =>
    u.full_name.toLowerCase().includes(search.toLowerCase())
  )

  const handleSave = async () => {
    if (!task || isSaving) return
    setIsSaving(true)
    setSaveError("")
    let detailsSaved = false
    try {
      const updates = { title: title.trim(), description, priority, category: category || null,
        ...deadlineChanges(savedDeadline.current, dueDate) }
      const signature = JSON.stringify([title, description, priority, category, dueDate])
      if (signature !== savedFields.current) {
        await onSave(task.id, updates)
        savedFields.current = signature
        if (updates.due_date !== undefined) savedDeadline.current = updates.due_date
      }
      detailsSaved = true
      const original = assignmentIds.current
      assignmentIds.current = [...new Set([...original, ...selectedUsers.map(u => u.id)])]
      await saveAssignments(task.id, currentUser.id, selectedUsers, original)
      await onRefresh?.()
      onClose()
    } catch (err) {
      setSaveError(detailsSaved
        ? "Task details saved. Could not verify all assignments. Retry to finish saving."
        : err instanceof Error ? err.message : "Could not save task changes. Try again.")
    } finally {
      setIsSaving(false)
    }
  }

  if (!task) return null

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !isSaving && onClose()}>
      <DialogContent className="studio-edit w-[95vw] sm:max-w-[880px] max-h-[94dvh] grid-rows-[auto_minmax(0,1fr)_auto] rounded-2xl gap-0 p-0 overflow-hidden bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800">
        <DialogHeader className="px-6 py-4 border-b border-slate-100 dark:border-slate-800/60 bg-card">
          <DialogTitle className="text-xl tracking-tight font-semibold text-slate-900 dark:text-slate-100">
            Edit task
          </DialogTitle>
          <DialogDescription className="sr-only">Update task details, assignees and scheduling.</DialogDescription>
        </DialogHeader>

        <div inert={isSaving} className="grid max-h-[74dvh] min-w-0 overflow-y-auto md:grid-cols-[1fr_330px]">
          <section className="min-w-0 space-y-4 p-4 md:p-6">
          <div className="space-y-2">
            <Label htmlFor="title" className="text-sm font-medium text-foreground">Task title</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What needs to be done?"
              className="bg-card border-slate-200 dark:border-slate-800"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description" className="text-sm font-medium text-foreground">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add details, links, or notes..."
              className="min-h-[106px] md:min-h-[218px] bg-card border-slate-200 dark:border-slate-800 resize-y"
            />
          </div>
          
          </section>
          <section className="min-w-0 space-y-3 border-t bg-muted/40 p-4 md:space-y-4 md:p-6 md:border-l md:border-t-0">
          <div className="space-y-2 relative" ref={pickerRef}>
            <Label className="text-sm font-medium text-foreground">Assignees</Label>
            <button
              type="button"
              onClick={() => setPickerOpen(v => !v)}
              className="flex min-h-[40px] w-full flex-wrap items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-800 bg-card px-2 py-1.5 text-sm text-slate-700 dark:text-slate-300 transition hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              {selectedUsers.length > 0 ? (
                <>
                  <div className="flex flex-1 flex-wrap gap-1.5">
                    {selectedUsers.map(u => (
                      <span key={u.id} className="flex items-center gap-1.5 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 pl-1 pr-2 py-0.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                        <Person small name={u.full_name || "User"} src={users.find(person => person.id === u.id)?.avatar_url || u.avatar_url} />
                        {u.full_name}
                        <X 
                          className="h-3 w-3 cursor-pointer text-slate-400 hover:text-slate-600 ml-0.5" 
                          onClick={(e) => { e.stopPropagation(); toggleAssignee(u); }} 
                        />
                      </span>
                    ))}
                  </div>
                  {selectedUsers.length > 1 && <span
                    aria-label="Clear assignees" role="button"
                    onClick={clearAssignees}
                    className="rounded p-1 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 self-start mt-0.5"
                  >
                    <X className="h-3.5 w-3.5" />
                  </span>}
                </>
              ) : (
                <div className="flex w-full items-center gap-2 px-1 py-0.5">
                  <User className="h-4 w-4 text-slate-400" />
                  <span className="flex-1 text-left text-slate-400">Assign to people...</span>
                </div>
              )}
            </button>

            {pickerOpen && (
              <div className="absolute z-50 mt-1.5 w-full overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_8px_24px_rgba(15,23,42,0.12)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.4)]">
                <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 px-3 py-2">
                  <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <input
                    autoFocus
                    type="text"
                    placeholder="Search members..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="flex-1 bg-transparent text-sm text-slate-800 dark:text-slate-200 outline-none placeholder:text-slate-400"
                  />
                </div>
                <ul className="max-h-48 overflow-y-auto py-1">
                  {usersLoading && (
                    <li className="px-3 py-4 text-center text-xs text-slate-500">Loading members...</li>
                  )}
                  {directoryError && <li role="alert" className="px-3 py-2 text-xs text-red-600">Could not load members. Check your connection and reopen this form.</li>}
                  {!directoryError && !usersLoading && filteredUsers.length === 0 && (
                    <li className="px-3 py-4 text-center text-xs text-slate-500">
                      {search ? `No results for "${search}"` : 'No members found'}
                    </li>
                  )}
                  {filteredUsers.map(u => {
                    const isMe = u.id === currentUser?.id
                    const isSelected = selectedUsers.some(su => su.id === u.id)
                    return (
                      <li key={u.id}>
                        <button
                          type="button"
                          onClick={() => toggleAssignee(u)}
                          className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                        >
                          <Person small name={u.full_name || "User"} src={u.avatar_url} />
                          <div className="flex-1 flex items-center gap-2">
                            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                              {u.full_name}
                            </span>
                            {isMe && (
                              <span className="rounded-full bg-blue-50 dark:bg-blue-500/10 px-2 py-0.5 text-[10px] font-medium text-blue-600 dark:text-blue-400">
                                You
                              </span>
                            )}
                          </div>
                          {isSelected && <CheckCircle2 className="h-4 w-4 text-blue-600 dark:text-blue-500" />}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
          </div>

          <div className="grid gap-4">
            <div className="space-y-2">
              <Label className="text-sm font-medium text-foreground">Priority</Label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger aria-label="Priority" className="bg-card border-slate-200 dark:border-slate-800">
                  <SelectValue placeholder="Select priority" />
                </SelectTrigger>
                <SelectContent className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800">
                  <SelectItem value="low">Low Priority</SelectItem>
                  <SelectItem value="medium">Medium Priority</SelectItem>
                  <SelectItem value="high">High Priority</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label className="text-sm font-medium text-foreground">Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger aria-label="Category" className="bg-card border-slate-200 dark:border-slate-800">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800">
                  {category && !["Work","Personal","Health","Education","Errands"].includes(category) && <SelectItem value={category}>{category}</SelectItem>}
                  <SelectItem value="Work">Work</SelectItem>
                  <SelectItem value="Personal">Personal</SelectItem>
                  <SelectItem value="Health">Health</SelectItem>
                  <SelectItem value="Education">Education</SelectItem>
                  <SelectItem value="Errands">Errands</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-sm font-medium text-foreground" htmlFor="edit-due">Due date</Label>
            <Input
              id="edit-due" type={timed ? "datetime-local" : "date"}
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="bg-card border-slate-200 dark:border-slate-800"
            />
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <input type="checkbox" checked={timed} onChange={e => {
                setTimed(e.target.checked)
                if (dueDate) setDueDate(dueDate.slice(0,10) + (e.target.checked ? "T09:00" : ""))
              }}/> Include local time
            </label>
          </div>
          </section>
        </div>

        <DialogFooter className="flex-row justify-end gap-2 px-6 py-4 border-t border-slate-100 dark:border-slate-800/60 bg-card">
          {saveError && <p role="alert" className="mr-auto text-sm text-red-600">{saveError}</p>}
          <Button variant="outline" onClick={onClose} disabled={isSaving}>Cancel</Button>
          <Button 
            className="bg-foreground hover:bg-foreground/85 text-background" 
            onClick={handleSave} 
            disabled={isSaving || !title.trim()}
          >
            {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
