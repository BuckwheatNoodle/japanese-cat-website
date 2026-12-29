import { chromium,expect } from "@playwright/test"
import {mkdir} from "node:fs/promises"
const dir="docs/quests-review"
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({args:["--enable-unsafe-swiftshader"]})
let errors=[]
try{
for(const [device,width,height] of [["mobile",390,844],["pc",1280,800],["mini",320,690],["wide",844,390]]){
for(const game of ["shop","guild","survivor"]){
 if(device==="wide"&&game!=="survivor")continue
 if(device==="mini"&&game==="survivor")continue
 const p=await browser.newPage({viewport:{width,height},locale:"ja-JP",reducedMotion:device==="pc"?"reduce":"no-preference"})
 p.setDefaultTimeout(25000)
 p.on("pageerror",e=>{errors.push(e.message.slice(0,230))})
 p.on("console",m=>{if(m.type()==="error")errors.push(m.text().slice(0,300))})
 const btn=name=>p.getByRole("button",{name,exact:true})
 async function shot(name){
   await p.waitForTimeout(280)
   await p.screenshot({path:dir+"/"+device+"-"+game+"-"+name+".jpg",quality:92})
 }
 try{
   await p.goto("http://127.0.0.1:3030/#"+game)
   await btn("冒険スタート").waitFor()
   await p.evaluate(()=>document.fonts.ready)
   if(device!=="wide")await shot("title")
   await btn("冒険スタート").click()
   if(game!=="survivor"){
     await btn("バトル開始").waitFor()
     await shot("plan")
     await p.getByRole("button",{name:/ [0-9]G$/}).first().click()
     await p.locator('[data-slot="'+(game==="guild"?1:6)+'"]').click()
     await btn("バトル開始").click()
     await btn("結果へ").waitFor()
     if(device!=="mini")await shot("battle")
     await btn("結果へ").click()
     if(device==="mobile"){
       await shot("loot")
       // A fresh local fixture for the full board, final encounter and results views.
       await p.evaluate(g=>{
         const key="miyuki.quest.v1."+g
         const data=JSON.parse(localStorage.getItem(key))
         Object.assign(data.run,{phase:"prepare",stage:12,gold:25,streak:11,seen:Array.from({length:g==="guild"?12:15},(_,i)=>i),score:9600,risk:0,offer:0,
           charms:[0,1,2,3,4,6,7],open:data.run.open.map(()=>true),
           grid:data.run.grid.map((_,i)=>({id:g==="guild"?[0,7,4,1,3,11][i]:i%15,lv:g==="guild"?3:i%3===0?3:2,copies:1}))})
         localStorage.setItem(key,JSON.stringify(data))
       },game)
       await p.reload()
       await p.getByRole("button",{name:/続きから/}).click()
       await btn("ボスに挑戦").waitFor()
       await shot("full")
       await btn("ボスに挑戦").click()
       await btn("結果へ").waitFor()
       await shot("boss")
       await btn("結果へ").click()
       await shot("end")
       if(await btn("タイトルへ").count()){
         await btn("タイトルへ").click()
         await shot("bonus")
       }
     }
   }else{
     await btn("一時停止").waitFor()
     await p.waitForTimeout(device==="mobile"?510:840)
     await shot("plaza")
     await btn("一時停止").click()
     await btn("つづける").waitFor()
     if(device==="mobile"){
       await btn("つづける").click()
       await p.getByRole("heading",{name:/レベルアップ/}).waitFor({timeout:70000})
       await shot("upgrade")
       await p.getByRole("dialog").getByRole("button").first().click()
       await p.getByRole("dialog").waitFor({state:"hidden"})
       await shot("wave")
     }
   }
   console.log(device,game,"OK")
 }catch(e){console.error(e.message.slice(0,470));errors.push(device+game);await shot("problem")}
 await p.close()
}
}
}finally{await browser.close()}
if(errors.length)throw new Error(JSON.stringify(errors.slice(0,6)))
