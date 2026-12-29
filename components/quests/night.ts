import { random, pick, type Start, type Sound } from "./rules"

export const skills=[
 ["星くず",12,"近くの敵に星を連射。数と威力が上がる"],
 ["炎の輪",3,"まわりを回る火の玉を増やす"],
 ["氷の花",7,"周囲を凍らせて足を遅くする"],
 ["稲妻",6,"離れた敵にも連鎖する雷を落とす"],
 ["毛糸玉",5,"敵を貫く毛糸を放射状に発射"],
 ["魔導書",9,"すべての武器の発動を速くする"],
 ["王の冠",13,"ダメージを25%ずつ増やす"],
 ["銀の鈴",10,"宝石を遠くから引き寄せる"],
 ["肉球ブーツ",17,"移動速度アップ。ダッシュ時間を短縮"],
 ["ハート薬",2,"最大体力＋20。体力を40回復"],
 ["紺碧の盾",1,"被ダメージを15%ずつ軽減"],
 ["おさかな",4,"10秒ごとに体力を回復"],
] as const
export const pairs=[5,6,7,10,8]
export const evolutions=["流星群","太陽の王冠","絶対零度","雷神の一撃","毛糸の銀河"]
type Point={x:number;y:number}
type Mob=Point&{id:number;hp:number;max:number;size:number;spd:number;cool:number;frost:number;flash:number;burn:number;boss:boolean;wind:number;dx:number;dy:number}
type Shot=Point&{dx:number;dy:number;life:number;kind:number;hit:number}
type Drop=Point&{value:number}
export type Spark=Point&{kind:number;t:number;size:number}
export type Night=Start&{
  x:number;y:number;dx:number;dy:number;face:number;dash:number;cool:number;guard:number
  hp:number;max:number;time:number;kills:number;xp:number;lv:number;score:number
  skills:number[];clocks:number[];choices:number[];rolls:number
  boss:number;spawn:number;wave:number;streak:number;chain:number;peak:number
  warnings:{x:number;y:number;t:number}[];mobs:Mob[];shots:Shot[];drops:Drop[];fx:Spark[];dead:boolean;won:boolean
}
export function makeNight(start:Start):Night{
  const r:Night={...start,x:0,y:0,dx:0,dy:-1,face:1,dash:0,cool:0,guard:0,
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
export const needed=(r:Night)=>5+Math.floor(r.lv*2.7)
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
  if(i===9)r.max+=20
  r.hp=Math.min(r.max,r.hp+(i===9?32:4))
  r.guard=Math.max(.7,r.guard)
  r.choices=[]
}
export function dash(r:Night,x:number,y:number){
  if(r.cool>0||r.won||r.dead||r.choices.length)return false
  const len=Math.hypot(x,y)
  if(len){r.dx=x/len;r.dy=y/len}
  r.dash=.19
  r.guard=.46
  r.cool=2.3-.32*r.skills[8]
  return true
}
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y)
const clamp=(v:number)=>Math.max(-14,Math.min(14,v))
export const orbit=(r:Night)=>Array.from({length:r.skills[1]?(r.skills[1]+1+(evolved(r,1)?3:0)):0},(_,i)=>{
  const a=r.time*3.4+i*Math.PI*2/(r.skills[1]+1+(evolved(r,1)?3:0))
  return {x:r.x+2*Math.cos(a),y:r.y+2*Math.sin(a)}
})
function spawn(r:Night,a:number,radius:number,id:number,boss:boolean){
  const k=r.mode==="hard"?1.28:1
  const hp=(boss?[850,2600,6100][r.boss-1]:(14+Math.min(200,r.time)**1.3*.172)*[1,.7,1.7,1.2][id])*k
  const x=Math.cos(a)*radius,y=Math.sin(a)*radius
  const born=(p:number,d:number)=>Math.abs(p+d)>15?p-d:p+d
  r.mobs.push({x:born(r.x,x),y:born(r.y,y),id,hp,max:hp,boss,flash:0,burn:0,wind:0,dx:0,dy:0,
    size:boss?1.14:.40+(id===2?.16:0),spd:boss?1.6:(1.55+Math.min(200,r.time)*.008)*[1,1.53,.72,1.06][id],
    cool:boss?2:2+random(r)*2,frost:0})
}
export function stepNight(r:Night,dt:number,x:number,y:number,play:(s:Sound)=>void){
  if(r.dead||r.won||r.choices.length)return
  const l=r.skills
  const fast=1+l[5]*.17
  const power=(1+l[6]*.25)*(1+.021*(r.lv-1))
  const interval=r.time<55?5:r.time<115?3.5:2.7
  if(r.time>4 && r.time%interval+dt>=interval){
    r.warnings.push({x:r.x,y:r.y,t:1.32})
    if(r.time>70)r.warnings.push({x:r.x+3*r.dx,y:r.y+3*r.dy,t:1.36})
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
    r.spawn=Math.max(.17,.55-r.time*.0023)*(r.mode==="hard"?.8:1)
    if(r.mobs.length<85){
      const a=random(r)*Math.PI*2
      spawn(r,a,8.7,Math.floor(random(r)*Math.min(4,1+Math.floor(r.time/18))),false)
    }
  }
  if(r.time>=15*(r.wave+1)&&r.wave<12){
    r.wave++
    for(let j=0;j<10;j++)spawn(r,j*Math.PI/5+.32,7.5,(r.wave+1)%4,false)
  }
  if(r.boss<3&&r.time>=[55,115,180][r.boss]&&!r.mobs.some(m=>m.boss)){
    r.boss++
    spawn(r,-1.57,5.8,r.boss===3?5:4,true)
    play("spell")
  }
  function burst(p:Point,kind:number,size=1){
    if(r.fx.length<65)r.fx.push({x:p.x,y:p.y,kind,t:.32,size})
  }
  function hit(m:Mob,n:number){
    m.hp-=n*power
    m.flash=.1
  }
  const near=r.mobs.slice().sort((a,b)=>distance(r,a)-distance(r,b))
  const fire=(p:Point,a:number,spd:number,kind:number,hit:number)=>{
    r.shots.push({x:p.x,y:p.y,dx:Math.cos(a)*spd,dy:Math.sin(a)*spd,life:kind<0?3:1.1,kind,hit})
  }
  for(let i=0;i<l.length;i++)r.clocks[i]-=dt*(i===11?1:fast)
  if(l[11]&&r.clocks[11]<=0){r.clocks[11]=10;r.hp=Math.min(r.max,r.hp+l[11]*6)}
  if(near.length&&distance(r,near[0])<6.45&&r.clocks[0]<=0){
    r.clocks[0]=.61-l[0]*.075
    const k=evolved(r,0)
    for(let j=0;j<(k?6:l[0]);j++){
      const m=near[j%near.length]
      fire(r,Math.atan2(m.y-r.y,m.x-r.x)+Math.floor(j/near.length)*.06,15,0,12+l[0]*3)
    }
  }
  if(l[2]&&r.clocks[2]<=0){
    const k=evolved(r,2),radius=k?7:3.3+.5*l[2]
    r.clocks[2]=k?2:3.3-l[2]*.35
    burst(r,2,radius)
    for(const m of near)if(distance(m,r)<radius){hit(m,l[2]*9);m.frost=k?2.2:1.55}
  }
  if(l[3]&&r.clocks[3]<=0){
    r.clocks[3]=1.9
    for(const m of near.slice(0,evolved(r,3)?12:l[3]+1)){
      hit(m,16+l[3]*9);burst(m,3)
    }
  }
  if(l[4]&&r.clocks[4]<=0){
    r.clocks[4]=evolved(r,4)?.85:1.55
    const n=4+l[4]*3
    for(let j=0;j<n;j++)fire(r,r.time+j*6.283/n,10,4,9+l[4]*3)
  }
  const sparks=orbit(r)
  for(const m of r.mobs){
    m.flash-=dt;m.burn-=dt;m.frost-=dt;m.cool-=dt
    const a=Math.atan2(r.y-m.y,r.x-m.x)
    let v=m.spd*(m.frost>0?.31:1)
    if(m.boss||m.id===3){
      if(m.cool<=0){
        m.cool=m.boss?3.9:5
        m.wind=.84
        m.dx=Math.cos(a);m.dy=Math.sin(a)
      }
      if(m.wind>0){
        v=0;m.wind-=dt
        if(m.wind<=0){
          if(m.boss)for(let j=0;j<12;j++)fire(m,a+j*Math.PI/6,3.5,-1,13)
          else fire(m,Math.atan2(m.dy,m.dx),5,-1,8)
        }
      }
    }
    m.x+=Math.cos(a)*v*dt;m.y+=Math.sin(a)*v*dt
    if(m.burn<=0 && (sparks.some(p=>distance(p,m)<m.size+.34)||(r.dash&&distance(m,r)<m.size+.78))){
      hit(m,r.dash?38:8+l[1]*4)
      m.burn=.23
    }
  }
  function damage(hit:number){
    if(r.guard>0)return
    r.hp-=Math.ceil(hit*(1-.15*l[10])*(r.mode==="hard"?1.22:1))
    r.guard=.54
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
    }else for(const m of near){
      if(m.hp<=0||Math.abs(s.x-m.x)>1.6||distance(s,m)>m.size+.2)continue
      if(s.kind===4 && m.flash>.055)continue
      hit(m,s.hit)
      if(s.kind===0){s.life=0;break}
    }
  }
  r.shots=r.shots.filter(s=>s.life>0)
  const before=r.kills
  r.mobs=r.mobs.filter(m=>{
    if(m.hp>0){
      if(distance(r,m)<m.size+.23)damage(m.boss?20:11)
      return true
    }
    r.streak++;r.kills++;r.peak=Math.max(r.peak,r.streak);r.chain=2.2
    r.score+=m.boss?1000:10*Math.min(5,1+Math.floor(r.streak/8))
    burst(m,0,m.size*2)
    if(m.boss){
      if(m.id===5)r.won=true
      r.xp+=needed(r);r.hp=Math.min(r.max,r.hp+28)
      play("merge")
    }
    r.drops.push({x:m.x,y:m.y,value:m.id===2?2:1})
    return false
  })
  if(r.kills>before && (before<12||Math.floor(r.kills/4)>Math.floor(before/4)))play("pop")
  if(r.hp<=0&&!r.won){r.hp=0;r.dead=true;return}
  let got=false
  r.drops=r.drops.filter(p=>{
    const d=distance(r,p)
    if(d<.7){r.xp+=p.value;got=true;return false}
    if(d<2.28+l[7]*1.25||r.drops.length>125){p.x+=(r.x-p.x)*dt*8;p.y+=(r.y-p.y)*dt*8}
    return true
  })
  if(got)play("coin")
  if(r.xp>=needed(r)&&!r.won){
    r.xp-=needed(r);r.lv++;choose(r);play("level")
  }
  r.fx=r.fx.filter(p=>(p.t-=dt)>0)
}
