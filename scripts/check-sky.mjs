import { chromium } from "playwright"
import { mkdir } from "node:fs/promises"
const dir="docs/sky-review"
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({args:["--enable-unsafe-swiftshader"]})
try {
 for (const [key,width,height] of [["phone",390,844],["pc",1280,800],["small",320,690],["wide",844,390]]) {
   const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:key==="phone"?1.5:1,locale:"ja-JP",reducedMotion:key==="pc"||key==="phone"?"no-preference":"reduce"})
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
   if(key!=="small") {
     await p.evaluate(()=>{
       let step=0
       const observer=new MutationObserver(()=>{
         const meter=document.querySelector('progress[aria-label="ゴールまでの進み具合"]')
         if (!meter || meter.value < [28,48,67,72][step]) return
         const code=["ArrowRight","ArrowLeft","ArrowRight","ArrowUp"][step++]
         window.dispatchEvent(new KeyboardEvent("keydown",{key:code,code}))
         if(step===4)observer.disconnect()
       })
       observer.observe(document.body,{attributes:true,attributeFilter:["value"],subtree:true})
     })
   }
   await btn(key==="small"?"エンドレス":"スタート").click()
   await btn("ジャンプ").waitFor()
   if(key==="small" || key==="wide")await shot("play")
   if (key!=="small") {
     const turbo=p.getByRole("progressbar",{name:"無敵の残り時間"})
     await turbo.waitFor({timeout:80000})
     await shot("boost")
     if(key!=="wide") {
       await p.getByRole("status").filter({hasText:/パーフェクト|リング！/}).first().waitFor({timeout:12000})
       await shot("ring")
     }
     await turbo.waitFor({state:"detached",timeout:80000})
     console.log(key,"boost on and off OK")
   }
   if (key==="phone") {
     await btn("もう一度").waitFor({timeout:155000})
     await shot("result")
     await p.reload()
     await p.getByText(/ベスト [1-9]/).waitFor()
   }
   await p.close()
 }
}finally{await browser.close()}
