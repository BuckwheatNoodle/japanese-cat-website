"use client"

import Image from "next/image"
import { useEffect, useRef, useState } from "react"
import { BookHeart, Check, Download, Eye, Lightbulb, Mail, MapPin, Puzzle, RotateCcw, Star } from "lucide-react"
import { useProgression } from "./progression-provider"
import { deal, destination, postcardArt, postcards, tripId, type Postcard, type Side } from "@/lib/postcards"
import { createEventId } from "@/lib/progression"
import { assetPath } from "@/lib/utils"
import css from "./postcard.module.css"

type Screen = "album" | "play" | "letter"
const sides: Side[] = [2, 3, 4]

export function PostcardGame() {
  const { state, recordEvent } = useProgression()
  const scores = state.stats.gameHighScores
  const today = destination(state.daily.date)
  const [side, setSide] = useState<Side>(() => ({ gentle: 2, standard: 3, challenge: 4 } as const)[state.settings.difficulty])
  const [card, setCard] = useState(today)
  const [screen, setScreen] = useState<Screen>("album")
  const [result, setResult] = useState<{ moves: number; saved: boolean } | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const lastCard = useRef<HTMLButtonElement>(null)
  const entered = useRef(false)
  const total = postcards.filter((item) => scores[tripId(item)]).length

  useEffect(() => {
    if (!entered.current) {
      entered.current = true
      return
    }
    if (screen === "album") {
      lastCard.current?.focus()
    } else {
      heading.current?.focus({ preventScroll: true })
      heading.current?.closest("section")?.scrollIntoView({ block: "start" })
    }
  }, [screen])

  function open(item: Postcard, next: Screen) {
    setResult(null)
    setCard(item)
    setScreen(next)
  }

  function finish(moves: number, eventId: string) {
    const saved = recordEvent({
      type: "game.completed", gameId: tripId(card), eventId, occurredAt: new Date().toISOString(),
      score: side * side, won: true,
    })
    setResult({ moves, saved })
    setScreen("letter")
  }

  const album = screen === "album"
  return (
    <section className={css.paper} aria-labelledby="trip-title">
      <div className={css.head}>
        <div>
          <p><MapPin size={16} aria-hidden="true" />{album ? "三匹の旅だより" : screen === "play" ? card.cat + "の旅" : "旅の絵はがき"}</p>
          <h2 id="trip-title" ref={heading} tabIndex={-1}>{album ? "旅する絵はがき" : card.title}</h2>
        </div>
        {album ? <strong className={css.count}><Mail size={17} aria-hidden="true" />{total} / 6 通</strong> :
          <button type="button" data-cue="tap" onClick={() => setScreen("album")}><BookHeart size={18} aria-hidden="true" />一覧へ</button>}
      </div>
      {album && <>
        <div className={css.setup}>
          <p>{total === postcards.length ? "三匹からの手紙が全部そろったよ！" : "絵を完成させると、ねこから手紙が届くよ。"}</p>
          <div role="group" aria-label="ピースの数">
            {sides.map((size) => <button key={size} type="button" data-cue="tap"
              aria-pressed={size === side} onClick={() => setSide(size)}>{size * size}ピース</button>)}
          </div>
        </div>
        <div className={css.album}>
          {[today, ...postcards.filter((item) => item !== today)].map((item) => {
            const best = scores[tripId(item)]
            return (
              <div className={css.print} key={item.id}>
                <button type="button" data-cue="soft" ref={card === item ? lastCard : undefined}
                  aria-label={item.title + "で遊ぶ、" + side * side + "ピース"} onClick={() => open(item, "play")}>
                  <span className={css.cover}>
                    <Image src={assetPath(postcardArt(item))} width={320} height={320} alt={item.scene} />
                    {!!best && <small className={css.badge}><Check size={13} aria-hidden="true" />{best}ピース</small>}
                    {item === today && <small><Star size={13} fill="currentColor" aria-hidden="true" />今日の旅</small>}
                  </span>
                  <strong>{item.title}</strong>
                  <span><Puzzle size={14} aria-hidden="true" />{best ? "もう一度遊ぶ" : "遊ぶ"}</span>
                </button>
                {!!best && <button type="button" className={css.read} aria-label={item.title + "の手紙を読む、最高" + best + "ピース"}
                  onClick={() => open(item, "letter")} data-cue="soft"><Mail size={15} aria-hidden="true" />手紙を読む</button>}
              </div>
            )
          })}
        </div>
      </>}
      {screen === "play" && <Board side={side} card={card} finish={finish} />}
      {screen === "letter" && (
        <Letter card={card} moves={result?.moves} failed={result?.saved === false}
          replay={() => open(card, "play")} side={side} />
      )}
    </section>
  )
}

