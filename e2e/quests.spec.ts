import { test,expect } from "@playwright/test"
import { createTactic, buy, battle, bag, roll, settle, nextShop, formation, card, bonds } from "../components/quests/rules"
import { restoreNight, costForFever, makeNight, stepNight, dash, upgrade, evolved } from "../components/quests/night"

const start={seed:548,mode:"daily" as const,hero:0}
test("連携は上下左右のみ。売り切れや所持金不足で二重購入しない",()=>{
  const r=createTactic(start,false)
  const before=bag(r).atk
  expect(buy(r,0,0)).toBe(false)
  expect(buy(r,0,3)).toBe(true)
  expect(bag(r).atk-before).toBe(17)
  expect(r.gold).toBe(9)
  expect(buy(r,0,3)).toBe(false)
  r.grid[4]=r.grid[3];r.grid[3]=null
  expect(bag(r).atk-before).toBe(3)
  r.gold=0
  r.locks[1]=true
  const held=r.stock[1]
  expect(roll(r)).toBe(true)
  expect(r.stock[1]).toBe(held)
  expect(roll(r)).toBe(false)
  expect(buy(r,1,6)).toBe(false)
})

test("同職3匹で進化、後列の弓と所属の効果",()=>{
  const r=createTactic(start,true)
  r.stock=[0,0,0,0]
  expect(buy(r,0,1)).toBe(true)
  expect(buy(r,1,1)).toBe(true)
  expect(r.grid[1]?.lv).toBe(2)
  const base=formation(r).us[1].attack
  r.grid[0]=r.grid[4];r.grid[4]=null
  expect(formation(r).us[0].attack).toBeLessThan(base)
  r.grid[3]=card(5)
  expect(bonds(r)).toEqual([1,2,0])
})
test("同じ種と選択は同じ店と戦闘を再現。無強化では突破不能",()=>{
  for(const guild of [true,false]){
    const r=createTactic(start,guild)
    expect(r).toEqual(createTactic(start,guild))
    const f=battle(r)
    expect(f).toEqual(battle(structuredClone(r)))
    let result
    for(let i=0;i<15;i++){
      const {won}=battle(r)
      result=settle(r,won)
      if(result)break
      nextShop(r,r.picks[0]??0)
    }
    expect(result?.won).toBe(false)
    expect(r.life).toBe(0)
  }
})
test("全12戦、4戦ごとのお宝と最終クリア",()=>{
  for(const guild of [true,false]){
    const r=createTactic(start,guild)
    r.grid=r.grid.map((_,i)=>({...card(guild?[0,7,4,1,3,11][i]:i%2?0:3),lv:3}))
    r.open.fill(true)
    for(let i=1;i<=12;i++){
      const f=battle(r)
      expect(f.won).toBe(true)
      const result=settle(r,f.won)
      if(i===12){expect(result?.won).toBe(true);break}
      expect(r.picks).toHaveLength(i%4===0?3:0)
      nextShop(r,r.picks[0]??0)
    }
    expect(r.charms).toHaveLength(2)
  }
})
test("ダッシュの連打防止、強化中の時間停止、進化、放置時の敗北",()=>{
  const n=makeNight(start)
  expect(dash(n,1,0)).toBe(true)
  expect(dash(n,1,0)).toBe(false)
  n.choices=[0,1,2]
  stepNight(n,.02,0,0,()=>{})
  expect(n.time).toBe(0)
  upgrade(n,0)
  n.choices=[5,6,7]
  upgrade(n,5)
  expect(evolved(n,0)).toBe(true)
  for(let i=0;i<4000&&!n.dead;i++){
    if(n.choices.length)upgrade(n,n.choices[0])
    stepNight(n,.02,0,0,()=>{})
  }
  expect(n.dead).toBe(true)
})
test("フィーバーで敵弾を消して宝石を回収。中断再開後も残り時間を維持",()=>{
  const n=makeNight(start)
  n.charge=costForFever(n)-1
  n.mobs[0].hp=0
  n.drops.push({x:10,y:0,value:1})
  n.shots.push({x:6,y:1,dx:-3,dy:0,hit:12,kind:-1,life:2})
  stepNight(n,.02,0,0,()=>{})
  expect(n.bursts).toBe(1)
  expect(n.shots.every(s=>s.kind>=0)).toBe(true)
  expect(n.drops[0].x).toBeLessThan(10)
  const copy=restoreNight(JSON.parse(JSON.stringify(n)))
  expect(copy.fever).toBe(n.fever)
  copy.choices=[1,2,3]
  stepNight(copy,.02,0,0,()=>{})
  expect(copy.fever).toBe(n.fever)
})
test("夜明けまで生き残り3体のボスを倒せる",()=>{
  const n=makeNight(start)
  for(let i=0;i<15000&&!n.dead&&!n.won;i++){
    const x=Math.cos(n.time*.94),y=Math.sin(n.time*.94)
    const blast=n.warnings.some(w=>w.t<.18&&Math.hypot(n.x-w.x,n.y-w.y)<2)
    if(blast||(!n.warnings.length&&n.mobs.some(m=>Math.hypot(m.x-n.x,m.y-n.y)<1.1)))dash(n,x,y)
    if(n.choices.length)upgrade(n,[1,6,5,0,2,7,11,9,10].find(id=>n.choices.includes(id))??n.choices[0])
    stepNight(n,1/50,x,y,()=>{})
  }
  expect(n.won).toBe(true)
  expect(n.boss).toBe(3)
  expect(n.kills).toBeGreaterThan(1000)
  expect(n.bursts).toBeGreaterThan(5)
})

