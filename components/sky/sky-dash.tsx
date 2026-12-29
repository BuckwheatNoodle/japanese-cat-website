"use client"

import Image from "next/image"
import { useEffect, useRef, useState } from "react"
import { ArrowLeft, ArrowRight, ArrowUp, ChevronLeft, ChevronRight, Heart, Home, Infinity as Loop, Pause, Play, RotateCcw, Sparkles, Star, Trophy, Volume2, VolumeX, Zap } from "lucide-react"
import { useProgression } from "../progression-provider"
import { assetPath } from "@/lib/utils"
import { createEventId } from "@/lib/progression"
import { SkyRace, skies, pilots, raceKey, turboTime, medals, type Action, type Effect } from "@/lib/sky-race"
import { createWorld } from "./world"
import { SkyAudio } from "./sound"
import css from "./sky.module.css"

type Props = { onBack: () => void; onHome: () => void }

function snapshot(r: SkyRace) {
  return { status: r.status, score: r.score, hearts: r.lives, chain: r.chain, stars: r.stars,
    takeoff:r.takeoff, combo:r.combo, peak:r.maxCombo, multiplier:r.multiplier, rings:r.rings, perfects:r.perfects,
    endless:r.endless, sector:r.sector, turbo: r.turbo, meters: Math.floor(r.distance), lane: r.lane }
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
  const drag = useRef<{id:number; x:number; y:number; moved:boolean; dx:number; dy:number} | null>(null)
  const spin = useRef({ yaw:0, start:0, held:false })
  const active = hud.status === "running"
  const menu = hud.status === "ready"
  const paused = hud.status === "paused"
  const won = hud.status === "won"
  const best = state.stats.gameHighScores[raceKey(course)] ?? 0
  const survivalBest = state.stats.gameHighScores[raceKey(course,true)] ?? 0
  const high = hud.endless ? survivalBest : best
  const speedRun = useRef(false)
  const restart = useRef(()=>{})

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
      audio.play(effect,r.combo)
      if (effect==="ring" || effect==="perfect") {
        burst=.53
        setNote((effect==="perfect"?"パーフェクト！":"リング！")+" +"+r.bonus)
        notice=1.06
      }
      if (effect === "star" || effect === "heal" || effect === "turbo") burst = .32
      const text = effect === "heal" ? "ハートをゲット！" : effect === "ouch" ? "いたっ！" : ""
      if (text) { setNote(text); notice = .8 }
    }
    const r:SkyRace = new SkyRace(course,signal)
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
      if ((r.status==="lost"||r.status==="won") && event.code==="KeyR"){
        event.preventDefault()
        restart.current()
        return
      }
      if (r.status !== "running") return
      const actions: Record<string,Action> = { ArrowLeft:"left", ArrowRight:"right", ArrowUp:"jump", Space:"jump", KeyA:"left", KeyD:"right", KeyW:"jump", ArrowDown:"dive", KeyS:"dive" }
      const action = actions[event.code]
      if (!action) return
      event.preventDefault()
      r.act(action)
    }
    let slowFrames = 0, priorSector=1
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
        if(r.endless && r.sector>priorSector) {
          setNote("ステージ "+r.sector+" に突入！")
          notice=1.1
        }
        priorSector=r.sector
        if (r.status === "lost" || r.status === "won") {
          setRecord(r.score > previousBest.current)
          setSaved(current.current.recordEvent({
            type: "game.completed", gameId: raceKey(course,r.endless), score: r.score,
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

  function mode(status: "ready" | "running" | "paused", endless=speedRun.current) {
    const r = race.current
    if (!r) return
    spin.current.held = false
    spin.current.yaw = 0
    drag.current = null
    audio.unlock()
    if (status === "running" && r.status !== "paused") {
      speedRun.current=endless
      previousBest.current = endless ? survivalBest : best
      Object.assign(r,new SkyRace(course,r.emit,endless,Math.floor(Math.random()*4294967296)))
      audio.play("jump")
      setNote("")
      setSaved(true)
    }
    if (status === "ready") { Object.assign(r,new SkyRace(course,r.emit)); setNote(""); setRecord(false) }
    r.status = status
    setHud(snapshot(r))
  }
  useEffect(()=>{restart.current=()=>mode("running")})
  function changePilot(offset: number) {
    audio.unlock()
    audio.play("turn")
    setPilot((pilot+offset+pilots.length)%pilots.length)
  }
  function move(action: Action) { race.current?.act(action) }
  function swipe(id:number,x:number,y:number){
    const touch=drag.current
    if(!active || !touch || touch.id!==id)return
    const dx=x-touch.x,dy=y-touch.y
    // Commit a flick at the threshold, then allow a long drag or reversal.
    const threshold=touch.moved && Math.sign(dx)===touch.dx ? 60 : 16
    if(Math.abs(dx)>=threshold && Math.abs(dx)>Math.abs(dy)){
      const direction=Math.sign(dx)
      move(direction>0?"right":"left")
      if(Math.abs(dx)>=threshold+60)move(direction>0?"right":"left")
      touch.dx=direction
      touch.dy=0
    }else if(Math.abs(dy)>21 && Math.abs(dy)>Math.abs(dx) && Math.sign(dy)!==touch.dy){
      move(dy<0?"jump":"dive")
      touch.dy=Math.sign(dy)
      touch.dx=0
    }else return
    touch.moved=true
    touch.x=x
    touch.y=y
  }
  const target=medals[course]
  const rank=hud.score>=target?"S":hud.score>=target*.7?"A":hud.score>=target*.4?"B":"C"
  const title = hud.endless ? hud.meters+" m 走破！" : won ? "ゴール！　ランク "+rank : "もうひといき！"
  const hint = hud.meters<30?"左右にスワイプ・タップでジャンプ":hud.meters<50?"星を7つつなげて無敵！":hud.meters<79?"金の輪をジャンプでくぐろう！":!hud.endless && hud.meters>skies[course].length-45?"ゴールまであと少し！":""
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
        if (!active || e.button!==0) return
        if(drag.current){move("jump");return}
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current = {id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,dx:0,dy:0}
      }}
      onPointerMove={e=>{
        if(active){swipe(e.pointerId,e.clientX,e.clientY);return}
        const turn=spin.current
        if(!turn.held || !menu) return
        turn.yaw = Math.max(-Math.PI,Math.min(Math.PI,turn.yaw + (e.clientX-turn.start)*.015))
        turn.start = e.clientX
      }}
      onPointerCancel={e=>{if(drag.current?.id===e.pointerId)drag.current=null; spin.current.held=false}}
      onPointerUp={e=>{
        spin.current.held=false
        if (drag.current?.id!==e.pointerId || !active) return
        swipe(e.pointerId,e.clientX,e.clientY)
        if(!drag.current.moved)move("jump")
        drag.current=null
      }} />
    <div className={css.top}>
      {active ? <button type="button" onClick={()=>mode("paused")} aria-label="一時停止"><Pause fill="currentColor" /></button> :
        <button type="button" onClick={onBack} aria-label="ゲーム一覧に戻る"><ArrowLeft /></button>}
      {!menu && <div className={css.meter}>
        <div><strong><Star size={17} fill="#ffca36" /> {hud.score}</strong>
          <span aria-label={"ハート残り"+hud.hearts}>{[0,1,2].map(i=><Heart key={i} size={18} color={hud.hearts>i?"#e13c64":"#bfbdcf"} fill={hud.hearts>i?"#ff6581":"none"} />)}</span>
        </div>
        {hud.endless?<small className={css.distance}><Loop size={14}/> {hud.meters} m・ステージ {hud.sector}</small>:
          <progress max={skies[course].length} value={hud.meters} aria-label="ゴールまでの進み具合" />}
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
        <div className={css.modes}>
          <button type="button" className={css.start} disabled={!ready} onClick={()=>mode("running",false)} aria-label={ready?"スタート":"準備中…"}>
            <span><Play size={19} fill="currentColor" />{ready?"スタート":"準備中…"}</span>
            <small>ベスト {best} ・ S {target}</small>
          </button>
          <button type="button" className={css.start} disabled={!ready} onClick={()=>mode("running",true)} aria-label="エンドレス">
            <span><Loop size={21}/>エンドレス</span>
            <small>{survivalBest?"ベスト "+survivalBest:"毎回ちがう道"}</small>
          </button>
        </div>
        <p><Sparkles size={15}/>星7つで無敵！　金の輪はジャンプ</p>
      </div>
    </> : active ? <>
      <div className={css.chain} data-boost={hud.turbo>0}>
        {hud.turbo>0 ? <><Zap size={18} fill="#fff049" aria-hidden="true"/> 無敵ダッシュ！<progress aria-label="無敵の残り時間" max={turboTime} value={hud.turbo}/><span>{Math.ceil(hud.turbo)}秒</span></> :
          <>{Array.from({length:7},(_,i)=><Star key={i} size={17} fill={i<hud.chain?"#ffcb38":"#fff"} color={i<hud.chain?"#cb7415":"#b6b3cf"}/>)}</>}
      </div>
      {hud.combo>=2 && <div className={css.combo} data-tier={hud.multiplier}>
        <b>{hud.combo}</b> コンボ <strong>×{hud.multiplier}</strong>
      </div>}
      <p className={css.message} data-bonus={note.includes("+")} role="status">{note || hint}</p>
      <div className={css.controls} data-takeoff={hud.takeoff}>
        {(["left","jump","right"] as const).map((a,i)=>
          <button type="button" key={a} aria-label={["左へ","ジャンプ","右へ"][i]}
            onPointerDown={e=>{ if(e.button===0) move(a) }} onClick={e=>{if(!e.detail)move(a)}}>
            {a==="jump"?<><ArrowUp/>{hud.takeoff?"今ジャンプ！":"ジャンプ"}</>:a==="left"?<ArrowLeft/>:<ArrowRight/>}
          </button>)}
      </div>
    </> : <div className={paused?css.problem:css.dock} data-result={!paused}>
      {!paused && record && saved && <strong className={css.name}><Trophy size={15}/> 自己ベスト！</strong>}
      <h2 aria-live="polite">{paused?"ひとやすみ":title}</h2>
      {paused ? <p>左右で移動、タップか上でジャンプ<br/>下で急降下。空中でも左右に動けるよ<br/>金の輪は矢印で飛んで高得点！<br/>星を8個つなぐごとに得点アップ</p> :
        <>
          <p className={css.stats}><Star size={16} fill="#ffcf45"/>{hud.score}点 ・ 最大{hud.peak}コンボ ・ 輪{hud.rings}個</p>
          <p className={css.goal}>{hud.endless ? "次のステージまで "+(400*hud.sector-hud.meters)+" m" :
            !won ? "あと "+(skies[course].length-hud.meters)+" m でゴール！" :
            rank==="S"?"パーフェクト "+hud.perfects+"回！":"Sランクまであと "+(target-hud.score)+" 点"}
            {high>0 && "　ベスト "+high}</p>
        </>}
      {!saved && !paused && <p role="alert">今回の記録は保存できませんでした</p>}
      <button type="button" className={css.start} onClick={()=>mode("running")}>{paused?<Play/>:<RotateCcw/>}{paused?"つづける":"もう一度"}</button>
      <div className={css.links}>
        <button type="button" onClick={()=>mode("ready")}>コースを選ぶ</button>
        {won && course<2 ? <button type="button" onClick={()=>{mode("ready");setCourse(course+1)}}>次のコース<ArrowRight size={16}/></button> :
          <button type="button" onClick={onHome}><Home size={16}/>ホーム</button>}
      </div>
    </div>}
  </section>
}
