import { useEffect, useRef, useState } from "react"
import { Pause, Play, RefreshCw, Zap } from "lucide-react"
import { enemyNames, type Tools } from "./rules"
import { choose, dash, evolutions, evolved, needed, pairs, skills, stepNight, upgrade, type Night } from "./night"
import { plaza } from "./plaza"
import { Icon } from "./icon"
import c from "./quest.module.css"

function hud(r:Night){
  return {hp:r.hp,max:r.max,needed:needed(r),xp:r.xp,lv:r.lv,kills:r.kills,score:r.score,
    streak:r.streak,time:Math.floor(r.time),cd:r.cool,choices:r.choices,skills:[...r.skills],rolls:r.rolls,
    boss:r.mobs.find(m=>m.boss),danger:r.warnings.length>0}
}
export function Survival({initial,save,finish,sound,reduced}:Tools&{initial:Night}){
  const run=useRef(initial)
  const [status,set]=useState(()=>hud(initial))
  const [paused,setPaused]=useState(initial.time>0&&!initial.choices.length)
  const [error,failed]=useState(false)
  const canvas=useRef<HTMLCanvasElement>(null)
  const controls=useRef({x:0,y:0,ox:0,oy:0,id:-1})
  const stick=useRef<HTMLDivElement>(null)
  const pausedRef=useRef(paused)
  const live=useRef({finish,save,sound})
  live.current={finish,save,sound}
  const keyboard=useRef(new Set<string>())
  function reset(){
    keyboard.current.clear()
    controls.current={x:0,y:0,ox:0,oy:0,id:-1}
    if(stick.current)stick.current.hidden=true
  }
  function pause(value:boolean){
    if(run.current.choices.length)return
    reset()
    pausedRef.current=value;setPaused(value)
    if(value)live.current.save(run.current)
  }
  function vector(){
    const keys=keyboard.current,v=controls.current
    const down=(a:string,b:string)=>Number(keys.has(a)||keys.has(b))
    return {x:v.x||down("ArrowRight","KeyD")-down("ArrowLeft","KeyA"),y:v.y||down("ArrowDown","KeyS")-down("ArrowUp","KeyW")}
  }
  function dodge(){
    const {x,y}=vector()
    if(!pausedRef.current&&dash(run.current,x,y))live.current.sound("dash")
  }
  useEffect(()=>{
    const el=canvas.current!,r=run.current
    let world:ReturnType<typeof plaza>
    try{world=plaza(el,r.hero,reduced)}catch{failed(true);return}
    let id=0,last=performance.now(),lastHud=0,lastSaved=r.time
    const stop=()=>pause(true)
    const leave=()=>{if(document.hidden)stop()}
    const lost=(e:Event)=>{e.preventDefault();stop();failed(true);cancelAnimationFrame(id)}
    function key(e:KeyboardEvent){
      if(e.metaKey||e.ctrlKey||e.altKey)return
      if(e.code==="Escape"||e.code==="KeyP"){if(!e.repeat)pause(!pausedRef.current);return}
      if(!["KeyA","KeyD","KeyW","KeyS","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space","ShiftLeft"].includes(e.code))return
      if(pausedRef.current||r.choices.length)return
      e.preventDefault()
      if(e.repeat)return
      keyboard.current.add(e.code)
      if(e.code==="Space"||e.code==="ShiftLeft")dodge()
    }
    const release=(e:KeyboardEvent)=>keyboard.current.delete(e.code)
    const redraw=()=>world.render(r,false)
    const observer=new ResizeObserver(redraw)
    observer.observe(el)
    let wasStopped=false
    function frame(now:number){
      id=requestAnimationFrame(frame)
      const {x,y}=vector()
      let dt=Math.min(.1,Math.max(0,(now-last)/1000))
      last=now
      const stopped=pausedRef.current||r.choices.length>0
      if(stopped&&wasStopped)return
      wasStopped=stopped
      if(!stopped){
        while(dt>0){
          const d=Math.min(dt,1/50)
          stepNight(r,d,x,y,live.current.sound);dt-=d
        }
        if(r.choices.length)reset()
        if(r.time-lastSaved>=3||r.choices.length){live.current.save(r);lastSaved=r.time}
      }
      world.render(r,!!x||!!y)
      if(now-lastHud>75||r.choices.length){lastHud=now;set(hud(r))}
      if(r.dead||r.won){
        cancelAnimationFrame(id)
        live.current.finish({score:r.score,won:r.won,summary:Math.floor(r.time)+"秒 ・ "+r.kills+"体 ・ 最大"+r.peak+"連続"})
      }
    }
    window.addEventListener("keydown",key);window.addEventListener("keyup",release)
    window.addEventListener("blur",stop);window.addEventListener("pagehide",stop)
    document.addEventListener("visibilitychange",leave);el.addEventListener("webglcontextlost",lost)
    frame(performance.now())
    return ()=>{
      cancelAnimationFrame(id);observer.disconnect()
      window.removeEventListener("keydown",key);window.removeEventListener("keyup",release)
      window.removeEventListener("blur",stop);window.removeEventListener("pagehide",stop)
      document.removeEventListener("visibilitychange",leave);el.removeEventListener("webglcontextlost",lost)
      if(!r.dead&&!r.won)live.current.save(r)
      world.dispose()
    }
  },[reduced])
  const r=run.current
  const boss=status.boss
  const time=status.time
  const hint=status.danger?"赤い円から逃げて！":time<5?"ドラッグで移動 ・ 攻撃は自動":time<11?"虹の宝石でレベルアップ":time<17?"ダッシュで敵を突き抜けよう":status.streak>=8?status.streak+" 連続！ ×"+Math.min(5,1+Math.floor(status.streak/8)):""
  return <section className={c.night} data-testid="night" data-level={status.lv}>
    <canvas ref={canvas} aria-label="月夜の広場" onPointerDown={e=>{
      const v=controls.current
      if(e.button!==0||pausedRef.current||r.choices.length)return
      if(v.id!==-1){dodge();return}
      e.currentTarget.setPointerCapture(e.pointerId)
      v.id=e.pointerId;v.ox=e.clientX;v.oy=e.clientY
      const el=stick.current!
      el.hidden=false;el.style.left=e.clientX+"px";el.style.top=e.clientY+"px";el.style.setProperty("--x","0px");el.style.setProperty("--y","0px")
    }} onPointerMove={e=>{
      const v=controls.current
      if(e.pointerId!==v.id)return
      const dx=e.clientX-v.ox,dy=e.clientY-v.oy,length=Math.hypot(dx,dy)
      const len=Math.max(32,length)
      v.x=length<4?0:dx/len;v.y=length<4?0:dy/len
      const el=stick.current!
      // Let the anchor follow a long drag, keeping reversals within a thumb's reach.
      if(length>36){
        v.ox=e.clientX-v.x*36;v.oy=e.clientY-v.y*36
        el.style.left=v.ox+"px";el.style.top=v.oy+"px"
      }
      el.style.setProperty("--x",v.x*30+"px");el.style.setProperty("--y",v.y*30+"px")
    }} onLostPointerCapture={e=>{if(e.pointerId===controls.current.id)reset()}}/>
    <div hidden className={c.stick} ref={stick}/>
    <div className={c.nighthud}>
      <button aria-label="一時停止" onClick={()=>pause(true)}><Pause size={19} fill="currentColor"/></button>
      <div><b>HP {status.hp}</b><progress max={status.max} value={status.hp}/><b>Lv.{status.lv}</b><progress max={status.needed} value={status.xp}/></div>
      <strong>{Math.floor(time/60)}:{String(time%60).padStart(2,"0")}<small>{status.kills} 体</small></strong>
    </div>
    {boss&&<div className={c.boss}>{enemyNames[boss.id]}<progress value={boss.hp} max={boss.max}/></div>}
    <div className={c.loadout}>{status.skills.map((lv,i)=>lv>0&&<span key={i}><Icon n={skills[i][1]}/>{evolved(r,i)?"★":lv}</span>)}</div>
    <div className={c.hint} data-danger={status.danger}>{hint}</div>
    <button className={c.dash} data-ready={!status.cd} onPointerDown={dodge} onClick={e=>{if(!e.detail)dodge()}} aria-label="ダッシュ">
      <Zap size={25} fill="currentColor"/>{status.cd?status.cd.toFixed(1):"ダッシュ"}
    </button>
    <span className={c.points}>{status.score} 点</span>
    {(paused||status.choices.length>0||error)&&<div className={c.veil}>
      <section className={c.modal} role="dialog" aria-modal="true">
        {error?<p role="alert">3Dを表示できないため中断しました。WebGL 2対応のブラウザで開いてください。</p>:paused?<><h2>ひとやすみ</h2>
          <p>ドラッグか矢印キーで移動。ダッシュボタンかスペースで突進！ 赤い円は爆発するよ。3分後の夜の王を倒そう。</p>
          {pairs.map((p,i)=>status.skills[i]>0&&<small key={p}>{skills[i][0]} Lv.3 ＋ {skills[p][0]} → {evolutions[i]}</small>)}
          <button className={c.main} onClick={()=>pause(false)}><Play/>つづける</button></>:
        <><h2>レベルアップ！　Lv.{status.lv}</h2><p>ひとつ選んでパワーアップ</p>
          {status.choices.map(i=>{
            const [name,n,text]=skills[i]??["星のごほうび",16,"得点＋1000"]
            const w=i<5?i:pairs.indexOf(i)
            const evo=w>=0&&!evolved(r,w)&&((w===i&&r.skills[i]===2&&r.skills[pairs[i]]>0)||(w!==i&&r.skills[w]===3))
            return <button className={c.entry} key={i} onClick={()=>{
              upgrade(r,i);save(r);set(hud(r));sound(evo?"merge":"select")
            }}><Icon n={n}/><div>{name} {i<12?"Lv."+(r.skills[i]+1):""}<small>{text}</small>
              {w>=0&&<em>{evo?"進化！ "+evolutions[w]:skills[w][0]+" Lv.3 ＋ "+skills[pairs[w]][0]}</em>}</div></button>
          })}
          {status.rolls>0&&<button className={c.minor} onClick={()=>{r.rolls--;choose(r);save(r);set(hud(r));sound("select")}}><RefreshCw size={15}/>選び直す　あと{status.rolls}回</button>}</>}
      </section>
    </div>}
  </section>
}
