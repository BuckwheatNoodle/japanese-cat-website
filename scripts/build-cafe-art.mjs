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
