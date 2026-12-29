export const pilots = ["トラちゃん", "キキ", "フワ"]
export const skies = [
  { name: "にじの丘", speed: 13, length: 480, level: "やさしい", sky: "#a7e7ff", fog: "#fff8f1", road: ["#ffacc7", "#ffdf9b", "#89e3de"] },
  { name: "いちご夕焼け", speed: 16, length: 680, level: "ふつう", sky: "#ffcfb1", fog: "#ffdfcd", road: ["#ed93be", "#ffc27a", "#ff9f9c"] },
  { name: "星の海", speed: 19, length: 880, level: "むずかしい", sky: "#7b84ce", fog: "#a197e4", road: ["#aa92ff", "#80acea", "#58cdd8"] },
]
export type Action = "left" | "right" | "jump" | "dive"
export type Effect = "jump" | "star" | "turbo" | "ouch" | "heal" | "finish" | "turn" | "ring" | "perfect" | "dive"
export type Item = { z:number; lane:number; kind:"star" | "cloud" | "heart" | "ring" }
export const laneWidth = 2.55
export const raceKey = (course:number, endless=false) => (endless?"sky-rush-":"sky-")+course
export const turboTime = 4
export const sectorLength = 80
export const medals = [15000,23000,34000]

// Four beats per section. Lowercase is an open trail, uppercase narrows
// to one lane. + is a fork, ^ a hurdle, ~ a slalom, * a recovery.
const charts = [
  ["c+ r C l", "l+ c~ R c*", "r+ c L c^", "l~ C r+ c*", "R c L c^"],
  ["c+ L c~ R", "r^ C l+ L", "c~ r+ c* L", "L r C r^",
   "r+ L l~ C", "l^ c* R c+", "r~ C l+ R", "L c^ c R"],
  ["c+ R l~ C", "r^ L c+ R", "l~ C r^ l*", "L r+ C l^", "r~ R c+ L",
   "l^ C r~ c*", "L r+ R c^", "l~ R L r+", "C l^ R c*", "r+ C L c^"],
]

function section(start:number, pattern:string, flip=1) {
  const rows:Item[]=[]
  const add=(z:number,lane:number,kind:Item["kind"])=>rows.push({z:start+z,lane:flip*lane,kind})
  pattern.split(" ").forEach((beat,i)=>{
    const lane="lcr".indexOf(beat[0].toLowerCase())-1
    const z=i*20
    const mark=beat[1]
    if(mark==="^"){
      // Leave space to see the jump before landing on the next trail.
      for(const d of [-1,0,1]) add(z+6,d,"cloud")
      add(z+6,lane,"ring")
      add(z+12,lane,"star")
    } else if(mark==="+"){
      // The star and the high ring are alternative rewards at one crossing.
      const high=lane===0?(i%2?-1:1):0
      add(z+6,high,"cloud")
      add(z+6,high,"ring")
      add(z+6,lane,"star")
      add(z+12,lane,"star")
    } else if(mark==="~"){
      add(z,lane,"star")
      add(z+8,0,"star")
      add(z+8,lane||1,"cloud")
      add(z+15,lane===0?-1:-lane,"star")
    } else {
      if(beat[0]===beat[0].toUpperCase()){
        for(const d of [-1,0,1]) if(d!==lane) add(z+5,d,"cloud")
      }
      add(z,lane,mark==="*"?"heart":"star")
      add(z+5,lane,"star")
      add(z+10,lane,"star")
    }
  })
  return rows.sort((a,b)=>a.z-b.z)
}

function opening() {
  return section(16,"c R c c")
    .filter(item=>item.z<66)
}

export function makeCourse(course:number) {
  const end=skies[course].length
  return [...opening(),...charts[course].flatMap((p,i)=>section(74+i*sectorLength,p))]
    .filter(item=>item.z<=end-9)
}

export class SkyRace {
  readonly track
  readonly items:Item[]
  next=0
  lane=0
  x=0
  distance=0
  time=0
  lives=3
  jump=0
  velocity=0
  shield=0
  turbo=0
  chain=0
  stars=0
  score=0
  combo=0
  maxCombo=0
  rings=0
  perfects=0
  bonus=0
  status:"ready"|"running"|"paused"|"won"|"lost"="ready"
  get takeoff(){
    for(let i=this.next;i<this.items.length;i++){
      const item=this.items[i], seconds=(item.z-this.distance)/this.speed
      if(seconds>.59) break
      if(item.kind==="ring" && seconds>.21 && this.jump===0) return true
    }
    return false
  }

  private buffer=0
  private inputFrom=0
  private slide=0
  private frontier=74
  private lastPattern=-1
  private seed:number

  constructor(readonly course:number, readonly emit:(effect:Effect)=>void, readonly endless=false, seed=1) {
    this.track=skies[course]
    this.items=endless?opening():makeCourse(course)
    this.seed=seed>>>0
    if(endless) this.refill()
  }

