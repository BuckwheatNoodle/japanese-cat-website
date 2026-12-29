"use client"

import Image from "next/image"
import { useState } from "react"
import { useProgression } from "./progression-provider"
import { SodaGlass } from "./soda-glass"
import { houseRecipe } from "@/lib/soda"
import styles from "./cafe-home.module.css"
import { ArrowRight, CircleDollarSign, Gamepad2, Heart, PawPrint, Sparkles } from "lucide-react"
import { useSkin } from "@/components/skin-provider"
import type { TabId } from "@/components/bottom-tabs"
import { HomePassport, type ActivityTab } from "@/components/home-passport"
import { assetPath } from "@/lib/utils"

type HeroProps = {
  onNavigate: (tab: TabId) => void
  visitedTabs: ActivityTab[]
  lastActivity: ActivityTab | null
  recommendation: ActivityTab
  coins: number
  onOpenClub: () => void
  onOpenSoda: () => void
}

const greetings = ["ごろごろ…", "そこ、そこ！", "お返しの、すりすり。", "美雪も一緒に遊ぼうよ！"]

export function Hero({ onNavigate, visitedTabs, lastActivity, recommendation, coins, onOpenClub, onOpenSoda }: HeroProps) {
  const { state, dailyMissions } = useProgression()
  const [pets, setPets] = useState(0)
  const finished = dailyMissions.filter((mission) => mission.completed)
  const available = finished.filter((mission) => !mission.claimed).reduce((sum, mission) => sum + mission.reward, 0)
  const featured = state.room.menuCreations.find((item) => item.id === state.room.featuredMenuId)
  const best = state.stats.gameHighScores.soda
  const { skin } = useSkin()

  const activities = [
    { id: "coloring" as const, label: "ぬりえ", image: skin.assets.activityColoring },
    { id: "fortune" as const, label: "占い", image: skin.assets.activityFortune },
    { id: "diary" as const, label: "日記", image: skin.assets.activityDiary },
  ]

  return (
    <section className={"home-screen " + styles.home} aria-labelledby="home-title">
      <h2 id="home-title" className="sr-only">
        美雪のねこカフェ、今日も開店中
      </h2>

      <div className={"hero-art " + styles.window}>
        <Image
          src={skin.assets.hero}
          alt="クリームソーダのある猫カフェで、茶トラ猫を抱っこして笑う美雪"
          fill
          sizes="(max-width: 719px) 100vw, 420px"
          priority
        />
        <button type="button" className={styles.pet} onClick={() => setPets((value) => value + 1)} aria-label="トラちゃんをなでる">
          <span><Heart key={pets} aria-hidden="true" fill="currentColor" /></span>
        </button>
        <span role="status" className={styles.bubble}>
          {pets > 0 && <span key={pets}>{greetings[(pets - 1) % greetings.length]}</span>}
        </span>
      </div>

      <div className={"home-actions " + styles.actions}>
        <button type="button" className={styles.invite} onClick={onOpenSoda}>
          <span className={styles.sample} aria-hidden="true"><SodaGlass recipe={featured ?? houseRecipe} width={108} /></span>
          <span className={styles.inviteCopy}>
            <small><Sparkles size={14} aria-hidden="true" />{best ? "ベスト ★ " + best + " / 9" : "日替わりの注文"}</small>
            <strong>三匹のソーダ屋さん</strong>
            <span>なぞなぞを解いて、三杯作ろう！</span>
          </span>
          <ArrowRight aria-hidden="true" />
        </button>
        <button type="button" className="play-button" onClick={() => onNavigate("games")}>
          <span className="play-icon" aria-hidden="true">
            <Gamepad2 />
          </span>
          <span>ゲームを選ぶ</span>
          <PawPrint className="play-paw" aria-hidden="true" />
        </button>

        <div className="activity-grid" aria-label="ほかの遊び">
          {activities.map((activity) => (
            <button
              key={activity.id}
              type="button"
              className={`activity-card activity-${activity.id}`}
              onClick={() => onNavigate(activity.id)}
            >
              <span className="activity-title">{activity.label}</span>
              <span className="activity-image">
                <Image
                  src={activity.image}
                  alt=""
                  fill
                  sizes="(max-width: 640px) 31vw, 220px"
                />
              </span>
            </button>
          ))}
        </div>

        <button type="button" className="home-club-card" onClick={onOpenClub}>
          <span className="home-club-art" aria-hidden="true">
            <Image src={assetPath("/content/missions/daily-board.webp")} alt="" fill sizes="132px" />
          </span>
          <span className="home-club-copy">
            <small><Sparkles aria-hidden="true" /> MIYUKI CAT CLUB</small>
            <strong>猫クラブ活動ボード</strong>
            <span>ミッション・カフェ編集・いつもの三匹図鑑</span>
            <b><CircleDollarSign aria-hidden="true" /> {available ? available + " コインを受け取りに行く" : coins.toLocaleString("ja-JP") + " にゃんコイン"}</b>
            <span className={styles.missions}>
              今日の達成 {finished.length} / {dailyMissions.length}
              {dailyMissions.map((mission) => <PawPrint key={mission.id} size={16} aria-hidden="true" fill={mission.completed ? "currentColor" : "none"} />)}
            </span>
          </span>
          <ArrowRight className="home-club-arrow" aria-hidden="true" />
        </button>

        <HomePassport
          visitedTabs={visitedTabs}
          lastActivity={lastActivity}
          recommendation={recommendation}
          onNavigate={onNavigate}
        />
      </div>
      <div className="footer-trim" aria-hidden="true">
        <Image src={skin.assets.footerTrim} alt="" fill sizes="(max-width: 640px) 100vw, 820px" />
      </div>

    </section>
  )
}
