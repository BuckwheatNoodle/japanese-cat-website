"use client"

import Image from "next/image"
import { useEffect, useRef, useState } from "react"
import { ArrowRight, ChefHat, Lightbulb, RotateCcw, Star, Store, Trophy } from "lucide-react"
import { useProgression } from "./progression-provider"
import { FeatureDrink, IngredientPicker } from "./cafe-menu-maker"
import { SodaGlass } from "./soda-glass"
import { createEventId, getLocalDateKey } from "@/lib/progression"
import { assetPath } from "@/lib/utils"
import { houseRecipe, layers, menuId, mismatches, orderClue, ordersFor, points, staff, titles, type Recipe } from "@/lib/soda"
import css from "./soda.module.css"

export function SodaGame({ onOpenRoom }: { onOpenRoom: () => void }) {
  const [shift, setShift] = useState(0)
  return <Shift key={shift} replay={shift} onReplay={() => setShift(shift + 1)} onOpenRoom={onOpenRoom} />
}

function Shift({ replay, onReplay, onOpenRoom }: { replay: number; onReplay: () => void; onOpenRoom: () => void }) {
  const { state, recordEvent } = useProgression()
  const [orders] = useState(() => ordersFor(getLocalDateKey(), replay))
  const [round, setRound] = useState(0)
  const [draft, setDraft] = useState<Recipe>(houseRecipe)
  const [hint, setHint] = useState(false)
  const [misses, setMisses] = useState(0)
  const [feedback, setFeedback] = useState("")
  const [stars, setStars] = useState<number[]>([])
  const [saved, setSaved] = useState(true)
  const [eventId] = useState(() => createEventId("soda"))
  const heading = useRef<HTMLHeadingElement>(null)
  const guest = staff[round]
  const order = orders[round]
  const served = stars.length > round
  const done = stars.length === orders.length
  const total = stars.reduce((sum, value) => sum + value, 0)
  const best = state.stats.gameHighScores.soda ?? 0

  useEffect(() => {
    if (round || served || replay) {
      heading.current?.focus({ preventScroll: true })
      heading.current?.scrollIntoView({ block: "start" })
    }
  }, [round, served, replay])

  function serve() {
    if (served || feedback) return
    const wrong = mismatches(draft, order)
    if (wrong.length) {
      setMisses(misses + 1)
      setFeedback(wrong.map((key) => titles[key]).join("・") + "をもう一度見てみよう。")
      return
    }
    const earned = points(misses, hint)
    setStars([...stars, earned])
    if (round === orders.length - 1) {
      setSaved(recordEvent({
        type: "game.completed", gameId: "soda", eventId, occurredAt: new Date().toISOString(),
        score: total + earned, won: true,
      }))
    }
  }

  function next() {
    setHint(false)
    setFeedback("")
    setMisses(0)
    setRound(round + 1)
  }

  return (
    <section className={css.shop} aria-labelledby="soda-title">
      <header>
        <span><ChefHat size={18} aria-hidden="true" /> 美雪のねこカフェ</span>
        <span><Trophy size={16} aria-hidden="true" /> ベスト {best} / 9</span>
      </header>
      <h2 id="soda-title" ref={heading} tabIndex={-1}>{done ? "三杯できあがり！" : "三匹のソーダ屋さん"}</h2>
      <ol className={css.queue}>
        {staff.map((cat, index) => (
          <li key={cat.name} aria-current={round === index && !done ? "step" : undefined}>
            {cat.name}
            {stars[index] ? <span>★ × {stars[index]}</span> : <span>{index + 1}杯目</span>}
          </li>
        ))}
      </ol>

      {done ? (
        <div className={css.result}>
          <div className={css.confetti} aria-hidden="true">{Array.from({ length: 14 }, (_, index) => <i key={index} />)}</div>
          <h3 role="status">{total === 9 ? "満点のソーダ職人！" : "今日もおつかれさま！"}　★ {total} / 9</h3>
          <p>{saved ? "三匹と作った一杯を選んで、カフェに飾ろう。" : "記録を保存できませんでした。設定で記録の状態を確認してね。"}</p>
          <div className={css.tray}>
            {orders.map((recipe, index) => (
              <button key={menuId(recipe)} type="button" aria-pressed={menuId(recipe) === menuId(draft)} onClick={() => setDraft(recipe)}>
                <SodaGlass recipe={recipe} width={112} />
                {staff[index].name}
              </button>
            ))}
          </div>
          <FeatureDrink key={menuId(draft)} recipe={draft} />
          <button type="button" className={css.secondary} onClick={onOpenRoom}><Store size={18} />カフェ編集室へ</button>
          <button type="button" className={css.secondary} data-cue="fizz" onClick={onReplay}><RotateCcw size={18} />別の注文で遊ぶ</button>
        </div>
      ) : (
        <>
          <div className={css.guest}>
            <Image src={assetPath(["/cafe/tora.webp", "/cafe/kiki.webp", "/cafe/fuwa.webp"][round])} alt="" width={72} height={72} />
            <p><strong>{guest.name}</strong>{served ? guest.thanks : guest.line}</p>
          </div>
          <div className={css.workspace}>
            <div className={css.counter}>
              <div className={css.glass} key={menuId(draft)}><SodaGlass recipe={draft} /></div>
              <div className={css.ticket}>
                <h3>{served ? "注文どおり！" : "ご注文メモ"}</h3>
                <dl>
                  {layers.map((key) => (
                    <div key={key}>
                      <dt>{titles[key]}</dt>
                      <dd>{orderClue(order, key, round, hint || served)}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
            <div className={css.controls}>
              {served ? (
                <div className={css.result}>
                  <strong role="status">{stars[round]}つ星の一杯！</strong>
                  <button type="button" className={css.primary} data-cue="tap" onClick={next}>次の注文へ <ArrowRight size={18} /></button>
                </div>
              ) : (
                <>
                  <div className={css.hints}>
                    <span><Star size={16} fill="currentColor" /> この一杯は星{points(misses, hint)}つ</span>
                    {round > 0 && (
                      <button type="button" disabled={hint} onClick={() => setHint(true)}>
                        <Lightbulb size={16} />{hint ? "材料名を表示中" : "材料名を見る" + (points(misses, hint) > 1 ? "（★−1）" : "")}
                      </button>
                    )}
                  </div>
                  <IngredientPicker recipe={draft} onChange={(recipe) => {
                    if (menuId(recipe) !== menuId(draft)) setFeedback("")
                    setDraft(recipe)
                  }} />
                  <p role="status" className={css.feedback}>{feedback || "メモに合わせて、材料を選んでね。"}</p>
                  <button type="button" data-cue={mismatches(draft, order).length ? "soft" : "shine"} className={css.primary} aria-disabled={Boolean(feedback)} onClick={serve}>{guest.name}に渡す <ArrowRight size={18} /></button>
                  <p className={css.rules}>一杯につき星3つからスタート。お直しやヒントで星が1つ減るよ。何度やり直しても最後の星は残るよ。</p>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  )
}
