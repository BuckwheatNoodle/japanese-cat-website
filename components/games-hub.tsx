"use client"

import dynamic from "next/dynamic"
import Image from "next/image"
import { useEffect, useRef, useState } from "react"
import { ArrowLeft, BrainCircuit, Camera, ChefHat, ChevronRight, Backpack, Swords, MoonStar, Layers, Lightbulb, Rocket, Puzzle, PawPrint, WandSparkles } from "lucide-react"
import { assetPath } from "@/lib/utils"

const PostcardGame = dynamic(() => import("./postcard-game").then((m) => m.PostcardGame), { loading: () => <p role="status">旅の支度をしています…</p> })
const SodaGame = dynamic(() => import("./soda-game").then((m) => m.SodaGame), { loading: () => <p role="status">カフェの開店準備中…</p> })
const CatGame = dynamic(() => import("@/components/cat-game").then((m) => m.CatGame))
const CatQuiz = dynamic(() => import("@/components/cat-quiz").then((m) => m.CatQuiz))
const CatBreedQuiz = dynamic(() => import("@/components/cat-breed-quiz").then((m) => m.CatBreedQuiz))
const CatMemoryGame = dynamic(() => import("@/components/cat-memory-game").then((m) => m.CatMemoryGame))
const CatSimonGame = dynamic(() => import("@/components/cat-simon-game").then((m) => m.CatSimonGame))
const NaokunTransformGame = dynamic(() => import("@/components/naokun-transform-game").then((m) => m.NaokunTransformGame))

type GameDef = {
  id: string
  title: string
  description: string
  detail: string
  icon: React.ElementType
  tone: "coral" | "mint" | "butter" | "lavender" | "blush"
  component: React.ComponentType | null
  artSrc?: string
}

const GAMES: GameDef[] = [
  { id:"shop", title:"にゃんこ魔法雑貨店", description:"カバンの中に魔法の道具を並べて、最強の組み合わせを発見！", detail:"配置パズル・全12階", icon:Backpack, tone:"butter", component:null },
  { id:"survivor", title:"にゃんこ夜ふかしサバイバー", description:"おばけの群れをすり抜けて、夜明けまで駆け抜けよう", detail:"3Dサバイバル・武器進化", icon:MoonStar, tone:"lavender", component:null },
  { id:"guild", title:"ねこねこ冒険団", description:"仲間を集めて隊列を組もう。3匹そろえて進化！", detail:"チーム戦・12の職業", icon:Swords, tone:"mint", component:null },
  {
    id: "sky",
    title: "にゃんこスカイダッシュ",
    description: "星に乗って空を大冒険！ かみなり雲を飛びこえよう",
    detail: "3Dアクション・3コース",
    tone: "lavender",
    icon: Rocket,
    component: null,
    artSrc: "/cafe/sky.webp",
  },
  {
    id: "rescue",
    title: "保護ねこゲーム",
    description: "トラちゃん・フワ・キキを見分けて保護。犬は見送る",
    detail: "反射神経・コンボ競技",
    icon: PawPrint,
    tone: "coral",
    component: CatGame,
  },
  {
    id: "soda",
    title: "三匹のソーダ屋さん",
    description: "なぞなぞを解いて、三匹の注文にぴったりの一杯を作ろう",
    detail: "日替わり3杯・全81通り",
    icon: ChefHat,
    tone: "mint",
    component: null,
  },
  {
    id: "trip",
    title: "旅する絵はがき",
    description: "絵をつなげて、旅先の三匹から手紙をもらおう",
    detail: "パズル全6枚・3段階",
    icon: Puzzle,
    tone: "blush",
    component: PostcardGame,
    artSrc: "/cafe/trip-0.webp",
  },
  {
    id: "quiz",
    title: "にゃんこクイズ",
    description: "猫のふしぎを学べる4択",
    detail: "5問・10問検定",
    icon: BrainCircuit,
    tone: "mint",
    component: CatQuiz,
  },
  {
    id: "breed",
    title: "ねこ品種クイズ",
    description: "耳や毛並みから品種を当てよう",
    detail: "観察力テスト",
    icon: Camera,
    tone: "butter",
    component: CatBreedQuiz,
  },
  {
    id: "memory",
    title: "にゃんこ神経衰弱",
    description: "ペアを見つけて記録に挑戦",
    detail: "3段階・タイム記録",
    icon: Layers,
    tone: "lavender",
    component: CatMemoryGame,
  },
  {
    id: "simon",
    title: "記憶力チャレンジ",
    description: "光る順番を記憶して再現",
    detail: "到達レベルを記録",
    icon: Lightbulb,
    tone: "blush",
    component: CatSimonGame,
  },
  {
    id: "naokun-transform",
    title: "なおくん変身セレクト",
    description: "条件を読み、12のお題に最適な変身を選択",
    detail: "誤答36通りにも専用オチ",
    icon: WandSparkles,
    tone: "mint",
    component: NaokunTransformGame,
    artSrc: "/content/collections/naokun/poop-cloud.webp",
  },
]

