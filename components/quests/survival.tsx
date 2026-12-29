import { useEffect, useRef, useState } from "react"
import { Pause, Play, RefreshCw, Zap, Sparkles, Volume2, VolumeX, Skull } from "lucide-react"
import { enemyNames, type Tools } from "./rules"
import { costForFever, choose, dash, evolutions, evolved, needed, pairs, skills, stepNight, upgrade, type Night } from "./night"
import { plaza } from "./plaza"
import { Icon } from "./icon"
import c from "./quest.module.css"

function hud(r:Night){
  return {hp:r.hp,max:r.max,needed:needed(r),xp:r.xp,lv:r.lv,kills:r.kills,score:r.score,
    streak:r.streak,time:Math.floor(r.time),cd:r.cool,choices:r.choices,skills:[...r.skills],rolls:r.rolls,
    boss:r.mobs.find(m=>m.boss),fever:r.fever,charge:r.charge,cost:costForFever(r),hurt:r.hurt>0}
}
const clock=(seconds:number)=>Math.floor(seconds/60)+":"+String(Math.floor(seconds%60)).padStart(2,"0")
function describe(i:number,level:number){
  if(i===0)return "近くの敵に星を"+(level+1)+"発撃つ"
  if(i===1)return "火の玉が"+(level+1)+"個、周りを回る"
  if(i===2&&level>1)return "より広い範囲の敵を凍らせる"
  if(i===3)return "近くの敵"+(level+2)+"体に雷を落とす"
  if(i===4)return "全方向に貫通弾を"+(4+level*3)+"発撃つ"
  return skills[i]?.[2]??"スコア＋1,000"
}
const evolvedTips=["星が敵を貫き、7発ずつ飛ぶ","7個の火の玉で敵を焼く","広範囲を繰り返し凍らせる","最大14体に雷を落とす","全方向に貫通弾を連射する"]

