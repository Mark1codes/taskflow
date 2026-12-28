"use client"

import { useEffect, useState } from "react"
import { Check, Copy } from "lucide-react"

function formatReply(content: string) {
  const message = content.replace(/TASK_CREATE:\s*\{[\s\S]*?\}\s*$/, "").trim()
  let fence = ""
  return message.split(/\r?\n/).map(line => {
    const marker = line.trimStart().match(/^(```|~~~)/)?.[0]
    if (marker && (!fence || marker === fence)) {
      fence = fence ? "" : marker
      return { text: line, heading: false }
    }
    if (fence) return { text: line, heading: false }

    // Only strip heading syntax. Keep task numbers, hashtags and URL fragments.
    const heading = line.match(/^[ \t]*#{1,6}(?:[ \t]+|$)/)
    const body = heading ? line.slice(heading[0].length).replace(/[ \t]+#+[ \t]*$/, "") : line
    const text = body
      .replace(/\*\*(.+?)\*\*/g, "$1")
      .replace(/__(.+?)__/g, "$1")
      .replace(/\*([^*\s](?:[^*]*?[^*\s])?)\*/g, "$1")
      .replace(/`([^`]+)`/g, "$1")
    return { text, heading: !!heading }
  })
}

export function AIReply({ content, time }: { content: string; time?: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle")
  const lines = formatReply(content)
  const plainText = lines.map(line => line.text).join("\n")

  useEffect(() => {
    if (status === "idle") return
    const timer = window.setTimeout(() => setStatus("idle"), 2000)
    return () => window.clearTimeout(timer)
  }, [status])

  async function copyReply() {
    try {
      await navigator.clipboard.writeText(plainText)
      setStatus("copied")
    } catch {
      setStatus("failed")
    }
  }

  return (
    <div>
      <div className="whitespace-pre-wrap text-sm leading-relaxed [overflow-wrap:anywhere]">
        {lines.map(({ text, heading }, index) => (
          <span key={index}>{index > 0 && "\n"}{heading ? <strong className="font-semibold">{text}</strong> : text}</span>
        ))}
      </div>
      <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
        {time && <time dateTime={time}>{new Date(time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time>}
        {plainText && (
          <button type="button" onClick={copyReply} aria-label="Copy response" title="Copy response"
            className="grid size-8 place-items-center rounded-md transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
            {status === "copied" ? <Check size={16} className="text-emerald-600"/> : <Copy size={15}/>}
          </button>
        )}
        <span role="status">{status === "copied" ? "Copied" : status === "failed" ? "Copy failed. Select the text to copy it." : ""}</span>
      </div>
    </div>
  )
}
