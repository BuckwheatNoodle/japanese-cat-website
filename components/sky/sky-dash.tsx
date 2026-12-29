"use client"

import Image from "next/image"
import { useEffect, useRef, useState } from "react"
import { ArrowLeft, ArrowRight, ArrowUp, ChevronLeft, ChevronRight, Heart, Home, Pause, Play, RotateCcw, Sparkles, Star, Trophy, Volume2, VolumeX, Zap } from "lucide-react"
import { useProgression } from "../progression-provider"
import { assetPath } from "@/lib/utils"
import { createEventId } from "@/lib/progression"
import { SkyRace, skies, pilots, raceKey, turboTime, type Action, type Effect } from "@/lib/sky-race"
import { createWorld } from "./world"
import { SkyAudio } from "./sound"
import css from "./sky.module.css"

type Props = { onBack: () => void; onHome: () => void }

function snapshot(r: SkyRace) {
  return { status: r.status, score: r.score, hearts: r.lives, chain: r.chain, stars: r.stars,
    turbo: r.turbo, meters: Math.floor(r.distance), lane: r.lane }
}

export function SkyDash({ onBack, onHome }: Props) {
  const { state, recordEvent, updateSettings } = useProgression()
  const [course, setCourse] = useState(0)
  const [pilot, setPilot] = useState(0)
  const [audio] = useState(() => new SkyAudio())
  const [failed, setFailed] = useState(false)
  const [record, setRecord] = useState(false)
  const [saved, setSaved] = useState(true)
  const [note, setNote] = useState("")
  const [hud, setHud] = useState(() => snapshot(new SkyRace(0,()=>{})))
  const [ready, setReady] = useState(false)
  const previousBest = useRef(0)
  const canvas = useRef<HTMLCanvasElement>(null)
  const race = useRef<SkyRace | null>(null)
  const settings = state.settings
  const current = useRef({ settings, recordEvent })
  const drag = useRef<{x:number; y:number} | null>(null)
  const spin = useRef({ yaw:0, start:0, held:false })
  const active = hud.status === "running"
  const menu = hud.status === "ready"
  const paused = hud.status === "paused"
  const won = hud.status === "won"
  const best = state.stats.gameHighScores[raceKey(course)] ?? 0

  useEffect(() => {
    current.current = { settings, recordEvent }
    audio.gain = settings.soundEnabled ? settings.sfxVolume : 0
    if (!audio.gain) audio.dispose()
  },[settings,recordEvent,audio])
  useEffect(() => () => audio.dispose(),[audio])

  useEffect(() => {
    const el = canvas.current!
    let frame = 0, last = 0, clock = 0, published = 0, burst = 0, notice = 0
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    function signal(effect: Effect) {
      audio.play(effect)
      if (effect === "star" || effect === "heal" || effect === "turbo") burst = .32
      const text = effect === "heal" ? "ハートをゲット！" : effect === "ouch" ? "いたっ！" : ""
      if (text) { setNote(text); notice = .8 }
    }
    const r = new SkyRace(course,signal)
    race.current = r
    const turn = spin.current
    turn.held = false
    turn.yaw = 0
    setHud(snapshot(r))
    setNote("")
    setSaved(true)
    let world: ReturnType<typeof createWorld>
    try {
      world = createWorld(el,r,pilot)
    } catch {
      setFailed(true)
      return
    }
    function pause() {
      if (r.status === "running") { r.status = "paused"; setHud(snapshot(r)) }
    }
    function lost(event: Event) {
      event.preventDefault()
      pause()
      cancelAnimationFrame(frame)
      setFailed(true)
    }
    function visibility() { if (document.hidden) pause() }
    function key(event: KeyboardEvent) {
      if (event.metaKey || event.altKey || event.ctrlKey || event.repeat) return
      if (event.key === "Escape" || event.code === "KeyP") {
        if (r.status === "paused") { r.status = "running"; setHud(snapshot(r)) }
        else pause()
        return
      }
      if (r.status !== "running") return
      const actions: Record<string,Action> = { ArrowLeft:"left", ArrowRight:"right", ArrowUp:"jump", Space:"jump", KeyA:"left", KeyD:"right", KeyW:"jump" }
      const action = actions[event.code]
      if (!action) return
      event.preventDefault()
      r.act(action)
    }
    let slowFrames = 0
    let drawnPhase: SkyRace['status'] | undefined
    function draw(now: number) {
      frame = requestAnimationFrame(draw)
      const reduce = media.matches || current.current.settings.reducedMotion
      const playing = r.status === "running"
      if (drawnPhase === r.status && !playing && (r.status === "paused" || reduce)) { last = now; return }
      if (!playing && drawnPhase === r.status && now-last<32) return
      const seconds = last ? Math.min(.1,Math.max(0,(now-last)/1000)) : 0
      last = now
      clock += seconds
      burst = Math.max(0,burst-seconds)
      if (notice && (notice -= seconds) <= 0) { notice = 0; setNote("") }
      if (playing) {
        slowFrames = seconds > .044 ? slowFrames + 1 : Math.max(0, slowFrames - 1)
        if (slowFrames === 10) { world.simplify(); slowFrames = 0 }
        r.advance(seconds)
        if (r.status === "lost" || r.status === "won") {
          setRecord(r.score > previousBest.current)
          setSaved(current.current.recordEvent({
            type: "game.completed", gameId: raceKey(course), score: r.score,
            eventId: createEventId("sky"), occurredAt: new Date().toISOString(), won: r.status === "won",
          }))
        }
        if (r.status !== "running" || now - published > 50) { setHud(snapshot(r)); published = now }
      }
      if (!turn.held) turn.yaw *= Math.exp(-seconds*5)
      world.draw(clock,reduce,burst,turn.yaw)
      drawnPhase = r.status
    }
    const invalidate = () => { drawnPhase = undefined }
    const resize = new ResizeObserver(invalidate)
    resize.observe(el)
    el.addEventListener("webglcontextlost",lost)
    document.addEventListener("visibilitychange",visibility)
    window.addEventListener("blur",pause)
    window.addEventListener("keydown",key)
    draw(performance.now())
    setReady(true)
    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      document.removeEventListener("visibilitychange",visibility)
      window.removeEventListener("blur",pause)
      window.removeEventListener("keydown",key)
      el.removeEventListener("webglcontextlost",lost)
      world.dispose()
      race.current = null
    }
  },[course,pilot,audio])

  function mode(status: "ready" | "running" | "paused") {
    const r = race.current
    if (!r) return
    spin.current.held = false
    spin.current.yaw = 0
    drag.current = null
    audio.unlock()
    if (status === "running" && r.status !== "paused") {
      previousBest.current = best
      Object.assign(r,new SkyRace(course,r.emit))
      audio.play("jump")
      setNote("")
      setSaved(true)
    }
    if (status === "ready") { Object.assign(r,new SkyRace(course,r.emit)); setNote(""); setRecord(false) }
    r.status = status
    setHud(snapshot(r))
  }
  function changePilot(offset: number) {
    audio.unlock()
    audio.play("turn")
    setPilot((pilot+offset+pilots.length)%pilots.length)
  }
  function move(action: Action) { race.current?.act(action) }
  const title = won ? "ゴール！" : "もうひといき！"
  return <section className={css.stage} data-testid="sky-game" data-phase={hud.status} data-lane={hud.lane}
    aria-label="にゃんこスカイダッシュ" style={{ backgroundColor: skies[course].sky }}>
    <div className={css.sky} style={{ backgroundImage:'url("' + assetPath("/cafe/sky-" + course + ".webp") + '")' }} />
    <canvas ref={canvas} className={css.canvas} aria-label="星に乗って空を走るねこ"
      onPointerDown={e=>{
        if (menu) {
          if (settings.reducedMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
          spin.current.start = e.clientX
          spin.current.held = true
          e.currentTarget.setPointerCapture(e.pointerId)
          return
        }
        if (!active) return
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current = {x:e.clientX,y:e.clientY}
      }}
      onPointerMove={e=>{
        const turn=spin.current
        if(!turn.held || !menu) return
        turn.yaw = Math.max(-Math.PI,Math.min(Math.PI,turn.yaw + (e.clientX-turn.start)*.015))
        turn.start = e.clientX
      }}
      onPointerCancel={()=>{drag.current=null; spin.current.held=false}}
      onPointerUp={e=>{
        spin.current.held=false
        if (!drag.current || !active) return
        const dx=e.clientX-drag.current.x,dy=e.clientY-drag.current.y
        drag.current=null
        if (Math.abs(dx)>22 && Math.abs(dx)>Math.abs(dy)) move(dx>0?"right":"left")
        else if (dy<18) move("jump")
      }} />
    <div className={css.top}>
      {active ? <button type="button" onClick={()=>mode("paused")} aria-label="一時停止"><Pause fill="currentColor" /></button> :
        <button type="button" onClick={onBack} aria-label="ゲーム一覧に戻る"><ArrowLeft /></button>}
      {!menu && <div className={css.meter}>
        <div><strong><Star size={17} fill="#ffca36" /> {hud.score}</strong>
          <span aria-label={"ハート残り"+hud.hearts}>{[0,1,2].map(i=><Heart key={i} size={18} color={hud.hearts>i?"#e13c64":"#bfbdcf"} fill={hud.hearts>i?"#ff6581":"none"} />)}</span>
        </div>
        <progress max={skies[course].length} value={hud.meters} aria-label="ゴールまでの進み具合" />
      </div>}
      <button type="button" aria-label={settings.soundEnabled?"音を消す":"音をオンにする"} onClick={()=>{
        if (!settings.soundEnabled) { audio.gain = settings.sfxVolume; audio.unlock() }
        updateSettings({soundEnabled:!settings.soundEnabled})
      }}>{settings.soundEnabled?<Volume2/>:<VolumeX/>}</button>
    </div>
    {failed ? <div className={css.problem} role="alert">
      <strong>3Dの空を表示できませんでした</strong>
      <p>WebGL 2 が使えるブラウザで開いてね。</p>
      <button className={css.start} type="button" onClick={onBack}>ゲーム一覧へ</button>
    </div> : menu ? <>
      <h1 className={css.title}><Image src={assetPath("/cafe/sky-logo.webp")} width={960} height={410} alt="にゃんこスカイダッシュ" priority/></h1>
      <div className={css.arrows}>
        <button type="button" onClick={()=>changePilot(-1)} aria-label="前のねこ"><ChevronLeft /></button>
        <button type="button" onClick={()=>changePilot(1)} aria-label="次のねこ"><ChevronRight /></button>
      </div>
      <div className={css.dock}>
        <strong className={css.name} aria-live="polite">{pilots[pilot]}</strong>
        <div className={css.courses} role="group" aria-label="コースを選ぶ">
          {skies.map((item,i)=><button type="button" key={item.name} aria-pressed={course===i} onClick={()=>{
            audio.unlock()
            audio.play("star")
            setCourse(i)
          }}>
            <span style={{backgroundImage:'url("' + assetPath("/cafe/sky-"+i+".webp") + '")'}}>{item.level}</span>
            <strong>{item.name}</strong>
          </button>)}
        </div>
        <button type="button" className={css.start} disabled={!ready} onClick={()=>mode("running")}><Play fill="currentColor" />{ready?"スタート":"準備中…"}</button>
        <p><Trophy size={15}/> ベスト {best}　・　星を7つつなげて無敵！</p>
      </div>
    </> : active ? <>
      <div className={css.chain} data-boost={hud.turbo>0}>
        {hud.turbo>0 ? <><Zap size={18} fill="#fff049" aria-hidden="true"/> 無敵ダッシュ！<progress aria-label="無敵の残り時間" max={turboTime} value={hud.turbo}/><span>{Math.ceil(hud.turbo)}秒</span></> :
          <>{Array.from({length:7},(_,i)=><Star key={i} size={17} fill={i<hud.chain?"#ffcb38":"#fff"} color={i<hud.chain?"#cb7415":"#b6b3cf"}/>)}</>}
      </div>
      <p className={css.message} role="status">{note || (hud.meters<46?"左右で移動、雲はジャンプ！":hud.meters>skies[course].length-65?"ゴールまであと少し！":"")}</p>
      <div className={css.controls}>
        {(["left","jump","right"] as const).map((a,i)=>
          <button type="button" key={a} aria-label={["左へ","ジャンプ","右へ"][i]}
            onPointerDown={e=>{ if(e.button===0) move(a) }} onClick={e=>{if(!e.detail)move(a)}}>
            {a==="jump"?<><ArrowUp/>ジャンプ</>:a==="left"?<ArrowLeft/>:<ArrowRight/>}
          </button>)}
      </div>
    </> : <div className={paused?css.problem:css.dock}>
      {!paused && record && saved && <strong className={css.name}><Trophy size={15}/> 自己ベスト！</strong>}
      <h2 aria-live="polite">{paused?"ひとやすみ":title}</h2>
      {paused ? <p>左右にスワイプで移動。タップでジャンプ！<br/>キーボードは ← → とスペースキー</p> :
        <p><Sparkles size={18}/>{hud.stars} 個　{hud.meters} m　{hud.score} 点</p>}
      {!saved && !paused && <p role="alert">今回の記録は保存できませんでした</p>}
      <button type="button" className={css.start} onClick={()=>mode("running")}>{paused?<Play/>:<RotateCcw/>}{paused?"つづける":"もう一度"}</button>
      <div className={css.links}>
        <button type="button" onClick={()=>mode("ready")}>コースを選ぶ</button>
        <button type="button" onClick={onHome}><Home size={16}/>ホーム</button>
      </div>
    </div>}
  </section>
}
