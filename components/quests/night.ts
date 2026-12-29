import { random, pick, type Start, type Sound } from "./rules"

export const skills=[
 ["星くず",12,"近くの敵を星で撃つ"],
 ["炎の輪",3,"火の玉が周りを回る"],
 ["氷の花",7,"周りの敵を凍らせて遅くする"],
 ["稲妻",6,"複数の敵に雷を落とす"],
 ["毛糸玉",5,"全方向に貫通弾を撃つ"],
 ["魔導書",9,"攻撃速度が15%上がる"],
 ["王の冠",13,"攻撃力が20%上がる"],
 ["銀の鈴",10,"宝石を拾える範囲が広がる"],
 ["肉球ブーツ",17,"移動速度アップ。ダッシュの間隔が0.25秒短くなる"],
 ["ハート薬",2,"最大HP＋15、HPを30回復"],
 ["紺碧の盾",1,"受けるダメージを12%減らす"],
 ["おさかな",4,"10秒ごとにHPを3回復"],
] as const
export const pairs=[5,6,7,10,8]
export const evolutions=["流星群","太陽の王冠","絶対零度","雷神の一撃","毛糸の銀河"]
type Point={x:number;y:number}
type Mob=Point&{uid?:number;id:number;hp:number;max:number;size:number;spd:number;cool:number;frost:number;flash:number;burn:number;boss:boolean;wind:number;dx:number;dy:number}
type Shot=Point&{dx:number;dy:number;life:number;kind:number;hit:number;last?:number}
type Drop=Point&{value:number;pull?:boolean}
export type Spark=Point&{kind:number;t:number;size:number;fromX?:number;fromY?:number}
export type Night=Start&{
  x:number;y:number;dx:number;dy:number;face:number;dash:number;cool:number;guard:number
  charge:number;fever:number;bursts:number;hurt:number;serial:number;alarm:number;popAt:number;coinAt:number
  hp:number;max:number;time:number;kills:number;xp:number;lv:number;score:number
  skills:number[];clocks:number[];choices:number[];rolls:number
  boss:number;spawn:number;wave:number;streak:number;chain:number;peak:number
  warnings:{x:number;y:number;t:number}[];mobs:Mob[];shots:Shot[];drops:Drop[];fx:Spark[];dead:boolean;won:boolean
}
export function makeNight(start:Start):Night{
  const r:Night={...start,x:0,y:0,dx:0,dy:-1,face:1,dash:0,cool:0,guard:0,
    charge:0,fever:0,bursts:0,hurt:0,serial:0,alarm:6,popAt:0,coinAt:0,
    hp:100,max:100,time:0,kills:0,xp:0,lv:1,score:0,
    skills:Array(12).fill(0),clocks:Array(12).fill(0),choices:[],rolls:3,
    boss:0,spawn:0,wave:0,streak:0,chain:0,peak:0,
    warnings:[],mobs:[],shots:[],drops:[],fx:[],dead:false,won:false}
  r.skills[start.hero]=1
  if(start.hero!==0)r.skills[0]=1
  else r.skills[0]=2
  for(let i=0;i<13;i++)spawn(r,i/13*6.283,4.5+(i%3)*.74,i%5===0?2:0,false)
  return r
}
// Older paused runs predate the fever gauge and projectile hit tracking.
export function restoreNight(r:Night){
  r.charge??=0;r.fever??=0;r.bursts??=0;r.hurt??=0;r.serial??=0
  r.alarm??=r.time+3;r.popAt??=0;r.coinAt??=0
  for(const m of r.mobs)m.uid??=++r.serial
  return r
}
export const costForFever=(r:Night)=>Math.min(108,28+11*r.bursts)
export const needed=(r:Night)=>6+Math.floor(r.lv*4.6+.39*r.lv*r.lv)
export const evolved=(r:Night,i:number)=>r.skills[i]>=3 && r.skills[pairs[i]]>0
export function choose(r:Night){
  const available=r.skills.flatMap((lv,i)=>lv<3?[i]:[])
  const options=pick(r,available,3)
  // Guarantee a build path without forcing a particular weapon.
  if(random(r)<.66){
    const synergy=available.filter(i=>i<5?r.skills[i]>0:pairs.includes(i)&&r.skills[pairs.indexOf(i)]>=2)
    const id=pick(r,synergy,1)[0]
    if(id!==undefined&&!options.includes(id))options[0]=id
  }
  r.choices=options.length?options:[12]
}
export function upgrade(r:Night,i:number){
  if(!r.choices.includes(i))return
  if(i===12)r.score+=1000
  else r.skills[i]++
  if(i===9)r.max+=15
  r.hp=Math.min(r.max,r.hp+(i===9?30:0))
  r.guard=Math.max(.48,r.guard)
  r.choices=[]
}
export function dash(r:Night,x:number,y:number){
  if(r.cool>0||r.won||r.dead||r.choices.length)return false
  const len=Math.hypot(x,y)
  if(len){r.dx=x/len;r.dy=y/len}
  r.dash=.19
  r.guard=Math.max(r.guard,.38)
  r.cool=2.1-.25*r.skills[8]
  return true
}
const dist2=(a:Point,b:Point)=>(a.x-b.x)**2+(a.y-b.y)**2
const distance=(a:Point,b:Point)=>Math.sqrt(dist2(a,b))
const clamp=(v:number)=>Math.max(-14,Math.min(14,v))
export const orbit=(r:Night)=>Array.from({length:r.skills[1]?(r.skills[1]+1+(evolved(r,1)?3:0)):0},(_,i)=>{
  const a=r.time*3.4+i*Math.PI*2/(r.skills[1]+1+(evolved(r,1)?3:0))
  return {x:r.x+2*Math.cos(a),y:r.y+2*Math.sin(a)}
})
function spawn(r:Night,a:number,radius:number,id:number,boss:boolean){
  const k=r.mode==="hard"?1.12:1
  const hp=(boss?[1540,4200,7900][r.boss-1]:(12+Math.min(210,r.time)**1.44*.094)*[1,.4,2.3,1.5][id])*k
  const x=Math.cos(a)*radius,y=Math.sin(a)*radius
  const born=(p:number,d:number)=>Math.abs(p+d)>15?p-d:p+d
  r.mobs.push({uid:++r.serial,x:born(r.x,x),y:born(r.y,y),id,hp,max:hp,boss,flash:0,burn:0,wind:0,dx:0,dy:0,
    size:boss?1.14:.36+(id===2?.16:0),spd:(boss?2.15+.25*r.boss:(1.93+Math.min(200,r.time)*.011)*[1,1.54,.76,.94][id])*(k>1?1.035:1),
    cool:boss?2:2+random(r)*2,frost:0})
}
export function stepNight(r:Night,dt:number,x:number,y:number,play:(s:Sound)=>void){
  if(r.dead||r.won||r.choices.length)return
  const l=r.skills
  const hard=r.mode==="hard"
  r.fever=Math.max(0,r.fever-dt)
  r.hurt=Math.max(0,r.hurt-dt)
  const fast=(1+l[5]*.15)*(r.fever?1.65:1)
  const power=(1+l[6]*.2)*(1+.006*(r.lv-1))*(r.fever?1.3:1)
  const phase=r.time<55?0:r.time<115?1:r.time<180?2:3
  if(r.time>=r.alarm){
    r.alarm=r.time+[5.4,4.5,3.9,3.4][phase]*(hard?.83:1)
    r.warnings.push({x:r.x,y:r.y,t:1.24})
    if(phase>0){
      // Aim ahead of the current heading, with alternating flanks later in the run.
      const lead=4.7
      r.warnings.push({x:clamp(r.x+lead*r.dx),y:clamp(r.y+lead*r.dy),t:1.12})
      if((phase>=2||hard)&&Math.floor(r.time/4)%3!==0){
        for(const side of [-1,1]){
          r.warnings.push({x:clamp(r.x+4*r.dx-side*3*r.dy),y:clamp(r.y+4*r.dy+side*3*r.dx),t:1.2})
        }
      }
    }
  }
  r.time+=dt
  r.cool=Math.max(0,r.cool-dt)
  r.guard=Math.max(0,r.guard-dt)
  r.chain-=dt
  if(r.chain<=0)r.streak=0
  const dir=Math.hypot(x,y)
  if(dir && !r.dash){r.dx=x/dir;r.dy=y/dir}
  if(Math.abs(r.dx)>.1)r.face=Math.sign(r.dx)
  const speed=r.dash?20:Math.min(dir,1)*(5+.53*l[8])
  r.x=clamp(r.x+r.dx*speed*dt)
  r.y=clamp(r.y+r.dy*speed*dt)
  r.dash=Math.max(0,r.dash-dt)
  r.spawn-=dt
  if(r.spawn<=0){
    const progress=Math.min(1,r.time/180)
    r.spawn=(.55-progress*.26)*(hard?.93:1)
    const a=random(r)*Math.PI*2
    const n=r.time<15?2:phase<1?3:4
    for(let j=0;j<n&&r.mobs.length<126;j++){
      const u=random(r)
      const id=r.time<12?0:u<.124&&r.time>24?3:u<.22?2:u<.47?1:0
      spawn(r,a+j*.21,8.7+random(r)*1.2,id,false)
    }
  }
  // Alternate a dense flock, broken encirclement and two flanking columns.
  if(r.time>=10*(r.wave+1)){
    r.wave++
    const a=random(r)*Math.PI*2
    const n=18+phase*6
    for(let j=0;j<n&&r.mobs.length<156;j++){
      const angle=r.wave%3===1?a+j%9*.15:r.wave%3===2?a+j*5.4/n:a+(j%2)*Math.PI+(j%10)*.09
      spawn(r,angle,7.8+Math.floor(j/9)*.95,r.wave%3===2?0:1,false)
    }
  }
  if(r.boss<3&&r.time>=[55,115,180][r.boss]&&!r.mobs.some(m=>m.boss)){
    r.boss++
    spawn(r,-1.57,5.8,r.boss===3?5:4,true)
    play("spell")
  }
  function burst(p:Point,kind:number,size=1){
    if(r.fx.length<60)r.fx.push({x:p.x,y:p.y,kind,t:.32,size})
  }
  function hit(m:Mob,n:number){
    m.hp-=n*power
    m.flash=.1
  }
  // Only the closest targets are needed by the star and lightning weapons.
  const near=r.mobs.filter(m=>dist2(m,r)<100).sort((a,b)=>dist2(r,a)-dist2(r,b))
  const fire=(p:Point,a:number,spd:number,kind:number,hit:number)=>{
    r.shots.push({x:p.x,y:p.y,dx:Math.cos(a)*spd,dy:Math.sin(a)*spd,life:kind<0?3:1.1,kind,hit})
  }
  for(let i=0;i<l.length;i++)r.clocks[i]-=dt*(i===11?1:fast)
  if(l[11]&&r.clocks[11]<=0){r.clocks[11]=10;r.hp=Math.min(r.max,r.hp+l[11]*3)}
  if(near.length&&distance(r,near[0])<6.45&&r.clocks[0]<=0){
    r.clocks[0]=.47-l[0]*.058
    const k=evolved(r,0)
    for(let j=0;j<(k?7:l[0]+1);j++){
      const m=near[j%near.length]
      fire(r,Math.atan2(m.y-r.y,m.x-r.x)+Math.floor(j/near.length)*.06,18,0,12+l[0]*4)
    }
  }
  if(l[2]&&r.clocks[2]<=0){
    const k=evolved(r,2),radius=k?7:3.3+.5*l[2]
    r.clocks[2]=k?1.85:3-l[2]*.35
    burst(r,2,radius)
    for(const m of near)if(distance(m,r)<radius){hit(m,l[2]*10);m.frost=m.boss?.36:k?1.34:1.05}
  }
  if(l[3]&&r.clocks[3]<=0){
    r.clocks[3]=1.45
    let from:Point=r
    for(const m of near.slice(0,evolved(r,3)?14:l[3]+2)){
      if(dist2(m,r)>100)break
      hit(m,16+l[3]*12)
      r.fx.push({x:m.x,y:m.y,fromX:from.x,fromY:from.y,kind:3,t:.24,size:1})
      from=m
    }
  }
  if(l[4]&&r.clocks[4]<=0){
    r.clocks[4]=evolved(r,4)?.8:1.38
    const n=4+l[4]*3
    for(let j=0;j<n;j++)fire(r,r.time+j*6.283/n,11,4,11+l[4]*4)
  }
  const sparks=orbit(r)
  for(const m of r.mobs){
    m.flash-=dt;m.burn-=dt;m.frost-=dt;m.cool-=dt
    const a=Math.atan2(r.y-m.y,r.x-m.x)
    let v=m.spd*(m.frost>0?.42:1)
    if(m.boss||m.id===3){
      if(m.cool<=0){
        m.cool=m.boss?3.0-r.boss*.46:4
        m.wind=m.boss?.72:.92
        m.dx=Math.cos(a);m.dy=Math.sin(a)
      }
      if(m.wind>0){
        v=0;m.wind-=dt
        if(m.wind<=0){
          if(m.boss){
            const count=8+r.boss*4
            const aim=Math.atan2(m.dy,m.dx)
            for(let j=0;j<count;j++){
              if(j%6===3)continue
              fire(m,aim+j*2*Math.PI/count,4.5+r.boss*.65,-1,15)
            }
          }
          else fire(m,Math.atan2(m.dy,m.dx),5,-1,8)
        }
      }
    }
    m.x+=Math.cos(a)*v*dt;m.y+=Math.sin(a)*v*dt
    if(m.burn<=0 && (sparks.some(p=>distance(p,m)<m.size+.34)||(r.dash&&distance(m,r)<m.size+.78))){
      hit(m,r.dash?54+r.lv:9+l[1]*5)
      m.burn=.21
    }
  }
  function damage(hit:number){
    if(r.guard>0)return
    r.hp-=Math.ceil(hit*(1-.12*l[10])*(hard?1.14:1))
    r.guard=.5;r.hurt=.29;r.streak=0;r.chain=0
    play("hit")
  }
  r.warnings=r.warnings.filter(p=>{
    p.t-=dt
    if(p.t>0)return true
    burst(p,5,1.65)
    if(distance(p,r)<1.65)damage(26)
    return false
  })
  for(const s of r.shots){
    s.x+=s.dx*dt;s.y+=s.dy*dt;s.life-=dt
    if(s.kind<0){
      if(distance(s,r)<.52 && !r.dash){damage(s.hit);s.life=0}
    }else for(const m of r.mobs){
      if(m.hp<=0||Math.abs(s.x-m.x)>1.6||distance(s,m)>m.size+.2)continue
      if(m.uid===s.last||m.flash>.075&&s.kind===4)continue
      s.last=m.uid
      hit(m,s.hit)
      if(s.kind===0&&!r.fever&&(!evolved(r,0)||s.life<.88)){s.life=0;break}
    }
  }
  r.shots=r.shots.filter(s=>s.life>0)
  const before=r.kills
  r.mobs=r.mobs.filter(m=>{
    if(m.hp>0){
      // Enemy shots and contact share the same invulnerability window.
      if(dist2(r,m)<(m.size+.23)**2)damage(m.boss?22:12+phase*2)
      return true
    }
    r.streak++;r.kills++;r.peak=Math.max(r.peak,r.streak);r.chain=1.7
    r.score+=m.boss?1000:10*Math.min(5,1+Math.floor(r.streak/8))
    burst(m,0,m.size*2)
    if(m.boss){
      if(m.id===5)r.won=true
      r.xp+=needed(r);r.hp=Math.min(r.max,r.hp+4)
      play("merge")
    }
    r.drops.push({x:m.x,y:m.y,value:m.id===2?2:1})
    return false
  })
  if(!r.fever)r.charge+=r.kills-before
  if(r.kills>before && r.time>=r.popAt){
    r.popAt=r.time+.075
    play(r.kills-before>=3?"shatter":"pop")
  }
  if(!r.fever&&r.charge>=costForFever(r)&&!r.won&&r.hp>0){
    r.fever=3.5;r.charge=0;r.bursts++
    for(const m of r.mobs)if(dist2(r,m)<36)hit(m,60+r.lv*3)
    r.shots=r.shots.filter(s=>s.kind>=0)
    for(const p of r.drops)p.pull=true
    r.fx.push({x:r.x,y:r.y,kind:6,t:.48,size:6})
    play("pulse")
  }
  if(r.hp<=0&&!r.won){r.hp=0;r.dead=true;return}
  let got=false
  r.drops=r.drops.filter(p=>{
    const d=distance(r,p)
    if(d<.7){r.xp+=p.value;got=true;return false}
    if(d<2.25+l[7]*1.15||r.drops.length>150||r.fever)p.pull=true
    if(p.pull){p.x+=(r.x-p.x)*dt*8;p.y+=(r.y-p.y)*dt*8}
    return true
  })
  if(got&&r.time>=r.coinAt){r.coinAt=r.time+.09;play("coin")}
  if(r.xp>=needed(r)&&!r.won){
    r.xp-=needed(r);r.lv++;choose(r);play("level")
  }
  r.fx=r.fx.filter(p=>(p.t-=dt)>0)
}
