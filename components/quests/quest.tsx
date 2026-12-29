"use client"

import { useEffect, useRef, useState, type CSSProperties } from "react"
import dynamic from "next/dynamic"
import { ArrowLeft, BookOpen, CalendarDays, Check, ChevronRight, Flame, PawPrint, Play, RotateCcw, Trophy, Volume2, VolumeX, X } from "lucide-react"
import { createEventId, getLocalDateKey } from "@/lib/progression"
import { assetPath } from "@/lib/utils"
import { useProgression } from "../progression-provider"
import { games, createTactic, jobs, items, type Game, type Result, type Mode, type Sound, type Start, type Tactic } from "./rules"
import { makeNight, restoreNight, skills, pairs, evolutions, type Night } from "./night"
import { Tactics } from "./tactics"
import { Icon } from "./icon"
import css from "./quest.module.css"

const Survival=dynamic(()=>import("./survival").then(m=>m.Survival),{ssr:false,loading:()=> <p role="status">月明かりを集めています…</p>})
type Run=Night|Tactic
type Resume={run:Run;start:Start;date:string}
function recover(key:string,night:boolean):Resume|null{
  const data=read(key)
  if(!data?.start||!data.run||!modes.includes(data.start.mode)||![0,1,2,3].includes(data.start.hero))return null
  const r=data.run
  if(night){
    if(r.dead||r.won||![r.mobs,r.shots,r.fx,r.choices,r.skills,r.clocks,r.drops,r.warnings].every(Array.isArray)||r.skills.length!==12)return null
    restoreNight(r)
  }else if(!Array.isArray(r.grid)||r.grid.length!==(r.guild?6:20)||![r.stock,r.open,r.locks,r.picks,r.charms].every(Array.isArray)||r.life<1)return null
  return data
}
function firstBoss(run:Run){
  return "stage" in run ? run.stage>=5 : run.boss>1 || (run.boss===1&&!run.mobs.some(m=>m.boss))
}
const modes=["normal","hard","daily"] as const
const labels=["ふつう","手ごわい","日替わり"]
const sounds:Record<Sound,[number,number,number,OscillatorType]>={
  pulse:[98,27,.48,"triangle"],shatter:[470,64,.12,"triangle"],
  pop:[775,240,.077,"sine"],select:[310,740,.073,"sine"],sell:[510,180,.16,"triangle"],coin:[1180,1880,.095,"sine"],
  merge:[290,1650,.34,"triangle"],hit:[128,38,.126,"triangle"],dash:[800,100,.18,"sine"],
  lose:[405,92,.46,"triangle"],win:[480,2130,.68,"sine"],level:[650,1900,.28,"sine"],spell:[170,730,.2,"triangle"]
}
function read(key:string){
  try{return JSON.parse(localStorage.getItem(key)??"null")}catch{return null}
}
export function CatQuest({game,onBack}:{game:Game;onBack:()=>void}){
  const {state,updateSettings,recordEvent}=useProgression()
  const cfg=games[game],night=game==="survivor",guild=game==="guild"
  const prefix="miyuki.quest.v1."+game
  const [hero,setHero]=useState(0),[mode,setMode]=useState<Mode>("normal")
  const [resume,setResume]=useState<Resume|null>(null)
  const [session,setSession]=useState<Resume|null>(null)
  const [result,setResult]=useState<Result|null>(null)
  const [guide,setGuide]=useState(false),[confirm,setConfirm]=useState(false)
  const [warning,warn]=useState(false)
  const [records,setRecords]=useState<Record<string,number>>({})
  const [unlocked,unlock]=useState(false)
  const [newHero,notify]=useState(false)
  const date=getLocalDateKey()
  const recordKey=mode==="daily"?(session?.date??date):mode
  const audio=useRef<AudioContext|null>(null)
  const settings=useRef(state.settings)
  const ended=useRef(false)
  const latest=useRef<Resume|null>(null)
  const [reduced,setReduced]=useState(false)
  useEffect(()=>{
    const media=matchMedia("(prefers-reduced-motion: reduce)")
    const update=()=>setReduced(media.matches||state.settings.reducedMotion)
    update()
    media.addEventListener("change",update)
    return ()=>media.removeEventListener("change",update)
  },[state.settings.reducedMotion])
  useEffect(()=>{
    settings.current=state.settings
    if(!state.settings.soundEnabled)void audio.current?.suspend().catch(()=>{})
  },[state.settings])
  useEffect(()=>{
    const saved=recover(prefix,night)
    setResume(saved)
    const cleared=!!saved && firstBoss(saved.run)
    unlock(cleared||!!read(prefix+".bonus"))
    if(cleared)write(prefix+".bonus",true)
    const history=read(prefix+".history")
    if(history && typeof history==="object")setRecords(history)
    return ()=>{void audio.current?.close().catch(()=>{});audio.current=null}
  },[prefix,night])
  function write(key:string,data:unknown){
    try{if(data===null)localStorage.removeItem(key);else localStorage.setItem(key,JSON.stringify(data))}
    catch{warn(true)}
  }
  const sparkle=useRef(0)
  function sound(id:Sound){
    if(!settings.current.soundEnabled || !window.AudioContext)return
    try{
      const a=audio.current??=new AudioContext()
      if(a.state==="suspended")void a.resume().catch(()=>{})
      const [from,to,length,type]=sounds[id]
      const wave=a.createOscillator(),gain=a.createGain(),now=a.currentTime
      wave.type=type
      wave.frequency.setValueAtTime(night&&id==="coin"?from*(1+.068*(sparkle.current++%6)):from,now)
      wave.frequency.exponentialRampToValueAtTime(to,now+length)
      gain.gain.setValueAtTime(.0001,now)
      gain.gain.linearRampToValueAtTime((id==="coin"?.045:id==="pop"?.036:.11)*settings.current.sfxVolume,now+.007)
      gain.gain.exponentialRampToValueAtTime(.0001,now+length)
      wave.connect(gain).connect(a.destination)
      wave.start(now);wave.stop(now+length+.01)
      if(id==="pulse"||id==="shatter"){
        const sweep=a.createOscillator(),glow=a.createGain()
        sweep.frequency.setValueAtTime(id==="pulse"?230:1400,now)
        sweep.frequency.exponentialRampToValueAtTime(id==="pulse"?1660:175,now+length*.76)
        glow.gain.setValueAtTime(.052*settings.current.sfxVolume,now)
        glow.gain.exponentialRampToValueAtTime(.0001,now+length)
        sweep.connect(glow).connect(a.destination)
        sweep.start(now);sweep.stop(now+length)
      }
    }catch{/* Sound may be disabled by the device. */}
  }
  function launch(old?:Resume){
    sound("select")
    const start=old?.start??{hero,mode,seed:mode==="daily"?Number(date.replaceAll("-","")):Math.floor(Math.random()*4294967296)}
    const data:Resume=old??{start,date,run:night?makeNight(start):createTactic(start,guild)}
    setHero(start.hero);setMode(start.mode);setConfirm(false)
    notify(false)
    ended.current=false
    latest.current=data;setResume(null);setSession(data);setResult(null);write(prefix,data)
  }
  function save(run:object){
    if(session&&!ended.current){
      latest.current={...session,run:run as Run}
      write(prefix,latest.current)
      const current=latest.current.run
      if(!unlocked && firstBoss(current)){
        unlock(true);notify(true);write(prefix+".bonus",true)
      }
    }
  }
  function menu(){
    setResume(ended.current?null:latest.current);setSession(null);setResult(null)
    setConfirm(false);sound("select")
  }
  function finish(r:Result){
    if(ended.current)return
    ended.current=true
    sound(r.won?"win":"lose")
    setResult(r);write(prefix,null)
    const updated={...records,[recordKey]:Math.max(r.score,records[recordKey]??0),plays:(records.plays||0)+1,wins:(records.wins||0)+Number(r.won)}
    setRecords(updated);write(prefix+".history",updated)
    if(!recordEvent({type:"game.completed",gameId:game,eventId:createEventId(game),occurredAt:new Date().toISOString(),won:r.won,score:r.score}))warn(true)
  }
  const tools={sound,save,finish,reduced}
  const intro=!session||!!result
  const art="url("+assetPath("/cafe/game-"+game+".webp")+")"
  const style={"--cover":art,"--field":"url("+assetPath("/cafe/field-"+game+".webp")+")","--atlas":"url("+assetPath("/cafe/quest-icons.webp")+")"} as CSSProperties
  return <div data-testid={"quest-"+game} data-game={game} data-reduce={reduced} className={css.quest} style={style}>
    <div className={css.shell} data-intro={intro}>
      {(!night||intro)&&<header className={css.header}>
        <button aria-label={intro?"ゲーム一覧に戻る":"中断してタイトルへ"} onClick={intro?onBack:menu}><ArrowLeft/></button>
        <strong>{night?"夜ふかしサバイバー":cfg.title}</strong>
        <button aria-label={state.settings.soundEnabled?"音を消す":"音をオンにする"} onClick={()=>{
          settings.current={...state.settings,soundEnabled:!state.settings.soundEnabled}
          updateSettings({soundEnabled:settings.current.soundEnabled});sound("select")
        }}>{state.settings.soundEnabled?<Volume2/>:<VolumeX/>}</button>
      </header>}
      {warning&&<small role="alert">記録を保存できません。端末の空き容量を確認してね。</small>}
      {intro?<div className={css.lobby}>
        <div className={css.art}>{!night&&<span><PawPrint size={15}/>{cfg.sub}</span>}</div>
        <div className={css.paper}>
          {result?<div className={css.report} role="status">
            <Icon n={result.won?13:17}/>
            <h1>{result.won?"大冒険クリア！":"冒険のきろく"}</h1>
            <strong>{result.score.toLocaleString()} 点</strong>
            <p>{result.summary}</p>
            {newHero&&<b>「{cfg.heroes[3][1]}」を解放！</b>}
            <p>ベスト {records[recordKey]} 点 ・ {records.plays} 回挑戦</p>
            <button className={css.main} onClick={()=>launch()}><RotateCcw/>もう一度</button>
            <button className={css.minor} onClick={menu}>タイトルへ</button>
          </div>:<>
            <div className={css.blurb}><h1>{night?"猫を選ぼう":cfg.title}</h1><p>{night?"3分間生き残って、夜の王を倒そう！":cfg.story}</p></div>
            {resume&&<button className={css.resume} onClick={()=>launch(resume)}><Play fill="currentColor" size={18}/>続きから
              <small>{labels[modes.indexOf(resume.start.mode)]} ・ {"stage" in resume.run?resume.run.stage+(guild?"戦目":"階"):"Lv."+resume.run.lv}</small><ChevronRight/></button>}
            <div className={css.heroes} data-expanded={unlocked}>{cfg.heroes.slice(0,unlocked?4:3).map(([n,name,attr],i)=><button key={name} aria-pressed={hero===i} onClick={()=>{setHero(i);sound("select")}}>
              {hero===i&&<Check size={16}/>}<Icon n={n}/><b>{name}</b><small>{attr}</small>
            </button>)}</div>
            <div className={css.modes}>{modes.map((key,i)=><button aria-pressed={mode===key} key={key} onClick={()=>{setMode(key);sound("select")}}>
              {i===2?<CalendarDays size={16}/>:i===1?<Flame size={16}/>:<PawPrint size={16}/>}{labels[i]}</button>)}</div>
            <div className={css.row}><Trophy size={15}/>{mode==="daily"?"今日":"ベスト"} {records[recordKey]??0} 点
              <button onClick={()=>setGuide(true)}><BookOpen size={15}/>{night?"進化図鑑":guild?"職業図鑑":"道具図鑑"}</button>
            </div>
            <button className={css.main} onClick={()=>resume?setConfirm(true):launch()}><Play fill="currentColor" size={19}/>{resume?"新しく始める":"冒険スタート"}</button>
            {mode==="daily"?<small>同じ日なら同じ条件でスタート。選択で未来が分かれるよ。</small>:!unlocked?<small>最初のボスを倒すと「{cfg.heroes[3][1]}」解放！</small>:<small>クリア {records.wins??0} 回 ・ 挑戦 {records.plays??0} 回</small>}
          </>}
        </div>
      </div>:night?<Survival initial={session.run as Night} {...tools} menu={menu} muted={!state.settings.soundEnabled} toggle={()=>{settings.current={...state.settings,soundEnabled:!state.settings.soundEnabled};updateSettings({soundEnabled:settings.current.soundEnabled});sound("select")}}/>:<Tactics initial={session.run as Tactic} {...tools}/>}
      {(guide||confirm)&&<div className={css.veil}>
        <section className={css.modal} role="dialog" aria-modal="true">
          <button className={css.close} aria-label="閉じる" onClick={()=>{setGuide(false);setConfirm(false)}}><X/></button>
          {guide?<><h2>{night?"進化図鑑":guild?"職業図鑑":"道具図鑑"}</h2>
            {night?<><p>武器をLv.3にして、下の組み合わせをそろえよう。</p>{pairs.map((p,i)=><div key={p} className={css.entry}>
              <Icon n={skills[i][1]}/><Icon n={skills[p][1]}/><div>{evolutions[i]}<small>{skills[i][0]} ＋ {skills[p][0]}</small></div>
            </div>)}</>:(guild?jobs:items).map(([name,desc],i)=><div key={name} className={css.entry}><Icon n={i+(guild?18:0)}/><div>{name}<small>{desc}</small></div></div>)}
          </>:<><h2>新しい冒険に出る？</h2><p>前の続きは遊べなくなります。</p><button className={css.main} onClick={()=>launch()}>新しく始める</button>
          <button className={css.minor} onClick={()=>setConfirm(false)}>やめておく</button></>}
        </section>
      </div>}
    </div>
  </div>
}
