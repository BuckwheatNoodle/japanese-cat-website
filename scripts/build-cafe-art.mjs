import { mkdir } from "node:fs/promises"
import sharp from "sharp"

const target = "public/cafe"
await mkdir(target, { recursive: true })
await sharp("art/cafe-family.png").resize(1216).webp({ quality: 87 }).toFile(target + "/family.webp")

const names = ["tora", "kiki", "fuwa", "games", "coloring", "fortune", "diary", "cafe", "coin"]
for (const [index, name] of names.entries()) {
  const left = [20, 420, 830][index % 3]
  const top = [30, 422, 820][Math.floor(index / 3)]
  await sharp("art/cafe-toys.png").extract({ left, top, width: 400, height: 400 })
    .resize(240).webp({ quality: 88 }).toFile(target + "/" + name + ".webp")
}

const games = ["rescue", "soda", "quiz", "breed", "memory", "simon"]
for (const [index, id] of games.entries()) {
  const left = (index % 3) * 512
  const top = Math.floor(index / 3) * 512
  await sharp("art/cafe-games.png").extract({ left, top, width: 512, height: 512 })
    .resize(400).webp({ quality: 88 }).toFile(target + "/game-" + id + ".webp")
}


// Six square illustrations in reading order. Trim the seams between prints.
for (let i = 0; i < 6; i++) {
  await sharp("art/postcards.png")
    .extract({ left: (i % 3) * 512 + 3, top: Math.floor(i / 3) * 512 + 3, width: 506, height: 506 })
    .webp({ quality: 91 }).toFile(target + "/trip-" + i + ".webp")
}

await sharp("art/sky-cover.png").resize(720).webp({quality: 88}).toFile(target + "/sky.webp")
const sky = sharp("art/sky-horizons.png")
const { width, height } = await sky.metadata()
for (let i = 0; i < 3; i++) {
  await sky.clone().extract({ left: 0, top: Math.round(i * height / 3) + 4, width, height: Math.floor(height / 3) - 8 })
    .webp({quality: 89}).toFile(target + "/sky-" + i + ".webp")
}

await sharp("art/sky-logo.png").resize({width:960,withoutEnlargement:true}).webp({quality:94}).toFile(target + "/sky-logo.webp")
