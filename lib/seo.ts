import type { Metadata } from "next"

export const siteUrl = "https://taskflowai.pro"

export const topics = {
  "Task management": ["/features/task-management", "Task Management for Projects and Teams", "Organize tasks with owners, deadlines, subtasks and attachments. Follow a homepage launch from the first brief to the final approval."],
  Views: ["/features/task-views", "Task Lists, Kanban Boards and Calendar Views", "Follow one project across My Tasks, a Kanban board and a shared calendar. See how priorities, status and deadlines stay connected."],
  "AI assistant": ["/features/ai-assistant", "AI Task Assistant for Planning and Document Review", "Ask TaskFlow to prioritize your day, find deadlines in a project brief and draft handoffs. Review proposed tasks before adding them."],
  "For teams": ["/solutions/teams", "Task Management for Small Teams", "Plan a product launch with your team. Assign tasks, accept handoffs and keep decisions in the same place as the work."],
  "For design": ["/solutions/design-teams", "Design Task Management and Feedback", "Track design revisions from the first proof to final files. Keep feedback, attachments and decisions together in TaskFlow."],
  "For operations": ["/solutions/operations", "Task Management for Operations Teams", "Coordinate client onboarding with a clear checklist, named owners and deadlines. See how operations teams handle each handoff."],
  Documentation: ["/docs", "TaskFlow Documentation and Getting Started", "Learn how to create your first task, assign work and track progress through completion in TaskFlow."],
  Guides: ["/guides", "Weekly Task Planning Guide", "Plan your week in TaskFlow. Review priorities, schedule tasks on your calendar and make time for focused work."],
  Changelog: ["/changelog", "TaskFlow Changelog and Product Updates", "Explore changes to the TaskFlow workspace, task views and AI assistant, and see how they affect your daily planning."],
} as const

export type TopicName = keyof typeof topics
export const topicNames = Object.keys(topics) as TopicName[]

export function pageMetadata(path: string, title: string, description: string): Metadata {
  const images = [{ url: "/share", width: 1200, height: 630, alt: "TaskFlow AI task manager and daily planner" }]
  return {
    title, description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: "TaskFlow", url: path, title, description, images },
    twitter: { card: "summary_large_image", title, description, images },
  }
}
