import { chromium } from "playwright"
import { mkdir } from "node:fs/promises"
const dir="docs/sky-review"
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({args:["--enable-unsafe-swiftshader"]})
try {
 for (const [key,width,height] of [["phone",390,844],["pc",1280,800],["small",320,690],["wide",844,390]]) {
   const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:key==="phone"?2:1,locale:"ja-JP",reducedMotion:key==="pc"||key==="phone"?"no-preference":"reduce"})
   p.setDefaultTimeout(30000)
   p.on("pageerror",e=>console.error(e.message.slice(0,180)))
   p.on("console",m=>{if(m.type()==="error")console.error(m.text().slice(0,220))})
   async function shot(id){
     await p.evaluate(()=>document.fonts.ready)
     await p.waitForTimeout(430)
     await p.screenshot({path:dir+"/"+key+"-"+id+".jpg",quality:95})
   }
   await p.goto("http://127.0.0.1:3030/")
   await p.getByTestId("home-content").waitFor()
   if(key==="phone"||key==="pc")await shot("home")
   await p.getByRole("button",{name:/にゃんこスカイダッシュ/}).click()
   const btn=name=>p.getByRole("button",{name,exact:true})
   await btn("スタート").waitFor()
   if(key==="small"||key==="pc")await btn("次のねこ").click()
   if(key==="small")await btn("次のねこ").click()
   if(key==="pc")await p.getByRole("button",{name:/星の海/}).click()
   if(key==="small")await p.getByRole("button",{name:/いちご夕焼け/}).click()
   await shot("select")
   if(key==="pc") {
     await p.mouse.move(620,241)
     await p.mouse.down()
     await p.mouse.move(697,241,{steps:5})
     await shot("rotate")
     await p.mouse.up()
   }
   await btn("スタート").click()
   await btn("ジャンプ").waitFor()
   await shot("play")
   if (key==="phone") {
     await btn("もう一度").waitFor({timeout:110000})
     await shot("result")
     await p.reload()
     await p.getByText(/ベスト [1-9]/).waitFor()
   }
   await p.close()
 }
}finally{await browser.close()}
