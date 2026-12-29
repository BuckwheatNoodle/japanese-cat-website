"use client"

import Image from "next/image"
import { Music2, Settings, VolumeX, Volume2 } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { assetPath } from "@/lib/utils"
import { useProgression } from "@/components/progression-provider"
import { useToast } from "@/hooks/use-toast"

type HeaderProps = {
  coins: number
  onOpenClub: () => void
  onOpenSettings: () => void
}

export function Header({ coins, onOpenClub, onOpenSettings }: HeaderProps) {
  const { state, updateSettings } = useProgression()
  const { toast } = useToast()
  const [isMusicEnabled, setIsMusicEnabled] = useState(false)
  const [isMusicPending, setIsMusicPending] = useState(false)
  const audioRef = useRef<HTMLAudioElement>(null)
  const mountedRef = useRef(true)
  const musicTransitionRef = useRef(false)
  const playRequestRef = useRef(0)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      playRequestRef.current += 1
      audioRef.current?.pause()
    }
  }, [])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.volume = state.settings.bgmVolume
    audio.loop = true
  }, [state.settings.bgmVolume])

  useEffect(() => {
    if (state.settings.soundEnabled) return
    playRequestRef.current += 1
    musicTransitionRef.current = false
    audioRef.current?.pause()
    setIsMusicEnabled(false)
    setIsMusicPending(false)
  }, [state.settings.soundEnabled])

  const toggleMusic = async () => {
    const audio = audioRef.current
    if (!audio || musicTransitionRef.current) return

    if (isMusicEnabled) {
      playRequestRef.current += 1
      audio.pause()
      setIsMusicEnabled(false)
      return
    }

    musicTransitionRef.current = true
    const requestId = ++playRequestRef.current
    setIsMusicPending(true)
    try {
      if (!state.settings.soundEnabled) {
        const settingResult = updateSettings({ soundEnabled: true })
        if (!settingResult.ok) {
          toast({
            title: "BGMをオンにできませんでした",
            description: "音の設定を保存できません。設定画面の案内を確認してください。",
          })
          return
        }
      }
      await audio.play()
      if (!mountedRef.current || playRequestRef.current !== requestId) return
      setIsMusicEnabled(true)
    } catch {
      if (mountedRef.current && playRequestRef.current === requestId) {
        setIsMusicEnabled(false)
        toast({
          title: "BGMを再生できませんでした",
          description: "ブラウザの音声設定を確認して、もう一度試してください。",
        })
      }
    } finally {
      if (mountedRef.current && playRequestRef.current === requestId) {
        musicTransitionRef.current = false
        setIsMusicPending(false)
      }
    }
  }

  return (
    <>
      <audio ref={audioRef} preload="metadata">
        <source src={assetPath("/sounds/bgm.mp3")} type="audio/mpeg" />
      </audio>

      <header className="site-header">
        <div className="header-inner">
          <h1><Image src={assetPath("/cafe/tora.webp")} alt="" width={52} height={52} priority />美雪の猫ページ</h1>
          <button type="button" data-cue="tap" className="header-coin-button" onClick={onOpenClub} aria-label={`猫クラブを開く。${coins}にゃんコイン`}>
            <Image src={assetPath("/cafe/coin.webp")} width={32} height={32} alt="" /><span>{coins.toLocaleString("ja-JP")}</span>
          </button>
          <div className="header-actions">
            <button
              type="button"
              className="music-button"
              disabled={isMusicPending}
              onClick={toggleMusic}
              aria-busy={isMusicPending}
              aria-label={isMusicPending ? "BGMを準備中" : isMusicEnabled ? "BGMを止める" : "BGMを流す"}
              aria-pressed={isMusicEnabled}
            >
              <Music2 aria-hidden="true" />
            </button>
            <button type="button" className="settings-button" aria-pressed={state.settings.soundEnabled}
              aria-label={state.settings.soundEnabled ? "すべての音を消す" : "音をオンにする"}
              onClick={() => {
                const result = updateSettings({ soundEnabled: !state.settings.soundEnabled })
                if (!result.ok) toast({ title: "音の設定を保存できませんでした" })
              }}>
              {state.settings.soundEnabled ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
            </button>
            <button type="button" data-cue="tap" className="settings-button" onClick={onOpenSettings} aria-label="見やすさと設定を開く">
              <Settings aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>
    </>
  )
}
