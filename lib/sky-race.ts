export const pilots = ["トラちゃん", "キキ", "フワ"]
export const skies = [
  { name: "にじの丘", speed: 13, length: 480, level: "やさしい", sky: "#a7e7ff", fog: "#fff8f1", road: ["#ffacc7", "#ffdf9b", "#89e3de"] },
  { name: "いちご夕焼け", speed: 16, length: 680, level: "ふつう", sky: "#ffcfb1", fog: "#ffdfcd", road: ["#ed93be", "#ffc27a", "#ff9f9c"] },
  { name: "星の海", speed: 19, length: 880, level: "むずかしい", sky: "#7b84ce", fog: "#a197e4", road: ["#aa92ff", "#80acea", "#58cdd8"] },
]
export type Action = "left" | "right" | "jump"
export type Effect = "jump" | "star" | "turbo" | "ouch" | "heal" | "finish" | "turn"
export type Item = { z: number; lane: number; kind: "star" | "cloud" | "heart" }
export const laneWidth = 2.55
export const raceKey = (course: number) => "sky-" + course
export const turboTime = 4

// Each phrase gives one readable safe route, with a gap before lane changes.
export function makeCourse(course: number) {
  const items: Item[] = []
  const patterns = [
    [0, 1, 0, -1, 0, 1, 1, 0, -1, -1, 0, 1],
    [0, -1, 0, 1, 0, 1, 0, -1, 0, -1, 0, 1, 0],
    [0, 1, 0, -1, 0, 1, 0, -1, -1, 0, 1, 0, -1, 0, 1],
  ][course]
  for (let start = 16, i = 0; start < skies[course].length - 21; i++, start += 20) {
    const lane = patterns[i % patterns.length]
    const hurdle = i > 2 && (i + 1) % (8 - course) === 0
    for (const offset of [0, 5, 10]) {
      if (hurdle && offset === 5) continue
      const heal = i > 0 && i % 6 === 0 && offset === 0
      items.push({ z: start + offset, lane, kind: heal ? "heart" : "star" })
    }
    if (!i) continue
    for (const other of [-1, 0, 1]) {
      if (hurdle || (other !== lane && (course === 2 || i % (3 - course) === 0 || other === patterns[(i - 1) % patterns.length]))) {
        items.push({ z: start + 5, lane: other, kind: "cloud" })
      }
    }
  }
  return items.sort((a,b) => a.z - b.z)
}

export class SkyRace {
  readonly track
  readonly items: Item[]
  next = 0
  lane = 0
  x = 0
  distance = 0
  time = 0
  lives = 3
  jump = 0
  velocity = 0
  shield = 0
  turbo = 0
  chain = 0
  stars = 0
  score = 0
  status: "ready" | "running" | "paused" | "won" | "lost" = "ready"

  constructor(readonly course: number, readonly emit: (effect: Effect) => void) {
    this.track = skies[course]
    this.items = makeCourse(course)
  }

  act(action: Action) {
    if (this.status !== "running") return
    if (action === "jump") {
      if (this.jump > 0 || this.velocity > 0) return
      this.velocity = 10.8
      this.emit("jump")
    } else {
      const next = this.lane + (action === "left" ? -1 : 1)
      if (Math.abs(next) <= 1) {
        this.lane = next
        this.emit("turn")
      }
    }
  }

  advance(dt: number) {
    // Bound physics steps independently of renderer refresh rate.
    while (dt > 0 && this.status === "running") {
      const step = Math.min(dt, 1 / 90)
      this.tick(step)
      dt -= step
    }
  }

  private tick(dt: number) {
    this.time += dt
    this.shield = Math.max(0, this.shield - dt)
    this.turbo = Math.max(0, this.turbo - dt)
    this.velocity -= 25 * dt
    this.jump = Math.max(0, this.jump + this.velocity * dt)
    if (!this.jump) this.velocity = 0
    const target = this.lane * laneWidth
    this.x += Math.sign(target - this.x) * Math.min(Math.abs(target - this.x), dt * 15)
    const speed = this.track.speed * (1 + .2 * this.distance / this.track.length)
    this.distance += dt * speed * (this.turbo ? 1.38 : 1)
    while (this.next < this.items.length && this.items[this.next].z <= this.distance) {
      const item = this.items[this.next++]
      const near = Math.abs(this.x - item.lane * laneWidth) < 1.12
      if (item.kind === "cloud") {
        if (!near || this.jump > .82 || this.shield) continue
        if (this.turbo) {
          this.score += 50
          this.emit("star")
        } else {
          this.chain = 0
          this.lives--
          this.shield = 1.65
          this.emit("ouch")
          if (!this.lives) { this.status = "lost"; return }
        }
      } else if (near || this.turbo) {
        if (item.kind === "heart") {
          this.lives = Math.min(3, this.lives + 1)
          this.score += 100
          this.emit("heal")
        } else {
          this.stars++
          this.score += this.turbo ? 100 : 50 + this.chain * 5
          if (!this.turbo && ++this.chain === 7) {
            this.chain = 0
            this.turbo = turboTime
            this.emit("turbo")
          } else this.emit("star")
        }
      } else if (item.kind === "star") this.chain = 0
    }
    if (this.distance >= this.track.length) {
      this.distance = this.track.length
      this.score += this.lives * 250
      this.status = "won"
      this.emit("finish")
    }
  }
}
