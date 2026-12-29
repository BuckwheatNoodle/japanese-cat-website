"use client"

import { useEffect, useRef } from "react"
import { useProgression } from "./progression-provider"
import { assetPath } from "@/lib/utils"

const clips = {
  tap: ["/sounds/cafe-tap.wav", 0.45, 1],
  fizz: ["/sounds/cafe-fizz.wav", 0.56, 1],
  shine: ["/sounds/cafe-shine.wav", 0.58, 1],
  soft: ["/sounds/cafe-soft.wav", 0.55, 1],
  tora: ["/sounds/cute-cat.mp3", 0.48, 1],
  kiki: ["/sounds/cat-meow.mp3", 0.29, 1.04],
  fuwa: ["/sounds/cute-cat.mp3", 0.39, 1.22],
} as const

export function CafeSounds() {
  const { state: { settings: { soundEnabled, sfxVolume } } } = useProgression()
  const player = useRef<HTMLAudioElement>(null)

  useEffect(() => {
    const audio = player.current
    if (!audio) return
    audio.pause()
    if (!soundEnabled || sfxVolume <= 0) return
    // Play on a trusted click, including keyboard activation. Games with
    // their own effects opt in only on specific buttons.
    function play(event: MouseEvent) {
      if (!(event.target instanceof Element) || !audio) return
      const button = event.target.closest<HTMLButtonElement>("button[data-cue]")
      if (!button || button.disabled || button.getAttribute("aria-disabled") === "true") return
      const cue = button.dataset.cue as keyof typeof clips
      if (!Object.hasOwn(clips, cue)) return
      const [file, gain, speed] = clips[cue]
      audio.src = assetPath(file)
      audio.volume = gain * sfxVolume
      audio.preservesPitch = false
      audio.playbackRate = speed
      void audio.play().catch(() => { /* Browser audio permissions can be off. */ })
    }
    document.addEventListener("click", play, true)
    return () => document.removeEventListener("click", play, true)
  }, [soundEnabled, sfxVolume])

  return <audio ref={player} preload="none" />
}
