export type Game = "shop" | "guild" | "survivor"
export type Mode = "normal" | "hard" | "daily"
export type Start = { seed:number; hero:number; mode:Mode }
export type Result = {score:number; won:boolean; summary:string}
export type Sound = "select"|"sell"|"merge"|"coin"|"hit"|"dash"|"lose"|"win"|"spell"|"level"|"pop"|"pulse"|"shatter"
export type Tools = { sound:(s:Sound)=>void; finish:(r:Result)=>void; save:(s:object)=>void; reduced:boolean }
export function random(r:{seed:number}){
  r.seed=(Math.imul(1664525,r.seed)+1013904223)>>>0
  return r.seed/4294967296
}
export function pick<T>(r:{seed:number},bag:T[],count:number){
  const pool=[...bag],out:T[]=[]
  while(pool.length && out.length<count)out.push(pool.splice(Math.floor(random(r)*pool.length),1)[0])
  return out
}
export const games={
  shop:{title:"にゃんこ魔法雑貨店",sub:"星降る路地の小さなお店",story:"魔法の道具をカバンに詰めて、12階の夜の王を倒そう。",heroes:[[27,"トラちゃん","炎と剣の連携"],[21,"キキ","毒と氷の魔法"],[29,"フワ","盾と回復の守り"],[12,"星の店","星と虹の宝石"]]},
  guild:{title:"ねこねこ冒険団",sub:"風の丘と空の王国",story:"12の職業から仲間を集めて、王国を巡る12戦を勝ち抜こう。",heroes:[[18,"騎士隊","騎士と弓使い"],[21,"魔法隊","魔導士と聖騎士"],[23,"奇襲隊","忍者と僧侶"],[29,"王家隊","姫と吟遊詩人"]]},
  survivor:{title:"にゃんこ夜ふかしサバイバー",sub:"月明かりのお菓子通り",story:"敵を倒してフィーバー！ 3分後に現れる夜の王を倒そう。",heroes:[[28,"キキ","星を連射"],[27,"トラちゃん","炎で囲む"],[29,"フワ","氷で足止め"],[6,"雷のキキ","雷で連撃"]]},
} as const
export type Card = {id:number; lv:number; copies:number}
export const card=(id:number):Card=>({id,lv:1,copies:1})
type Goods = [string,string,number,number,number,number]
export const items:Goods[]=[
  ["肉球ソード","隣の道具1個で攻撃＋2",4,8,0,0],
  ["紺碧の盾","隣の盾・薬ごとに守り＋3",3,0,5,0],
  ["ハートの薬","毎ターン回復。隣の魚で＋3",4,0,0,3],
  ["灯火の種","隣の剣・魚ごとに攻撃＋6",4,5,0,0],
  ["ぴちぴち魚","炎と並べて焼き魚！ 攻撃＋8",2,3,0,0],
  ["魔法の毛糸","隣の道具の合計レベル×3攻撃",3,1,0,0],
  ["雷のお守り","3ターンごとに追加で18ダメージ",5,5,0,0],
  ["氷のかけら","隣の魔導書か毒茸で守り＋5",4,3,3,0],
  ["毒きのこ","毎ターン毒を3ずつ蓄積",4,1,0,0],
  ["桃色の魔導書","隣の炎・氷・雷・茸ごとに攻撃＋7",5,4,0,0],
  ["招き鈴","勝利時にレベル分のお金を獲得",3,2,1,0],
  ["月の帽子","隣の魔導書ごとに回復＋5",5,3,3,1],
  ["流れ星","カバンの角に置くと攻撃＋12",5,6,0,0],
  ["王の冠","縦横の隣が3つ以上なら攻撃＋18",6,5,2,0],
  ["虹の宝石","隣の基本攻撃と守りをコピー",6,0,0,0],
]
export const jobs:Goods[]=[
  ["騎士","前列で守り＋4。味方をかばう",4,8,56,2],
  ["弓使い","後列で威力1.6倍。弱った敵を狙う",3,11,26,0],
  ["僧侶","毎手、弱った仲間を12回復",4,4,26,0],
  ["魔導士","全体に同時攻撃",5,7,22,0],
  ["狂戦士","体力半分以下で攻撃が3倍",4,13,39,1],
  ["忍者","敵の後列を優先。初撃は3倍",4,10,30,0],
  ["氷術師","命中した相手の次の攻撃を半減",4,10,31,0],
  ["聖騎士","同じ列の後ろの仲間も守る",5,7,64,4],
  ["吟遊詩人","隣にいる味方の攻撃＋5",3,6,32,1],
  ["商人","勝利報酬＋2。所持金10以上で倍撃",3,7,34,1],
  ["影使い","前列を狙う連続攻撃",5,9,31,0],
  ["姫","毎手、味方全員の体力を4回復",6,5,35,1],
]
export const enemyNames=["わたあめゴースト","月夜のコウモリ","メロンスライム","火花デビル","ソーダドラゴン","夜の王"]
export const relics=[
 ["爪とぎ石","攻撃力＋15%",0],["守りの紋章","被ダメージ−15%",1],["幸運のお財布","毎戦のお金＋3",16],
 ["月光のしずく","毎ターン体力＋3",2],["一番星","初撃の威力＋60%",12],["お昼寝クッション","今すぐハートを1つ回復",17],
 ["猫の目","会心の一撃が20%で発生",14],["雷鳴の鈴","3ターンごとに追加攻撃",6],
] as const
export type Tactic = Start & {
  guild:boolean; stage:number; gold:number; life:number; grid:(Card|null)[]; open:boolean[]
  stock:(number|null)[]; locks:boolean[]; free:number; score:number; charms:number[]; picks:number[]
  risk:number; offer:number; phase:"prepare"|"loot"; streak:number; seen:number[]
}
export const power=(c:Card)=>[0,1,2.3,5][c.lv]
export function catalog(r:Tactic){return r.guild?jobs:items}
export const iconOf=(r:Tactic,id:number)=>id+(r.guild?18:0)
export function cost(r:Tactic,id:number){return catalog(r)[id][2]}
export function around(p:number,w:number){
  return [p-w,p+w,...(p%w?[p-1]:[]),...(p%w<w-1?[p+1]:[])]
}
export function roll(r:Tactic,paid=true){
  if(paid && r.locks.every(Boolean))return false
  if(paid && r.free<=0 && r.gold<2)return false
  if(paid){if(r.free)r.free--;else r.gold-=2}
  const pool=catalog(r).map((_,i)=>i)
  const held=r.grid.flatMap(c=>c && c.lv<3?[c.id]:[])
  const ids=pick(r,pool,4)
  if(held.length && random(r)<.72)ids[0]=pick(r,held,1)[0]
  r.stock=ids.map((id,i)=>r.locks[i]?r.stock[i]:id)
  return true
}
export function createTactic(start:Start,guild:boolean):Tactic{
  const size=guild?6:20
  const r:Tactic={...start,guild,stage:1,gold:guild?10:11,life:3,grid:Array(size).fill(null),
    open:Array.from({length:size},(_,p)=>guild||[1,2,3,6,7,8,11,12,13].includes(p)),
    stock:[],locks:Array(4).fill(false),free:1,score:0,charms:[],picks:[],risk:0,offer:0,phase:"prepare",streak:0,seen:[]}
  const pair=(guild?[[0,1],[7,3],[5,2],[8,11]]:[[0,3],[8,7],[1,2],[12,14]])[r.hero]
  r.grid[guild?1:7]=card(pair[0])
  r.grid[guild?4:8]=card(pair[1])
  if(!guild && r.hero===3){
    r.open[0]=true
    r.grid[0]=r.grid[7];r.grid[7]=null
    r.grid[1]=r.grid[8];r.grid[8]=null
  }
  r.seen=pair.slice()
  roll(r,false)
  r.stock[0]=guild?pair[0]:[4,9,0,6][r.hero]
  return r
}
export function buy(r:Tactic,index:number,p:number){
  const id=r.stock[index]
  if(id==null || !r.open[p] || r.gold<cost(r,id))return false
  const old=r.grid[p]
  if(old && (old.id!==id||old.lv===3))return false
  if(old){
    old.copies++
    if(!r.guild || old.copies===3){old.lv++;old.copies=1}
  }else r.grid[p]=card(id)
  if(!r.seen.includes(id))r.seen.push(id)
  r.gold-=cost(r,id)
  r.stock[index]=null
  r.locks[index]=false
  return true
}
export function sale(r:Tactic,c:Card){
  return Math.max(1,Math.floor(cost(r,c.id)*.65*((c.lv-1)*(r.guild?2:1)+c.copies)))
}
export function bag(r:Tactic){
  const sum={atk:4,armor:0,heal:0,poison:0,shock:0,coins:0}
  const details=r.grid.map((c,p)=>{
    if(!c)return null
    const adj=around(p,5).flatMap(i=>r.grid[i]?[r.grid[i]!]:[])
    const count=(...ids:number[])=>adj.filter(a=>ids.includes(a.id)).length
    const [,,,a,b,h]=items[c.id]
    let atk=a,armor=b,heal=h
    switch(c.id){
      case 0:atk+=2*adj.length;break
      case 1:armor+=3*count(1,2);break
      case 2:heal+=3*count(4);break
      case 3:atk+=6*count(0,4);break
      case 4:atk+=count(3)?8:0;break
      case 5:atk+=3*adj.reduce((t,i)=>t+i.lv,0);break
      case 6:sum.shock+=18*power(c);break
      case 7:armor+=count(8,9)?5:0;break
      case 8:sum.poison+=3*power(c);break
      case 9:atk+=7*count(3,6,7,8);break
      case 10:sum.coins+=c.lv;break
      case 11:heal+=5*count(9);break
      case 12:atk+=[0,4,15,19].includes(p)?12:0;break
      case 13:atk+=adj.length>=3?18:0;break
      case 14:for(const i of adj){atk+=items[i.id][3];armor+=items[i.id][4]}break
    }
    const k=power(c)
    sum.atk+=Math.round(atk*k);sum.armor+=Math.round(armor*k);sum.heal+=Math.round(heal*k)
    return {bonus:atk+armor+heal-a-b-h,atk:Math.round(atk*k),armor:Math.round(armor*k),heal:Math.round(heal*k)}
  })
  return {...sum,details}
}