  get multiplier(){ return Math.min(4,1+Math.floor(this.combo/8)) }
  get speed(){
    const ramp=this.endless?this.distance/1450:.26*this.distance/this.track.length
    return Math.min(25,this.track.speed*(1+ramp))*(this.turbo?1.28:1)
  }
  get sector(){return 1+Math.floor(this.distance/400)}

  private random(){
    this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0
    return this.seed/4294967296
  }

  private refill(){
    if(this.next>100) { this.items.splice(0,this.next); this.next=0 }
    while(this.frontier<this.distance+160) {
      const tier=Math.min(2,this.course+Math.floor(this.frontier/480))
      const patterns=charts[tier]
      let pick=Math.floor(this.random()*patterns.length)
      if(pick===this.lastPattern) pick=(pick+1)%patterns.length
      this.lastPattern=pick
      this.items.push(...section(this.frontier,patterns[pick],this.random()<.5?-1:1))
      this.frontier+=sectorLength
    }
  }

  act(action:Action){
    if(this.status!=="running")return
    if(action==="jump"){
      if(this.jump<=0 && this.velocity<=0) this.launch()
      else if(this.velocity<0 && this.jump<1.32) this.buffer=.14
    } else if(action==="dive"){
      if(this.jump>.12 && this.velocity> -15){
        this.velocity=-16
        this.buffer=0
        this.emit("dive")
      }
    } else {
      const to=this.lane+(action==="left"?-1:1)
      if(Math.abs(to)>1)return
      this.lane=to
      this.inputFrom=this.x
      this.slide=0
      this.emit("turn")
    }
  }

  private launch(){
    this.velocity=12.7
    this.buffer=0
    this.emit("jump")
  }

  advance(dt:number){
    while(dt>0 && this.status==="running"){
      const step=Math.min(dt,1/120)
      this.tick(step)
      dt-=step
    }
  }

  private tick(dt:number){
    this.time+=dt
    this.shield=Math.max(0,this.shield-dt)
    this.turbo=Math.max(0,this.turbo-dt)
    this.buffer=Math.max(0,this.buffer-dt)
    this.velocity-=34*dt
    this.jump=Math.max(0,this.jump+this.velocity*dt)
    if(!this.jump) {
      this.velocity=0
      if(this.buffer>0) this.launch()
    }
    // Respond on the very next frame, then ease into the destination.
    const target=this.lane*laneWidth
    const span=Math.abs(target-this.inputFrom)/laneWidth
    this.slide=Math.min(1,this.slide+dt/(.10+.038*span))
    this.x=target+(this.inputFrom-target)*(1-this.slide)**2
    this.distance+=dt*this.speed
    if(this.endless && this.distance+85>this.frontier) this.refill()
    while(this.next<this.items.length && this.items[this.next].z<=this.distance){
      this.cross()
      if(this.lives===0){this.status="lost";return}
    }
    if(!this.endless && this.distance>=this.track.length){
      this.distance=this.track.length
      this.score+=this.lives*250
      this.status="won"
      this.emit("finish")
    }
  }

  // Resolve a whole row once. Taking a high route must never count as
  // missing a star on the low route or hitting the cloud under the ring.
  private cross(){
    const z=this.items[this.next].z
    let danger=false, ring=false, star=false, onLine=false, heart=false
    while(this.next<this.items.length && this.items[this.next].z===z){
      const item=this.items[this.next++]
      const offset=Math.abs(this.x-item.lane*laneWidth)
      const close=offset<1.32
      switch(item.kind){
        case "cloud": danger ||= offset<1.03 && this.jump<.71; break
        case "ring": ring ||= close && this.jump>=1.08; break
        case "heart": heart ||= close || this.turbo>0; break
        case "star": star=true; onLine ||= close; break
      }
    }
    if(danger && !this.shield && !this.turbo){
      this.chain=this.combo=0
      this.lives--
      this.shield=1.35
      this.emit("ouch")
      return
    }
    if(danger && this.turbo) this.score+=50
    if(heart){
      this.lives=Math.min(3,this.lives+1)
      this.score+=100
      this.emit("heal")
    }
    if(ring){
      const perfect=this.jump>=2.04
      this.rings++
      if(perfect)this.perfects++
      this.bonus=(perfect?350:180)*this.multiplier
      this.score+=this.bonus
      this.emit(perfect?"perfect":"ring")
    }
    if(!star && !ring)return
    if(!ring && !onLine && !this.turbo){this.combo=this.chain=0;return}
    if(ring||onLine) {
      this.combo++
      this.maxCombo=Math.max(this.maxCombo,this.combo)
    }
    this.stars++
    this.score+=this.multiplier*(onLine||ring?50:20)
    if(!this.turbo && ++this.chain===7){
      this.turbo=turboTime
      this.chain=0
      this.emit("turbo")
    }else if(!ring) this.emit("star")
  }
}
