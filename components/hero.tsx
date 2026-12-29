"use client"

import Image from "next/image"
import { useEffect, useState } from "react"
import { useProgression } from "./progression-provider"
import { SodaGlass } from "./soda-glass"
import styles from "./cafe-home.module.css"
import { ArrowRight, ChevronRight, Heart, PawPrint, Sparkles } from "lucide-react"
import type { TabId } from "@/components/bottom-tabs"
import { HomePassport, type ActivityTab } from "@/components/home-passport"
import { destination, postcardArt, postcards, tripId } from "@/lib/postcards"
import { assetPath } from "@/lib/utils"

type HeroProps = {
  pets: number[]
  onPet: (index: number) => void
  onNavigate: (tab: TabId) => void
  visitedTabs: ActivityTab[]
  lastActivity: ActivityTab | null
  recommendation: ActivityTab
  onOpenClub: () => void
  onOpenSoda: () => void
  onOpenSky: () => void
  onOpenTrip: () => void
}

const cats = [
  { id: "tora", name: "トラちゃん", lines: ["ごろごろ…", "そこ、そこ！", "もう一回なでて！"] },
  { id: "kiki", name: "キキ", lines: ["にゃっ。見つかった！", "ひげがくすぐったいよ。", "すりすり…"] },
  { id: "fuwa", name: "フワ", lines: ["ふにゃあ〜", "手、あったかいね。", "ねむくなっちゃった…"] },
] as const

const activities = [
  { id: "games", label: "ゲームを選ぶ", short: "ゲーム" },
  { id: "coloring", label: "ぬりえ", short: "ぬりえ" },
  { id: "fortune", label: "占い", short: "占い" },
  { id: "diary", label: "日記", short: "日記" },
] as const

export function Hero({ pets, onPet, onNavigate, visitedTabs, lastActivity, recommendation, onOpenClub, onOpenSoda, onOpenTrip, onOpenSky }: HeroProps) {
  const { state, dailyMissions } = useProgression()
  const [speaking, setSpeaking] = useState<number | null>(null)
  const greeted = pets.filter(Boolean).length

  useEffect(() => {
    if (speaking === null) return
    const timer = window.setTimeout(() => setSpeaking(null), 2400)
    return () => window.clearTimeout(timer)
  }, [speaking, pets])
  const finished = dailyMissions.filter((mission) => mission.completed)
  const available = finished.filter((mission) => !mission.claimed).reduce((sum, mission) => sum + mission.reward, 0)
  const featured = state.room.menuCreations.find((item) => item.id === state.room.featuredMenuId)
  const today = destination(state.daily.date)
  const letters = postcards.filter((card) => state.stats.gameHighScores[tripId(card)]).length
  const best = state.stats.gameHighScores.soda

  return (
    <section className={styles.home} aria-labelledby="home-title">
      <div className={styles.scene}>
        <div className={styles.window}>
          <Image src={assetPath("/cafe/family.webp")}
            alt="美雪がトラちゃんを抱っこして、キキとフワとカフェでお出迎え"
            fill sizes="(max-width: 779px) 100vw, 600px" priority />
          {cats.map((cat, index) => (
            <button type="button" key={cat.id} className={styles.pet} data-cue={cat.id}
              aria-label={cat.name + "をなでる"}
              onClick={() => {
                setSpeaking(index)
                onPet(index)
              }}>
              <span data-loved={pets[index] > 0}>
                <Heart aria-hidden="true" fill={pets[index] ? "currentColor" : "none"} />
              </span>
              {speaking === index && (
                <span key={pets[index]} className={styles.burst} aria-hidden="true">
                  <Heart fill="currentColor" /><Sparkles /><Heart fill="currentColor" />
                </span>
              )}
            </button>
          ))}
          <div className={styles.reaction} role="status">
            {speaking !== null && <span key={pets.join("-")}>
              {cats[speaking].lines[(pets[speaking] - 1) % 3]}
            </span>}
          </div>
        </div>
        <div className={styles.welcome}>
          <div className={styles.pat}>
            <Heart size={16} fill="currentColor" aria-hidden="true" />
            {greeted === 3 ? "三匹ともごきげん！" : "ねこをなでてみてね"}
            <b>{greeted} / 3</b>
          </div>
          <h2 id="home-title">
            <span className="sr-only">美雪のねこカフェ、今日も開店中</span>
            <span aria-hidden="true">きょうは何して<br /><em>あそぶ？</em><PawPrint fill="currentColor" /></span>
          </h2>
          <button type="button" data-cue="shine" className={styles.sky} onClick={onOpenSky}>
            <Image src={assetPath("/cafe/sky.webp")} alt="" width={240} height={160} />
            <span><small>3D アクション</small><strong>にゃんこスカイダッシュ</strong></span>
            <ArrowRight aria-hidden="true" />
          </button>
          <div className={styles.offers}>
            <button type="button" data-cue="fizz" className={styles.invite} onClick={onOpenSoda}>
              <span className={styles.sample} aria-hidden="true">
                {featured ? <SodaGlass recipe={featured} width={124} /> : <Image src={assetPath("/cafe/game-soda.webp")} alt="" width={124} height={124} />}
              </span>
              <span className={styles.inviteCopy}>
                <strong>三匹のソーダ屋さん</strong>
                <small>{best ? "ベスト ★ " + best + " / 9" : "日替わりの注文"}<ArrowRight size={14} aria-hidden="true" /></small>
              </span>
            </button>
            <button type="button" data-cue="soft" className={styles.invite} onClick={onOpenTrip}>
              <span className={styles.print} aria-hidden="true">
                <Image src={assetPath(postcardArt(today))} alt="" width={96} height={96} />
              </span>
              <span className={styles.inviteCopy}>
                <strong>旅する絵はがき</strong>
                <small>{letters ? "手紙 " + letters + " / 6" : "絵合わせパズル"}<ArrowRight size={14} aria-hidden="true" /></small>
              </span>
            </button>
          </div>
        </div>
      </div>

      <div className={styles.activities}>
        {activities.map((item) => (
          <button key={item.id} type="button" data-cue="tap" aria-label={item.label} onClick={() => onNavigate(item.id)}>
            <Image src={assetPath("/cafe/" + item.id + ".webp")} alt="" width={94} height={94} />
            <strong>{item.short}</strong><ChevronRight aria-hidden="true" />
          </button>
        ))}
      </div>

      <button type="button" className={styles.club} data-cue="tap" onClick={onOpenClub}>
        <Image src={assetPath("/cafe/cafe.webp")} alt="" width={110} height={110} />
        <span>
          <strong>猫クラブ</strong>
          <small>{available ? available + " コインを受け取りに行く" : "ミッション・カフェ編集・三匹図鑑"}</small>
        </span>
        <span className={styles.missions}>
          <span>今日の達成 {finished.length} / {dailyMissions.length}</span>
          <span>{dailyMissions.map((mission) => <PawPrint key={mission.id} aria-hidden="true" fill={mission.completed ? "currentColor" : "none"} />)}</span>
        </span>
        <ChevronRight aria-hidden="true" />
      </button>
      <div className={styles.log}>
        <HomePassport
          visitedTabs={visitedTabs}
          lastActivity={lastActivity}
          recommendation={recommendation}
          onNavigate={onNavigate}
        />
      </div>
    </section>
  )
}
