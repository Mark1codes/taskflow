import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_KEY!

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('Authorization')
  const token = authHeader?.replace('Bearer ', '')
  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { taskId, action } = await req.json()
  const validId = typeof taskId === 'string' ? taskId.trim().length > 0 : Number.isSafeInteger(taskId)
  if (!validId || !['accept', 'reject', 'leave'].includes(action)) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  // Create a Supabase client authenticated as the calling user so RLS applies correctly
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  })

  // Get user info to know which assignee record to update
  const { data: { user } } = await supabase.auth.getUser(token)
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (action === 'leave') {
    const { data: task, error: lookupError } = await supabase
      .from('task').select('user_id').eq('id', taskId).maybeSingle()
    if (lookupError || !task || task.user_id === user.id) {
      return NextResponse.json({ error: 'Cannot leave this task.' }, { status: 403 })
    }

    // Assignment deletion may be owner-only under RLS. Never take the assignee ID from the request.
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY
    const assignments = key ? createClient(SUPABASE_URL, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    }) : supabase
    const { error, count } = await assignments.from('task_assignees')
      .delete({ count: 'exact' })
      .eq('task_id', taskId)
      .eq('user_id', user.id)
      .eq('status', 'accepted')
    if (error || !count) {
      return NextResponse.json({ error: 'Could not confirm removal.' }, { status: error ? 500 : 409 })
    }
    return NextResponse.json({ success: true })
  }

  const newStatus = action === 'accept' ? 'accepted' : 'rejected'

  const { error } = await supabase
    .from('task_assignees')
    .update({ status: newStatus })
    .eq('task_id', taskId)
    .eq('user_id', user.id)

  if (error) {
    console.error('respond-invitation error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ success: true, assignment_status: newStatus })
}
