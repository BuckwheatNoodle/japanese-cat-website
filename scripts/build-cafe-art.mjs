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

// Cut the illustrated strips and normalize the transparent atlas to square cells.
const covers = sharp("art/quests.png")
const source = await covers.metadata()
for (const [i,id] of ["shop","survivor","guild"].entries()){
  const h=Math.floor(source.height/3)
  await covers.clone().extract({left:0,top:i*h+4,width:source.width,height:h-8})
    .webp({quality:91}).toFile(target+"/game-"+id+".webp")
}
const icons=sharp("art/quest-icons.png")
const meta=await icons.metadata()
const layers=[]
for(let n=0;n<36;n++){
  const col=n%6,row=Math.floor(n/6)
  const ys=[0,222,423,619,839,1049,1254]
  const xs=[
    [0,215,426,630,832,1049,1254],[0,212,415,623,838,1020,1254],
    [0,214,428,622,837,1032,1254],[0,209,426,629,825,1051,1254],
    [0,209,423,620,837,1041,1254],[0,210,425,612,822,1041,1254]
  ][row]
  const x=i=>Math.round(xs[i]*meta.width/1254), y=i=>Math.round(ys[i]*meta.height/1254)
  const icon=await icons.clone().extract({left:x(col)+2,top:y(row)+2,width:x(col+1)-x(col)-4,height:y(row+1)-y(row)-4})
    .resize(156,156,{fit:"contain",background:"#0000"}).png().toBuffer()
  layers.push({input:icon,left:160*col+2,top:160*row+2})
}
await sharp({create:{width:960,height:960,channels:4,background:"#0000"}})
  .composite(layers).webp({quality:92}).toFile(target+"/quest-icons.webp")

const fields=sharp("art/quest-fields.png")
const size=await fields.metadata()
for(const [i,id] of ["shop","guild"].entries()){
  const h=Math.floor(size.height/2)
  await fields.clone().extract({left:0,top:i*h+4,width:size.width,height:h-8})
    .webp({quality:91}).toFile(target+"/field-"+id+".webp")
}
await sharp("art/quest-moon.png").webp({quality:93}).toFile(target+"/field-survivor.webp")