export const families=["王国","森","星"]
export const clans=[0,1,2,2,0,1,2,0,1,1,2,0]
export const boss=(r:Tactic)=>r.stage%4===0
export function bonds(r:Tactic){
  return families.map((_,id)=>new Set(r.grid.flatMap(c=>c && clans[c.id]===id?[c.id]:[])).size)
}
export type Unit={slot:number; id:number; icon:number; hp:number; max:number; attack:number; armor:number; lv:number; frozen?:boolean}
export type Frame={us:Unit[]; them:Unit[]; text:string; turn:number; actor:number; ally:boolean}
export function formation(r:Tactic){
  const s=r.stage, hard=r.mode==="hard"?1.29:1
  const vitality=hard*(r.risk===1?1.4:1), strength=hard*(r.risk===2?1.34:1)
  const elite=boss(r)
  const type=elite?s===12?5:4:(s-1)%4
  const us:Unit[]=[],them:Unit[]=[]
  const unit=(slot:number,id:number,icon:number,hp:number,attack:number,armor=0,lv=1)=>({slot,id,icon,hp:Math.round(hp),max:Math.round(hp),attack:Math.round(attack),armor,lv})
  if(!r.guild){
    const b=bag(r)
    us.push(unit(1,0,[27,21,29,27][r.hero],102,b.atk,b.armor))
    them.push(unit(1,type,type+30,(52+30*s+9.4*s*s)*(elite?1.16:1)*vitality,(10+s*4.6)*(elite?1.09:1)*strength))
  }else{
    const [king,wood]=bonds(r)
    r.grid.forEach((c,p)=>{
      if(!c)return
      const [,,,a,h,d]=jobs[c.id]
      const k=[0,1,1.9,3.2][c.lv]*(c.copies===2?1.14:1)
      const bard=around(p,3).filter(i=>r.grid[i]?.id===8).length
      us.push(unit(p,c.id,c.id+18,h*k*(king>=3?1.32:king>=2?1.18:1),
        (a+5*bard)*k*(wood>=3?1.32:wood>=2?1.18:1)*(c.id===1&&p>=3?1.8:1)*(c.id===9&&r.gold>=10?2:1),
        d+(c.id===0&&p<3?4:0)+(p>=3&&r.grid[p-3]?.id===7?6:0),c.lv))
    })
    const n=Math.min(6,2+Math.floor((s-1)/2))
    for(let i=0;i<n;i++){
      const id=i===0?type:(s+i*3)%4
      const big=elite && i===0
      them.push(unit([1,4,0,5,2,3][i],id,30+id,
        (24+s*6+s*s*.79)*(big?1.95:id===2?1.24:1)*vitality,(5+s*1.94)*(big?1.38:1)*strength))
    }
  }
  return {us,them}
}
const living=(team:Unit[])=>team.filter(u=>u.hp>0)
const weakest=(team:Unit[])=>living(team).sort((a,b)=>a.hp-b.hp)[0]
function hurt(u:Unit,x:number){u.hp=Math.max(0,u.hp-Math.max(1,Math.round(x-u.armor)))}
function heal(u:Unit,x:number){u.hp=Math.min(u.max,u.hp+Math.round(x))}
export function battle(r:Tactic){
  const {us,them}=formation(r)
  const f:Frame[]=[]
  const rng={seed:r.seed}
  const has=(i:number)=>r.charms.includes(i)
  const b=r.guild?null:bag(r)
  const stars=r.guild?bonds(r)[2]:0
  function snap(turn:number,text:string,actor:number,ally:boolean){
    f.push({us:us.map(u=>({...u})),them:them.map(u=>({...u})),text,actor,turn,ally})
  }
  const total=(team:Unit[])=>team.reduce((t,u)=>t+u.hp,0)
  const limit=r.guild?12:10
  for(let t=1;t<=limit && total(us) && total(them);t++){
    for(const u of living(us)){
      if(!total(them))break
      const id=r.guild?u.id:-1
      const crit=has(6)&&random(rng)<.2
      const before=total(them)
      let hit=u.attack*(has(0)?1.15:1)*(has(4)&&t===1?1.6:1)*(crit?1.8:1)
      if(t%3===0 && has(7))hit+=r.guild?6:40
      if(b){
        hit+=b.poison*t+(t%3===0?b.shock:0)
        heal(u,b.heal)
      }
      const foes=living(them)
      const target=id===1?weakest(them):id===5?foes.find(v=>v.slot>=3)??foes[0]:foes.find(v=>v.slot<3 && v.slot===u.slot%3)??foes.find(v=>v.slot<3)??foes[0]
      if(id===2)heal(living(us).sort((a,b)=>(b.max-b.hp)-(a.max-a.hp))[0],12*u.lv)
      if(id===11)living(us).forEach(v=>heal(v,4*u.lv))
      if(id===4&&u.hp*2<=u.max)hit*=3
      if(id===5&&t===1)hit*=3
      if(id===6)target.frozen=true
      if(id===3)foes.forEach(v=>hurt(v,hit))
      else hurt(target,id===10?hit*2:hit)
      const verb=crit?"会心！":id===3?"星雨":id===2||id===11?"回復":id===6?"氷結":id===5?"奇襲":b&&b.shock&&t%3===0?"落雷！":id>=0?jobs[id][0]:"魔法攻撃"
      snap(t,verb+"　"+(before-total(them))+" ダメージ",u.slot,true)
    }
    for(const v of living(them)){
      if(!total(us))break
      const friends=living(us)
      const before=total(us)
      const front=friends.filter(u=>u.slot<3)
      const target=(r.guild&&v.id===1?friends.find(u=>u.slot>=3):null)??front.find(u=>u.id===0)??front.find(u=>u.slot===v.slot%3)??front[0]??friends[0]
      const hit=v.attack*(r.guild&&target.slot<3&&[1,2,3,8,11].includes(target.id)?1.35:1)*(has(1)?.85:1)*(v.frozen?.5:1)*(v.id===3&&t%2===0?1.5:1)
      v.frozen=false
      const sweep=v.id>=4&&t%3===0
      if(sweep)friends.forEach(u=>hurt(u,hit*(r.guild?.78:1.65)))
      else hurt(target,hit)
      if(v.id===2)heal(v,v.max*.055)
      snap(t,(sweep?"大嵐！":enemyNames[v.id])+"　−"+(before-total(us)),v.slot,false)
    }
    for(const u of living(us))heal(u,(has(3)?3:0)+(stars>=3?5:stars>=2?3:0))
  }
  return {frames:f,won:total(them)===0}
}
export function settle(r:Tactic,won:boolean):Result|null{
  const b=boss(r)
  const bounty=won&&r.risk>0
  r.risk=0
  if(won){
    if(bounty)r.score+=r.stage*150
    r.streak++
    r.score+=r.stage*100+50*r.streak+(b?500:0)
  }else{r.life--;r.streak=0}
  if(!r.life || (won&&r.stage===12)){
    return {won,score:r.score+(won?500*r.life:0),summary:r.stage+(r.guild?"戦目":"階")+" ・ "+r.seen.length+"種類を集めたよ"}
  }
  const bonus=r.guild?2*r.grid.filter(c=>c?.id===9).length:bag(r).coins
  r.gold+=(won?6:5)+(r.charms.includes(2)?3:0)+Math.min(4,bonus)
  r.free=1
  if(won)r.stage++
  r.phase="loot"
  const pool=relics.map((_,i)=>i).filter(i=>i===5?r.life<3:!r.charms.includes(i))
  r.picks=won && (b||bounty)?pick(r,pool,3):[]
  r.offer=won&&!b&&!bounty&&(r.stage%4===3||r.stage%4===2)?(random(r)<.5?1:2):0
  return null
}
export function nextShop(r:Tactic,take:number){
  if(r.picks.length){
    if(!r.picks.includes(take))return
    if(take===5)r.life++
    else r.charms.push(take)
  } else if(take===3 && r.offer){r.risk=r.offer;r.offer=0}
  else if(take===0)r.gold+=3
  else if(take===1)r.free+=2
  else if(take===2 && r.streak && r.life<3 && r.gold>=5){r.life++;r.gold-=5}
  r.picks=[]
  roll(r,false)
  r.phase="prepare"
}
