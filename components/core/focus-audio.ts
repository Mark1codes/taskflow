import { useEffect, useRef } from "react"
import type { FocusState } from "./focus-session"

export function useFocusAudio(ambient: boolean) {
  const context = useRef<AudioContext | null>(null)
  useEffect(() => () => {
    void context.current?.close()
    context.current = null
  }, [])

  function unlock() {
    try {
      context.current ??= new AudioContext()
      void context.current.resume().catch(() => {})
    } catch { /* The visual timer still works without Web Audio. */ }
  }

  useEffect(() => {
    const ctx = context.current
    if (!ambient || !ctx) return
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
    const samples = buffer.getChannelData(0)
    let last = 0
    for (let i = 0; i < samples.length; i++) {
      last = (last + (Math.random() - .5) * .04) / 1.02
      samples[i] = last
    }
    const source = ctx.createBufferSource()
    const gain = ctx.createGain()
    source.buffer = buffer
    source.loop = true
    source.connect(gain).connect(ctx.destination)
    gain.gain.setValueAtTime(0, ctx.currentTime)
    gain.gain.linearRampToValueAtTime(.32, ctx.currentTime + .4)
    source.start()
    return () => { source.stop(); source.disconnect(); gain.disconnect() }
  }, [ambient])

  function ring(sound: FocusState["sound"]) {
    if (sound === "Muted") return true
    const ctx = context.current
    if (!ctx || ctx.state !== "running") return false
    const frequencies = sound === "Bell" ? [880, 1760] : [660, 990]
    frequencies.forEach((frequency, i) => {
      const tone = ctx.createOscillator()
      const gain = ctx.createGain()
      const at = ctx.currentTime + (sound === "Chime" ? .18 * i : 0)
      tone.frequency.value = frequency
      gain.gain.setValueAtTime(0, at)
      gain.gain.linearRampToValueAtTime(i ? .04 : .14, at + .012)
      gain.gain.exponentialRampToValueAtTime(.0001, at + 1.3)
      tone.connect(gain).connect(ctx.destination)
      tone.start(at)
      tone.stop(at + 1.35)
    })
    return true
  }

  return { unlock, ring }
}