type GamesHubProps = {
  onQuest: (game:"shop"|"survivor"|"guild")=>void
  route: "games" | "soda" | "trip"
  onOpenSky: () => void
  onOpenTrip: () => void
  onOpenSoda: () => void
  onBack: () => void
  onOpenRoom: () => void
}

export function GamesHub({ route, onQuest, onOpenSky, onOpenTrip, onOpenSoda, onBack, onOpenRoom }: GamesHubProps) {
  const [localGame, setSelectedGame] = useState<string | null>(null)
  const selectedGame = route === "games" ? localGame : route
  const backButtonRef = useRef<HTMLButtonElement | null>(null)
  const gameButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const returnToGameRef = useRef<string | null>(null)

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      if (selectedGame) {
        backButtonRef.current?.focus()
      } else if (returnToGameRef.current) {
        gameButtonRefs.current[returnToGameRef.current]?.focus()
      }
    })

    return () => window.cancelAnimationFrame(frame)
  }, [selectedGame])

  const selectGame = (gameId: string | null) => {
    if (gameId) returnToGameRef.current = gameId
    if (gameId==="shop" || gameId==="survivor" || gameId==="guild") return onQuest(gameId)
    if (gameId === "soda") return onOpenSoda()
    if (gameId === "sky") return onOpenSky()
    if (gameId === "trip") return onOpenTrip()
    if (route !== "games") return onBack()
    setSelectedGame(gameId)
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      || document.documentElement.dataset.miyukiMotion === "reduced"
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" })
  }

  if (selectedGame) {
    const game = GAMES.find((item) => item.id === selectedGame)!
    const GameComponent = game.component
    return (
      <section data-testid="game-expanded" className="game-expanded" aria-label={game.title}>
        <button ref={backButtonRef} type="button" data-cue="tap" data-testid="game-back-button" className="back-button" onClick={() => selectGame(null)}>
          <ArrowLeft aria-hidden="true" />
          ゲーム一覧に戻る
        </button>
        {GameComponent ? <GameComponent /> : <SodaGame onOpenRoom={onOpenRoom} />}
      </section>
    )
  }

  return (
    <section className="feature-screen games-screen" aria-labelledby="games-title">
      <div className="screen-hero screen-hero-games">
        <div>
          <p className="screen-kicker">{GAMES.length}つのゲーム</p>
          <h2 id="games-title">ゲーム攻略室</h2>
          <p>今日はどれで遊ぶ？</p>
        </div>
        <div className="screen-hero-cat" aria-hidden="true">
          <Image src={assetPath("/cafe/games.webp")} alt="" fill sizes="120px" />
        </div>
      </div>

      <div className="game-list-grid">
        {GAMES.map((game) => {
          const Icon = game.icon
          return (
            <button
              key={game.id}
              ref={(node) => { gameButtonRefs.current[game.id] = node }}
              type="button"
              data-cue={game.id === "soda" ? "fizz" : "tap"}
              data-testid="game-card"
              className="game-choice"
              data-tone={game.tone}
              onClick={() => selectGame(game.id)}
            >
              <span className="game-choice-art" data-game={game.id} aria-hidden="true">
                <Image src={assetPath(game.artSrc ?? "/cafe/game-" + game.id + ".webp")} alt="" fill sizes="(max-width: 559px) 120px, 280px" />
                <span className="game-choice-icon"><Icon /></span>
              </span>
              <span className="game-choice-copy">
                <strong>{game.title}</strong>
                <span>{game.description}</span>
                <span className="game-choice-detail">{game.detail}</span>
              </span>
              <span className="game-choice-arrow" aria-hidden="true"><ChevronRight /></span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