function Board({ card, side, finish }: { card: Postcard; side: Side; finish: (moves: number, eventId: string) => void }) {
  const [pieces, setPieces] = useState(() => deal(side))
  const [eventId] = useState(() => createEventId("trip"))
  const [selected, select] = useState<number | null>(null)
  const [moves, setMoves] = useState(0)
  const [preview, show] = useState(false)
  const [hint, setHint] = useState<number | null>(null)
  const [error, setError] = useState(false)
  const src = assetPath(postcardArt(card))
  const matched = pieces.filter((piece, i) => piece === i).length
  const guide = hint ?? selected ?? pieces.findIndex((piece, i) => piece !== i)
  const location = (i: number) => (Math.floor(i / side) + 1) + "行" + (i % side + 1) + "列"
  const message = hint !== null ? location(guide) + "と" + location(pieces[guide]) + "を交換しよう。" :
    selected !== null ? "入れかえる相手を選んでね。" : "ピースを2枚選んで、入れかえよう。"

  function choose(index: number) {
    if (pieces[index] === index || preview) return
    if (selected === null || selected === index) {
      if (index !== guide && index !== pieces[guide]) setHint(null)
      select(selected === index ? null : index)
      return
    }
    const next = [...pieces]
    next[index] = pieces[selected]
    next[selected] = pieces[index]
    if (next.every((piece, i) => i === piece)) return finish(moves + 1, eventId)
    setPieces(next)
    select(null)
    setMoves(moves + 1)
    setHint(null)
  }

  return (
    <div className={css.play}>
      <div className={css.board} data-testid="trip-board" role="group" aria-label="絵合わせパズル">
        <Image fill src={src} alt={card.scene} sizes="506px" priority onError={() => setError(true)} />
        {!preview && !error && pieces.map((piece, index) => {
          const fixed = piece === index
          const suggested = hint !== null && (index === guide || index === pieces[guide])
          const correct = selected !== null && (selected === piece || pieces[selected] === index)
          const wins = correct && matched === pieces.length - 2 && index !== selected
          return <button type="button" key={piece} aria-pressed={selected === index} aria-disabled={fixed}
            aria-label={location(index) + (fixed ? "、正解" : "、" + location(piece) + "の絵")}
            data-cue={wins ? "shine" : correct ? "fizz" : "tap"}
            data-hint={suggested} onClick={() => choose(index)}
            style={{
              width: 100 / side + "%", height: 100 / side + "%",
              transform: "translate(" + index % side * 100 + "%," + Math.floor(index / side) * 100 + "%)",
              backgroundImage: "url(" + JSON.stringify(src) + ")",
              backgroundSize: side * 100 + "%",
              backgroundPosition: piece % side * 100 / (side - 1) + "% " + Math.floor(piece / side) * 100 / (side - 1) + "%",
            }}>
            {fixed && <Check size={20} strokeWidth={4} aria-hidden="true" />}
          </button>
        })}
      </div>
      <div className={css.instructions}>
        <div className={css.reference} aria-hidden="true">
          <Image src={src} width={208} height={208} alt="" />
          <span>完成図</span>
        </div>
        <div className={css.status}><span><Check size={17} aria-hidden="true" />{matched} / {pieces.length} 枚</span><span>{moves} 手</span></div>
        <p role="status">{error ? "絵を読み込めませんでした。一覧からもう一度開いてね。" : preview ? "お手本を見ているよ。" : message}</p>
        <div className={css.tools}>
          <button type="button" aria-pressed={preview} data-cue="soft" onClick={() => show(!preview)}><Eye size={18} aria-hidden="true" />{preview ? "絵に戻る" : "お手本"}</button>
          <button type="button" aria-pressed={hint !== null} data-cue="tap" onClick={() => { show(false); setHint(hint === null ? guide : null) }}><Lightbulb size={18} aria-hidden="true" />ヒント</button>
        </div>
      </div>
    </div>
  )
}

function Letter({ card, moves, failed, replay, side }: {
  card: Postcard; moves?: number; failed: boolean; replay: () => void; side: Side
}) {
  const print = useRef<HTMLImageElement>(null)
  const [error, setError] = useState(false)
  async function download() {
    if (!print.current) return
    const picture = print.current
    try {
      await picture.decode()
      const canvas = document.createElement("canvas")
      canvas.width = 1080
      canvas.height = 1496
      const pen = canvas.getContext("2d")
      if (!pen) throw new Error()
      pen.fillStyle = "#fffaf0"
      pen.fillRect(0, 0, 1080, 1496)
      for (let x = -24; x < 1100; x += 36) {
        pen.fillStyle = x % 72 === 12 ? "#cb575e" : "#478786"
        pen.fillRect(x, 0, 20, 15)
        pen.fillRect(x, 1481, 20, 15)
      }
      pen.drawImage(picture, 34, 40, 1012, 1012)
      pen.fillStyle = "#9b3944"
      pen.font = "bold 54px sans-serif"
      pen.fillText(card.title, 68, 1140)
      pen.font = "bold 34px sans-serif"
      pen.textAlign = "right"
      pen.fillText(card.cat + "より", 1010, 1140)
      pen.textAlign = "left"
      pen.fillStyle = "#442e21"
      pen.font = "42px sans-serif"
      card.letter.forEach((line, index) => pen.fillText(line, 68, 1226 + index * 71, 950))
      pen.font = "bold 26px sans-serif"
      pen.fillStyle = "#38645c"
      pen.fillText("美雪の猫ページ　／　旅する絵はがき", 68, 1440)
      const link = document.createElement("a")
      link.download = "miyuki-" + card.id + ".png"
      link.href = canvas.toDataURL("image/png")
      link.click()
      setError(false)
    } catch { setError(true) }
  }

  return <div className={css.play}>
    <Image className={css.picture} ref={print} src={assetPath(postcardArt(card))} width={506} height={506} alt={card.scene} priority />
    <div className={css.letter}>
      {moves && <strong role="status"><Star fill="currentColor" size={18} aria-hidden="true" />{moves}手で完成！</strong>}
      <div className={css.note}>
        {card.letter.map((line) => <p key={line}>{line}</p>)}
        <b>{card.cat}より</b>
      </div>
      {failed && <p role="alert">記録を残せなかったよ。画像は保存できるよ。</p>}
      <button type="button" onClick={download} data-cue="soft"><Download size={18} aria-hidden="true" />絵はがきを保存</button>
      {error && <p role="alert">画像を保存できませんでした。もう一度試してね。</p>}
      <button type="button" onClick={replay} data-cue="tap"><RotateCcw size={16} aria-hidden="true" />{side * side}ピースで遊ぶ</button>
    </div>
  </div>
}
