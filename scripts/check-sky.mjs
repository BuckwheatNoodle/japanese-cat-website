import { chromium } from "playwright"
import { mkdir } from "node:fs/promises"
const dir="docs/sky-review"
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({args:["--enable-unsafe-swiftshader"]})
try {
 for (const [key,width,height] of [["phone",390,844],["small",320,690],["wide",844,390]]) {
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
   if(key==="small"){
     await btn("次のねこ").click()
     await btn("次のねこ").click()
     await p.getByRole("button",{name:/いちご夕焼け/}).click()
   }
   await p.evaluate(()=>{
     const frame=window.requestAnimationFrame.bind(window)
     // Hold each capture point without changing the game or its input timings.
     window.requestAnimationFrame=cb=>frame(function render(t){
       if(window.capture)frame(render)
       else cb(t)
     })
     let step=0
     const observer=new MutationObserver(()=>{
       const meter=document.querySelector('progress[aria-label="ゴールまでの進み具合"]')
       if(!meter || window.capture)return
       if(step<2 && meter.value>=[28,48][step]){
         const code=["ArrowRight","ArrowLeft"][step++]
         window.dispatchEvent(new KeyboardEvent("keydown",{key:code,code}))
       } else if(step===2 && meter.value>=56){
         window.capture="boost"
         step++
       } else if(step===3 && document.querySelector('[data-takeoff="true"]')){
         window.capture="cue"
         observer.disconnect()
       }
     })
     observer.observe(document.body,{attributes:true,attributeFilter:["value"],subtree:true})
   })
   await btn(key==="small"?"エンドレス":"スタート").click()
   await btn("ジャンプ").waitFor()
   if(key!=="phone") await shot("play")
   if(key!=="small"){
     for(const stage of ["boost","cue"]){
       await p.waitForFunction(s=>window.capture===s,stage,{polling:100,timeout:70000})
       await shot(stage)
       await p.evaluate(()=>window.capture=null)
     }
   }
   await p.close()
 }
}finally{await browser.close()}
