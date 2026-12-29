import { chromium,expect } from "@playwright/test"
import {mkdir} from "node:fs/promises"
const dir="docs/moon-review"
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({args:["--enable-unsafe-swiftshader"]})
const errors=[]
try{
for(const [device,width,height] of [["mobile",390,844],["mini",320,690],["wide",844,390],["pc",1280,800]]){
 const p=await browser.newPage({viewport:{width,height},locale:"ja-JP",hasTouch:device!=="pc",isMobile:device!=="pc",reducedMotion:device==="mini"?"reduce":"no-preference"})
 p.setDefaultTimeout(20000)
 p.on("pageerror",e=>errors.push(e.message.slice(0,230)))
 p.on("console",m=>{if(m.type()==="error")errors.push(m.text().slice(0,240))})
 const btn=name=>p.getByRole("button",{name,exact:true})
 const key="miyuki.quest.v1.survivor"
 async function shot(name){
   await p.waitForTimeout(340)
   await p.screenshot({path:dir+"/"+device+"-"+name+".jpg",quality:93})
 }
 try{
   await p.goto("http://127.0.0.1:3030/#survivor")
   await btn("冒険スタート").waitFor()
   await p.evaluate(()=>document.fonts.ready)
   if(device!=="wide")await shot("title")
   await btn("冒険スタート").click()
   await btn("一時停止").waitFor()
   await p.waitForTimeout(550)
   await shot("start")
   await btn("一時停止").click()
   await btn("つづける").waitFor()
   const fixture=await p.evaluate(key=>JSON.parse(localStorage.getItem(key)),key)
   const set=async(fields)=>{
     await btn("中断してタイトルへ").click()
     await btn("新しく始める").waitFor()
     await p.evaluate(({key,data,fields})=>{
       Object.assign(data.run,fields)
       localStorage.setItem(key,JSON.stringify(data))
     },{key,data:fixture,fields})
     await p.reload()
     await p.getByRole("button",{name:/続きから/}).click()
     await p.getByRole("dialog").waitFor()
   }
   const common={time:116.3,wave:11,boss:1,alarm:116.88,hp:62,lv:17,kills:1130,score:42000,skills:[3,2,2,2,1,0,1,1,0,0,1,0],charge:46,bursts:8,xp:16}
   await set({...common,choices:[5,2,8]})
   await p.getByRole("heading",{name:"レベルアップ！"}).waitFor()
   await shot("upgrade")
   await p.getByRole("button",{name:/流星群/}).click()
   await btn("一時停止").click()
   await shot("pause")
   await expect(btn("つづける")).toBeInViewport({ratio:.98})
   const more=Array.from({length:42},(_,i)=>({...fixture.run.mobs[i%fixture.run.mobs.length],uid:100+i,id:i%4,x:Math.cos(i*.63)*(3+i*.13),y:Math.sin(i*.63)*(3+i*.13),hp:180,max:180}))
   await set({...common,serial:200,mobs:more,fever:3.22,charge:0,alarm:116.34,clocks:Array(12).fill(.68)})
   await btn("つづける").click()
   await p.locator("[data-fever=true]").waitFor()
   await shot("fever")
   await expect(p.locator("body")).toBeVisible()
   console.log(device,"review OK")
 }catch(e){console.error(e.message.slice(0,460));errors.push(device);await shot("problem")}
 await p.close()
}
}finally{await browser.close()}
if(errors.length)throw new Error(JSON.stringify(errors.slice(0,6)))