export function Survival({initial,save,finish,sound,reduced,menu,muted,toggle}:Tools&{initial:Night;menu:()=>void;muted:boolean;toggle:()=>void}){
  const run=useRef(initial)
  const [status,set]=useState(()=>hud(initial))
  const [paused,setPaused]=useState(initial.time>0&&!initial.choices.length)
  const [error,failed]=useState(false)
  const canvas=useRef<HTMLCanvasElement>(null)
  const effects=useRef<HTMLCanvasElement>(null)
  const controls=useRef({x:0,y:0,ox:0,oy:0,id:-1})
  const stick=useRef<HTMLDivElement>(null)
  const pausedRef=useRef(paused)
  const live=useRef({finish,save,sound})
  live.current={finish,save,sound}
  const keyboard=useRef(new Set<string>())
  function reset(clearKeys=true){
    if(clearKeys)keyboard.current.clear()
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
    try{world=plaza(el,effects.current!,r.hero,reduced)}catch{failed(true);return}
    let id=0,last=performance.now(),lastHud=0,lastSaved=r.time
    const stop=()=>{reset();pause(true)}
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
        if(r.choices.length)reset(false)
        if(r.time-lastSaved>=3||r.choices.length){live.current.save(r);lastSaved=r.time}
      }
      world.render(r,!!x||!!y)
      if(now-lastHud>75||r.choices.length){lastHud=now;set(hud(r))}
      if(r.dead||r.won){
        cancelAnimationFrame(id)
        live.current.finish({score:r.score,won:r.won,summary:clock(r.time)+" 生存　"+r.kills.toLocaleString()+"体撃破　"+r.bursts+"回フィーバー"})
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
  const modal=paused||status.choices.length>0||error
  const fever=status.fever>0
  return <section className={c.night} data-fever={fever} data-hurt={status.hurt} data-testid="night" data-level={status.lv}>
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
    }} onLostPointerCapture={e=>{if(e.pointerId===controls.current.id)reset(false)}}/>
    <canvas className={c.effects} ref={effects} aria-hidden="true"/>
    <div hidden className={c.stick} ref={stick}/>
    <div className={c.nighthud}>
      <button aria-label="一時停止" disabled={modal} onClick={()=>pause(true)}><Pause size={20} fill="currentColor"/></button>
      <div>
        <b>HP {status.hp}</b><progress aria-label="残りHP" max={status.max} value={status.hp}/>
        <b>Lv.{status.lv}</b><progress aria-label="経験値" max={status.needed} value={status.xp}/>
      </div>
      <strong>{clock(time)}<small aria-label={status.kills+"体撃破"}><Skull size={14}/>{status.kills.toLocaleString()}</small></strong>
    </div>
    {boss&&<div className={c.boss}>{enemyNames[boss.id]}<progress aria-label="ボスのHP" value={boss.hp} max={boss.max}/></div>}
    {!modal&&time<5&&<div className={c.hint}><span>ドラッグで移動</span><span>矢印キーで移動</span>・攻撃は自動</div>}
    <div className={c.meter}>
      <b><Sparkles size={16} fill="currentColor"/>フィーバー{fever?"！":""}</b>
      <progress aria-label="フィーバー" max={fever?3.5:status.cost} value={fever?status.fever:status.charge}/>
    </div>
    <button className={c.dash} disabled={modal} data-ready={!status.cd} onPointerDown={dodge} onClick={e=>{if(!e.detail)dodge()}} aria-label="ダッシュ">
      <Zap size={25} fill="currentColor"/>{status.cd?Math.max(.1,status.cd).toFixed(1):"ダッシュ"}
    </button>
    {modal&&<div className={c.veil}>
      <section className={c.modal} role="dialog" aria-modal="true" aria-label={error?"表示エラー":paused?"一時停止":"レベルアップ"}>
        {error?<><p role="alert">3Dを表示できませんでした。WebGL 2対応のブラウザで開いてください。</p>
          <button className={c.main} onClick={menu}>タイトルへ</button></>:paused?<><div className={c.pauseTop}><h2>一時停止</h2>
          <button aria-label={muted?"音をオンにする":"音を消す"} onClick={toggle}>{muted?<VolumeX/>:<Volume2/>}</button></div>
          <p>{clock(time)}　{status.kills.toLocaleString()}体撃破　{status.score.toLocaleString()}点</p>
          <div className={c.manual}>
            <p><b>移動</b><span className={c.move}><span>指でドラッグ。攻撃は自動。</span><span>矢印キーで移動。スペースでダッシュ。</span></span></p>
            <p><b>回避</b>赤い円を避けよう。ダッシュ中は無敵。</p>
            <p><b>フィーバー</b>敵を倒してゲージを満たすと、宝石を集めて連射！</p>
          </div>
          <div className={c.gear}>
            {pairs.map((p,i)=>status.skills[i]>0&&<div key={p}>
              <Icon n={skills[i][1]}/><b>{evolved(r,i)?evolutions[i]:skills[i][0]+" Lv."+status.skills[i]}</b>
              <small>{evolved(r,i)?"進化済み":status.skills[i]<3?(status.skills[p]?"Lv.3で進化":"Lv.3 ＋ "+skills[p][0]):skills[p][0]+"で進化"}</small>
            </div>)}
            <aside>{status.skills.map((lv,i)=>i>=5&&lv>0&&<span key={i} title={skills[i][0]}><Icon n={skills[i][1]}/>{lv}</span>)}</aside>
          </div>
          <button className={c.main} onClick={()=>pause(false)}><Play size={19} fill="currentColor"/>つづける</button>
          <button className={c.exit} onClick={menu}>中断してタイトルへ</button></>:
        <><div className={c.pauseTop}><h2>レベルアップ！</h2><b>Lv.{status.lv}</b></div>
          {status.choices.map(i=>{
            const [name,n]=skills[i]??["星のごほうび",16]
            const w=i<5?i:pairs.indexOf(i)
            const evo=w>=0&&!evolved(r,w)&&((w===i&&r.skills[i]===2&&r.skills[pairs[i]]>0)||(w!==i&&r.skills[w]===3))
            const lv=(r.skills[i]??0)+1
            return <button className={c.choice} data-evolve={evo} key={i} onClick={()=>{
              upgrade(r,i);save(r);set(hud(r));sound(evo?"merge":"select")
            }}><Icon n={n}/><div><strong>{evo?evolutions[w]:name}
                {i<12&&<em>{evo?"進化":lv===1?"新規":"Lv."+lv}</em>}</strong>
              <small>{evo?evolvedTips[w]:describe(i,lv)}</small>
              {evo&&<small>{name}を取得</small>}
              {!evo&&i<5&&lv===3&&<small>{skills[pairs[i]][0]}で進化</small>}
            </div></button>
          })}
          {status.rolls>0&&<button className={c.minor} onClick={()=>{r.rolls--;choose(r);save(r);set(hud(r));sound("select")}}><RefreshCw size={16}/>候補を替える（残り{status.rolls}回）</button>}</>}
      </section>
    </div>}
  </section>
}