test("賞金首は強化された一戦で、勝つと追加の宝を得る",()=>{
  const r=createTactic(start,false)
  settle(r,true)
  const hp=formation(r).them[0].max,atk=formation(r).them[0].attack
  nextShop(r,3)
  const enemy=formation(r).them[0]
  expect(enemy.max>hp||enemy.attack>atk).toBe(true)
  settle(r,true)
  expect(r.picks).toHaveLength(3)
  expect(r.risk).toBe(0)
})
test.use({launchOptions:{args:["--enable-unsafe-swiftshader"]}})
for(const [id,name] of [["shop","にゃんこ魔法雑貨店"],["guild","ねこねこ冒険団"]]){
  test(name+"を一覧から開始、購入・移動・中断再開と戦闘",async({page})=>{
    await page.goto("/#games")
    const button=(name:string)=>page.getByRole("button",{name,exact:true})
    await page.getByTestId("game-card").filter({hasText:name}).click()
    await expect(page).toHaveURL(new RegExp("#"+id+"$"))
    await button("日替わり").click()
    await button("冒険スタート").click()
    const first=page.locator("[data-slot]").nth(id==="guild"?1:6)
    const target=page.locator("[data-slot]").nth(id==="guild"?0:11)
    await page.getByRole("button",{name:/ [0-9]G$/}).first().click()
    await first.click()
    await expect(page.getByText("売り切れ").first()).toBeVisible()
    await first.dragTo(target)
    await expect(target).toHaveAttribute("aria-label",/Lv\.1/)
    await button("中断してタイトルへ").click()
    await page.reload()
    await page.getByRole("button",{name:/続きから/}).click()
    await expect(target).toHaveAttribute("aria-label",/Lv\.1/)
    await button("バトル開始").click()
    await button("結果へ").click()
    await page.getByRole("button",{name:/おこづかい/}).click()
    await expect(button("バトル開始")).toBeVisible()
    await button("中断してタイトルへ").click()
    await button("ゲーム一覧に戻る").click()
    await expect(page.getByTestId("game-card")).toHaveCount(12)
  })
}
test("夜ふかしの移動、ダッシュ、ポーズ、中断再開",async({page})=>{
  test.setTimeout(90000)
  const errors:string[]=[]
  page.on("pageerror",e=>errors.push(e.message))
  await page.goto("/#survivor")
  const button=(name:string)=>page.getByRole("button",{name,exact:true})
  await button("冒険スタート").click()
  await button("一時停止").waitFor()
  await page.keyboard.down("ArrowRight")
  await page.keyboard.press("Space")
  await expect(button("ダッシュ")).toHaveAttribute("data-ready","false")
  await page.keyboard.up("ArrowRight")
  await button("一時停止").click()
  const getRun=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("miyuki.quest.v1.survivor")!).run)
  const r=await getRun()
  expect(r.x).toBeGreaterThan(0)
  await page.reload()
  await page.getByRole("button",{name:/続きから/}).click()
  await expect(button("つづける")).toBeVisible()
  expect((await getRun()).x).toBe(r.x)
  await button("つづける").click()
  await page.keyboard.press("Escape")
  await expect(button("つづける")).toBeVisible()
  expect(errors).toEqual([])
})

test("ボス撃破で新しい装備を解放し、冒険を切り替えても残る",async({page})=>{
  const run=createTactic(start,false)
  run.stage=4
  run.grid[6]={...card(0),lv:3}
  run.grid[8]={...card(3),lv:3}
  run.grid[3]={...card(4),lv:3}
  // Seed the first document before the app reads its route. A reload must use the actual save.
  await page.addInitScript(data=>{
    if(sessionStorage.getItem("shop-seeded"))return
    localStorage.setItem("miyuki.quest.v1.shop",JSON.stringify(data))
    sessionStorage.setItem("shop-seeded","1")
  },{run,start,date:"2026-12-28"})
  await page.goto("/#shop")
  await page.getByRole("button",{name:/続きから/}).click()
  await page.getByRole("button",{name:"ボスに挑戦"}).click()
  await page.getByRole("button",{name:"結果へ"}).click()
  await expect(page.getByText("ボスを倒した！")).toBeVisible()
  await page.reload()
  await page.getByRole("button",{name:/星の店 星と虹の宝石/}).click()
  await page.getByRole("button",{name:"新しく始める",exact:true}).click()
  await page.getByRole("dialog").getByRole("button",{name:"新しく始める"}).click()
  await expect(page.locator("[data-slot='0']")).toHaveAttribute("aria-label",/流れ星/)
})
