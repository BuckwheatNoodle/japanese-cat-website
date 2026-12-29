import type { Effect } from "@/lib/sky-race"

// Short, non-musical effects. One shared context, unlocked by a user gesture.
const sounds: Record<Effect,[number,number,number,OscillatorType]> = {
  turn: [260,510,.065,"sine"],
  dive: [740,124,.135,"triangle"],
  ring: [550,1850,.29,"sine"],
  perfect: [810,2620,.34,"sine"],
  jump: [340,1060,.22,"sine"],
  star: [1510,2060,.11,"sine"],
  heal: [640,1520,.29,"triangle"],
  turbo: [110,910,.42,"triangle"],
  ouch: [210,48,.26,"triangle"],
  finish: [440,1700,.47,"sine"],
}
export class SkyAudio {
  private context?: AudioContext
  gain = 0
  unlock() {
    if (!this.gain || !window.AudioContext) return
    try {
      this.context ??= new AudioContext()
      if (this.context.state === "suspended") void this.context.resume().catch(()=>{})
    } catch { /* Audio is optional on restricted devices. */ }
  }
  play(effect: Effect, combo=0) {
    const ctx = this.context
    if (!this.gain || !ctx || ctx.state !== "running") return
    const [from,to,duration,type] = sounds[effect]
    const source = ctx.createOscillator(), volume = ctx.createGain()
    const now = ctx.currentTime
    source.type = type
    const rise=effect==="star"?.76+Math.min(24,combo)*.016:1
    source.frequency.setValueAtTime(from*rise,now)
    source.frequency.exponentialRampToValueAtTime(to*rise,now+duration)
    volume.gain.setValueAtTime(0,now)
    volume.gain.linearRampToValueAtTime(.115*this.gain,now+.008)
    volume.gain.exponentialRampToValueAtTime(.0001,now+duration)
    source.connect(volume).connect(ctx.destination)
    source.start(now)
    source.stop(now+duration+.02)
  }
  dispose() {
    void this.context?.close().catch(()=>{})
    this.context = undefined
  }
}
