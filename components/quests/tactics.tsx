import { useEffect, useRef, useState, type PointerEvent } from "react"
import { BadgeInfo, ChevronRight, PawPrint, ChevronsRight, Heart, Lock, LockOpen, Plus, RefreshCw, Shield, Swords, X } from "lucide-react"
import { Icon } from "./icon"
import { bag, battle, bonds, boss, buy, catalog, clans, cost, enemyNames, families, formation, iconOf, nextShop, relics, roll, sale, settle, type Frame, type Tactic, type Tools, type Unit } from "./rules"
import c from "./quest.module.css"

type Selection={stock:boolean;pos:number}
export function Tactics({initial,save,finish,sound,reduced}:Tools&{initial:Tactic}){
  const [r,set]=useState(initial),[sel,select]=useState<Selection|null>(null)
  const [note,say]=useState(""),[help,showHelp]=useState(false),[paused,pause]=useState(false)
  const [fight,play]=useState<{frames:Frame[];won:boolean;at:number}|null>(null)
  const [fast,speed]=useState(false)
  const drag=useRef<{id:number;x:number;y:number;from:Selection;el:HTMLElement}|null>(null)
  const [ghost,move]=useState<{x:number;y:number;n:number}|null>(null)
  const guild=r.guild, book=catalog(r), chosen=sel?(sel.stock?r.stock[sel.pos]:r.grid[sel.pos]?.id):null
  const card=sel&&!sel.stock?r.grid[sel.pos]:null
  const b=guild?null:bag(r)
  const stage=r.stage+(guild?"戦目":"階")
  const base=formation(r)
  const lead=base.them[0]
  const frame=fight?.frames[fight.at]
  const traits=bonds(r)
  const detail=sel&&card?b?.details[sel.pos]:null
  const isFirst=r.stage===1 && !r.streak && r.grid.filter(Boolean).length===2
  const foes=guild?base.them.length+"体":"体力 "+lead.hp+"・攻撃 "+lead.attack
  const tip =chosen!=null?book[chosen][1]:guild?"前列は盾役、後列は弓や魔法。3匹で進化！":"道具を選んでマスに置こう。隣り合わせで強化！"
  function update(n:Tactic,message=""){
    save(n);set(n);select(null);say(message)
  }
  function tile(from:Selection|null,p:number){
    const n=structuredClone(r)
    if(!r.open[p]){
      if(r.gold<3){say("広げるには3コイン必要だよ");return}
      if(!from){n.gold-=3;n.open[p]=true;sound("merge");update(n,"カバンを拡張！");return}
      say("選択を外してから ＋ で拡張しよう")
      select(null);return
    }
    if(!from){
      if(r.grid[p]){select({stock:false,pos:p});say("");sound("select")}
      else say("先に"+(guild?"仲間":"道具")+"を選んでね")
      return
    }
    if(from.stock){
      const id=r.stock[from.pos]
      if(id==null)return
      if(!buy(n,from.pos,p)){say(r.gold<cost(r,id)?"コインが足りないよ":"空きマスか同じ種類のマスを選んでね");return}
      const up=r.grid[p] && n.grid[p]!.lv>r.grid[p]!.lv
      sound(up?"merge":"coin")
      update(n,up?book[id][0]+"が Lv."+n.grid[p]!.lv+" に進化！":r.grid[p]?"もう1匹で進化！":book[id][0]+(guild?"が仲間になった！":"を配置したよ"))
    }else{
      if(p===from.pos){select(null);say("");return}
      const first=n.grid[from.pos],second=n.grid[p]
      if(first&&second&&first.id===second.id&&first.lv===1&&first.copies===1&&second.lv<3){
        n.grid[from.pos]=null
        second.copies++
        if(!guild||second.copies>=3){second.lv++;second.copies=1}
        sound("merge");update(n,"合成！ "+book[first.id][0]+" Lv."+second.lv)
      }else{
        n.grid[p]=first;n.grid[from.pos]=second
        sound("select");update(n)
      }
    }
  }
  function pointer(e:PointerEvent<HTMLButtonElement>,from:Selection){
    if(e.button!==0||drag.current)return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,from,el:e.currentTarget}
  }
  function track(e:PointerEvent){
    const d=drag.current
    if(!d||d.id!==e.pointerId)return
    if(Math.hypot(d.x-e.clientX,d.y-e.clientY)<9&&!ghost)return
    const id=d.from.stock?r.stock[d.from.pos]:r.grid[d.from.pos]?.id
    if(id!=null)move({n:iconOf(r,id),x:e.clientX,y:e.clientY})
  }
  const suppress=useRef(false)
  function drop(e:PointerEvent){
    const d=drag.current
    if(!d||d.id!==e.pointerId)return
    drag.current=null
    if(!ghost)return
    move(null)
    const pos=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>("[data-slot]")?.dataset.slot
    suppress.current=true
    setTimeout(()=>suppress.current=false,0)
    if(pos!==undefined)tile(d.from,Number(pos))
  }
  function start(){
    if(guild&&!r.grid.some(Boolean)){say("仲間をひとり以上配置してね");return}
    sound("spell");select(null);say("")
    play({...battle(r),at:0});pause(false)
  }
  function done(){
    if(!fight)return
    play(null)
    const n=structuredClone(r)
    const result=settle(n,fight.won)
    if(result){finish(result);return}
    sound(fight.won?"level":"lose")
    update(n)
  }
  const advance=useRef(()=>{})
  advance.current=()=>{
    if(!fight)return
    if(fight.at===fight.frames.length-1){done();return}
    if(!fast || fight.at%3===0)sound(fight.frames[fight.at].ally?"hit":"select")
    play({...fight,at:fight.at+1})
  }
  useEffect(()=>{
    if(!fight||paused)return
    const timer=setTimeout(()=>advance.current(),fast?85:guild?265:430)
    return ()=>clearTimeout(timer)
  },[fight,paused,fast,guild])
  useEffect(()=>{
    const stop=()=>{if(document.hidden)pause(true)}
    document.addEventListener("visibilitychange",stop)
    return ()=>document.removeEventListener("visibilitychange",stop)
  },[])
  function damage(u:Unit,ally:boolean){
    if(!fight)return 0
    const previous=fight.frames[fight.at-1]
    const old=previous?(ally?previous.us:previous.them):(ally?base.us:base.them)
    return (old.find(o=>o.slot===u.slot)?.hp??u.hp)-u.hp
  }
  function team(units:Unit[],ally:boolean){
    return <div className={c.team} data-ally={ally} data-solo={!guild}>
      {units.map(u=><div key={u.slot} data-out={!u.hp} style={{gridColumn:u.slot%3+1,gridRow:(u.slot>=3)===ally?2:1}}>
        <Icon n={u.icon}/><b>{u.hp}</b>
        {damage(u,ally)>0&&<span key={"d"+fight?.at} className={c.damage}>−{damage(u,ally)}</span>}
        <progress value={u.hp} max={u.max}/>
        {frame?.actor===u.slot&&frame.ally===ally&&<span key={fight?.at} className={c.strike}>✦</span>}
      </div>)}
    </div>
  }
  if(fight&&frame)return <section className={c.arena} data-testid="battle">
    <div className={c.row}><strong>{stage} ・ ターン {frame.turn}</strong>
      <button onClick={()=>pause(!paused)}>{paused?"再開":"一時停止"}</button></div>
    <div className={c.field}>
      {team(frame.them,false)}
      <strong className={c.call} key={reduced?0:fight.at} data-ally={frame.ally}>{frame.text}</strong>
      {team(frame.us,true)}
    </div>
    <div className={c.battleButtons}><button className={c.minor} onClick={()=>speed(!fast)}>速度 ×{fast?"3":"1"}</button>
    <button className={c.main} onClick={done}>結果へ<ChevronsRight/></button></div>
  </section>
  if(r.phase==="loot"){
    const prize=r.picks.length>0
    return <section className={c.loot}>
      <Icon n={r.streak?15:2}/><h1>{!r.streak?"あと一歩！":prize?(r.stage%4===1?"ボスを倒した！":"賞金首を倒した！"):r.streak+" 連勝！"}</h1>
      <p>{r.streak?"次は "+stage+"　":"ハート −1 ・ 同じ相手に再挑戦　"}所持 {r.gold} G</p>
      <h2>{prize?"お宝を1つ選ぼう":"次の準備を選ぼう"}</h2>
      {r.offer>0&&<button className={c.entry} onClick={()=>{
        const next=structuredClone(r);nextShop(next,3);update(next);sound("spell")
      }}><Icon n={13}/><div>寄り道 ・ 賞金首に挑む<small>敵の{r.offer===1?"体力＋40%":"攻撃＋34%"} ・ お宝と{r.stage*150}点</small></div><ChevronRight/></button>}
      {(prize?r.picks:[0,1,...(r.streak&&r.life<3?[2]:[])]).map(i=>{
        const [title,text,n]=prize?relics[i]:([["おこづかい","コインを3枚もらう",16],["お店のチケット","無料の入れ替えを2回追加",10],["ハートを回復","5コインでハート＋1",2]] as const)[i]
        return <button key={i} className={c.entry} disabled={!prize&&i===2&&r.gold<5} onClick={()=>{
          const next=structuredClone(r);nextShop(next,i);update(next);sound("coin")
        }}><Icon n={n}/><div>{title}<small>{text}</small></div><ChevronRight/></button>
      })}
    </section>
  }
  return <div className={c.plan} onPointerMove={track} onPointerUp={drop} onPointerCancel={()=>{move(null);drag.current=null}}>
    <div className={c.status}>
      <b>{stage} <small>/ 12</small></b>
      <span>{[0,1,2].map(i=><Heart key={i} size={17} fill={r.life>i?"#ff5276":"none"} color={r.life>i?"#cb2c50":"#a3978a"}/>)}</span>
      <span><Icon n={16}/>{r.gold}</span><button aria-label="遊び方と敵の情報" onClick={()=>showHelp(true)}><BadgeInfo/></button>
    </div>
    <div className={c.route}>{Array.from({length:12},(_,i)=><i key={i} data-current={r.stage===i+1} data-past={r.stage>i+1}>{(i+1)%4===0?"♛":i+1}</i>)}</div>
    <div className={c.left}>
      <button className={c.foe} data-boss={boss(r)||!!r.risk} onClick={()=>showHelp(true)}>
        <Icon n={lead.icon}/><div><strong>{boss(r)?"BOSS　":r.risk?"賞金首　":""}{enemyNames[lead.id]}</strong><small>{foes} ・ 敵の情報へ</small></div>
        {r.charms.length>0&&<b className={c.charms}><Icon n={15}/>×{r.charms.length}</b>}<span>{r.score} 点</span>
      </button>
      <div className={c.mat} data-guild={guild}>
        <div className={c.minirow}>
          <strong>{guild?"隊列":"魔法のカバン"}</strong>
          {b?<><span><Swords size={14}/>{b.atk}</span><span><Shield size={14}/>{b.armor}</span><span>回復 {b.heal}</span>
          {b.poison>0&&<span>毒 {Math.round(b.poison)}</span>}</>:traits.map((n,i)=><span key={i} data-on={n>=2}>{families[i]} {n}</span>)}
        </div>
        <div className={c.grid}>
          {r.grid.map((a,p)=>{
            const details=b?.details[p],id=a?.id
            const merge=chosen!=null&&a&&a.id===chosen&&a.lv<3
            return <button type="button" key={p} data-slot={p} data-locked={!r.open[p]} data-bonus={!!details?.bonus}
              data-target={!!sel&&r.open[p]&&(!a||!!merge)} aria-pressed={!sel?.stock&&sel?.pos===p}
              aria-label={(!r.open[p]?"拡張":a?book[a.id][0]+" Lv."+a.lv:"空き")+" "+(p+1)}
              onPointerDown={e=>{if(a)pointer(e,{stock:false,pos:p})}}
              onClick={()=>{if(!suppress.current)tile(sel,p)}}>
              {a&&id!==undefined?<><Icon n={iconOf(r,id)}/>
                <b>{"★".repeat(a.lv)}</b>{guild?<small>{book[id][0]}{a.copies===2?" ②":""}</small>:!!details?.bonus&&<small>+{details.bonus}</small>}
              </>:!r.open[p]?<><Plus size={16}/>3G</>:guild?<em>{p<3?"前列":"後列"}</em>:<PawPrint size={18}/>}
            </button>
          })}
        </div>
      </div>
    </div>
    <div className={c.right}>
      <div className={c.tip} role="status">
        <div><b>{note||(chosen!=null?book[chosen][0]:isFirst?"まずはお店で選ぼう":guild?"仲間をスカウト":"買い足して強化")}</b>
        <small>{tip}{!guild&&sel?.stock&&chosen!=null&&" ・ 攻"+book[chosen][3]+" 守"+book[chosen][4]+" 回"+book[chosen][5]}{detail&&"　攻"+detail.atk+" 守"+detail.armor+" 回"+detail.heal}{guild&&chosen!=null?" ・ "+families[clans[chosen]]+" 攻"+book[chosen][3]+" HP"+book[chosen][4]:""}</small>
        {sel?.stock&&<small>光るマスをタップで購入 ・ 同じ種類で強化</small>}</div>
        {card&&sel&&<button onClick={()=>{const n=structuredClone(r);n.gold+=sale(r,card);n.grid[sel.pos]=null;sound("sell");update(n,"売却したよ")}}>売る<br/>{sale(r,card)} G</button>}
        {sel&&<button aria-label="選択解除" onClick={()=>{select(null);say("")}}><X size={17}/></button>}
      </div>
      <div className={c.shop}>
        <div className={c.minirow}><strong>{guild?"仲間の酒場":"本日の入荷"}</strong>
          <button onClick={()=>{const n=structuredClone(r);if(roll(n)){sound("select");update(n)}else say(n.locks.every(Boolean)?"キープを外してから入れ替えよう":"2コイン必要だよ")}}>
            <RefreshCw size={13}/>入れ替え {r.free?"無料 "+r.free:"2G"}</button>
        </div>
        <div className={c.stock}>
          {r.stock.map((id,j)=><div key={j}>
            {id==null?<span>売り切れ</span>:<>
              <button aria-label={book[id][0]+" "+cost(r,id)+"G"} aria-pressed={!!sel?.stock&&sel.pos===j}
                onPointerDown={e=>pointer(e,{stock:true,pos:j})}
                onClick={()=>{if(!suppress.current){select(sel?.stock&&sel.pos===j?null:{stock:true,pos:j});sound("select");say("")}}}>
                <Icon n={iconOf(r,id)}/><strong>{book[id][0]}</strong><b data-poor={cost(r,id)>r.gold}>{cost(r,id)} G</b>
              </button>
              <button aria-label={book[id][0]+"をキープ"} aria-pressed={r.locks[j]} onClick={()=>{
                const n=structuredClone(r);n.locks[j]=!n.locks[j];sound("select");update(n,n.locks[j]?"次も残すよ":"キープ解除")
              }}>{r.locks[j]?<Lock size={13}/>:<LockOpen size={13}/>}キープ</button>
            </>}
          </div>)}
        </div>
      </div>
      <button className={c.main} onClick={start}><Swords size={20}/>{boss(r)?"ボスに挑戦":r.risk?"賞金首に挑戦":"バトル開始"}</button>
    </div>
    {ghost&&<div className={c.ghost} style={{left:ghost.x,top:ghost.y}}><Icon n={ghost.n}/></div>}
    {help&&<div className={c.veil}><section className={c.modal} role="dialog" aria-modal="true">
      <button className={c.close} aria-label="閉じる" onClick={()=>showHelp(false)}><X/></button>
      <h2>{stage}の相手</h2>
      <div className={c.preview}>{base.them.map(u=><div key={u.slot}><Icon n={u.icon}/>{u.slot<3?"前":"後"} 攻{u.attack}<br/>HP {u.hp}</div>)}</div>
      <p>コウモリは後列狙い。スライムは再生し、デビルは偶数ターンに強攻撃。ボスは3ターンごとに全体攻撃！</p>
      <h2>遊び方</h2>
      <p>商品 → マスの順にタップ。ドラッグでも置けるよ。置いた後も選んで移動・交換・売却。鍵で商品を次回もキープ。</p>
      <p>{guild?"同じ職業を重ねて3匹で進化。次はさらに2匹。前列が攻撃を受け、後列の弓・魔法・回復役を守るよ。同じ所属の異なる職業が2・3種類で強化。王国は体力、森は攻撃、星は毎手回復。":"同じ道具を重ねて最大Lv.3。上下左右の相性で強化されると金色に光るよ。＋マスを3コインで広げよう。"}</p>
      <p>毎戦全回復。{guild?12:10}ターン以内に倒せないとハート−1。4・8戦目のお宝はこの冒険中ずっと有効！</p>
      {r.charms.length>0&&<h2>持っているお宝</h2>}
      {r.charms.map(i=><div className={c.entry} key={i}><Icon n={relics[i][2]}/><div>{relics[i][0]}<small>{relics[i][1]}</small></div></div>)}
      <button className={c.main} onClick={()=>showHelp(false)}>わかった！</button>
    </section></div>}
  </div>
}
