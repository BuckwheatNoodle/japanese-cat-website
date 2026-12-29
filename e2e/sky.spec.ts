import { test, expect } from "@playwright/test"
import { SkyRace, skies, turboTime, type Effect } from "../lib/sky-race"

test("全コースで星の道とジャンプでゴールできる", () => {
  for (const [i,sky] of skies.entries()) {
    const cues: Effect[] = []
    const game = new SkyRace(i, cue => cues.push(cue))
    game.status = "running"
    for(let frame=0;frame<4500 && game.status==="running";frame++){
      const next = game.items.slice(game.next).find(item=>item.kind!=="cloud")
      if (next && next.lane!==game.lane && next.z-game.distance<9) game.act(next.lane<game.lane?"left":"right")
      if (game.items.slice(game.next,game.next+5).some(o=>o.kind==="cloud" && o.lane===game.lane && o.z-game.distance<sky.speed*.44)) game.act("jump")
      game.advance(1/60)
    }
    expect(game.status).toBe("won")
    expect(game.distance).toBe(sky.length)
    expect(cues).toContain("turbo")
    expect(cues).toContain("heal")
    expect(cues.filter(t=>t==="finish")).toHaveLength(1)
  }
})

test("コースの端・二段ジャンプ・ポーズとゲームオーバー", () => {
  const r = new SkyRace(2,()=>{})
  r.status = "running"
  r.act("left")
  r.act("left")
  expect(r.lane).toBe(-1)
  r.act("jump")
  r.advance(.4)
  const speed = r.velocity
  r.act("jump")
  expect(r.velocity).toBe(speed)
  r.status = "paused"
  const before = r.distance
  r.advance(9)
  expect(r.distance).toBe(before)
  r.status = "running"
  r.advance(55)
  expect(r.status).toBe("lost")
  expect(r.lives).toBe(0)
})

test("星7個で無敵になり、一時停止を除く4秒後に解除される", () => {
  const cues:Effect[]=[]
  const game=new SkyRace(0,cue=>cues.push(cue))
  game.status="running"
  while(game.distance<28 && game.status==="running") game.advance(1/60)
  game.act("right")
  while(game.distance<48 && game.status==="running") game.advance(1/60)
  expect(game.chain).toBe(6)
  expect(game.turbo).toBe(0)
  game.act("left")
  while(game.distance<56 && game.status==="running") game.advance(1/60)
  expect(game.turbo).toBeGreaterThan(turboTime-.02)
  const left=game.turbo
  game.status="paused"
  game.advance(5)
  expect(game.turbo).toBe(left)
  game.status="running"
  game.advance(turboTime-.04)
  expect(game.turbo).toBeGreaterThan(0)
  expect(game.lives).toBe(3)
  expect(cues.filter(c=>c==="turbo")).toHaveLength(1)
  game.advance(.05)
  expect(game.turbo).toBe(0)
})

test("急降下と着地直前の先行入力、連続の左右移動",()=>{
  const r=new SkyRace(0,()=>{})
  r.status="running"
  r.act("left")
  r.advance(.06)
  expect(r.x).toBeLessThan(-1.5)
  r.act("right")
  r.act("right")
  r.advance(.19)
  expect(r.x).toBe(2.55)
  r.act("jump")
  r.advance(.18)
  r.act("dive")
  r.advance(.07)
  expect(r.jump).toBeGreaterThan(0)
  r.act("jump")
  r.advance(.11)
  expect(r.velocity).toBeGreaterThan(0)
})

// Follow the telegraphed line, jumping for selected gates at the apex.
// A cloud on another branch is not a cue to jump.
function follow(game:SkyRace, high:boolean, dt:number){
  const items=game.items.slice(game.next,game.next+8)
  const route=items.filter(o=>o.kind!=="cloud" && (high || o.kind!=="ring" || !items.some(s=>s.z===o.z && s.kind==="star")))
  const goal=route[0]
  if(goal && goal.z-game.distance<game.speed*.27 && goal.lane!==game.lane) game.act(goal.lane<game.lane?"left":"right")
  if(route.some(o=>o.kind==="ring" && o.z-game.distance<game.speed*.375))game.act("jump")
  game.advance(dt)
}

test("金の輪を狙えば星の道だけを走るより高得点になる",()=>{
  for(let course=0;course<3;course++){
    const run=(high:boolean)=>{
      const game=new SkyRace(course,()=>{})
      game.status="running"
      for(let i=0;i<2400 && game.status==="running";i++)follow(game,high,1/30)
      expect(game.status).toBe("won")
      expect(game.lives).toBe(3)
      return game
    }
    const safe=run(false), high=run(true)
    expect(high.score).toBeGreaterThan(safe.score)
    expect(high.perfects).toBe(high.items.filter(o=>o.kind==="ring").length)
    expect(high.multiplier).toBe(4)
  }
})

test("エンドレスは道が変化し、走り続けても古い区間を保持しない",()=>{
  const r=new SkyRace(0,()=>{},true,1234)
  expect(r.items).not.toEqual(new SkyRace(0,()=>{},true,8888).items)
  r.status="running"
  let peak=0
  for(let i=0;i<9000;i++){
    follow(r,true,1/30)
    peak=Math.max(peak,r.items.length)
  }
  expect(r.distance).toBeGreaterThan(6000)
  expect(r.status).toBe("running")
  expect(peak).toBeLessThan(190)
  expect(r.items[r.next].z).toBeGreaterThan(r.distance)
})

test("序盤に無敵になっても同じレーンに居続けると完走できない",()=>{
  for(let course=0;course<3;course++) for(const lane of [-1,0,1]){
    const r=new SkyRace(course,()=>{})
    r.status="running"
    for(let i=0;i<400 && r.distance<67;i++)follow(r,false,1/30)
    expect(r.turbo).toBeGreaterThan(0)
    if(lane!==0) r.act(lane<0?"left":"right")
    r.advance(60)
    expect(r.status).toBe("lost")
  }
})

test.use({launchOptions:{args:["--enable-unsafe-swiftshader"]}})
test("空のコースで相棒選び・移動・一時停止・復帰・一覧", async ({page})=>{
  test.setTimeout(90000)
  await page.emulateMedia({ reducedMotion:"reduce" })
  const errors:string[]=[]
  page.on("pageerror", error=>errors.push(error.message))
  page.on("console", message=>{
    if (message.type()==="error" && /WebGL|THREE|shader/i.test(message.text())) errors.push(message.text())
  })
  await page.goto("/")
  const button=(name:string)=>page.getByRole("button",{name,exact:true})
  await page.getByRole("button",{name:/にゃんこスカイダッシュ/}).click()
  await expect(page).toHaveURL(/#sky$/)
  await expect(page.getByRole("heading",{name:"にゃんこスカイダッシュ"})).toBeVisible()
  await expect.poll(()=>page.locator('[data-testid="sky-game"] h1 img').evaluate(img=>(img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  await button("次のねこ").click()
  await expect(page.getByText("キキ",{exact:true})).toBeVisible()
  await page.getByRole("button",{name:/いちご夕焼け/}).click()
  await button("スタート").click()
  const game=page.getByTestId("sky-game")
  const canvas=game.locator("canvas")
  const rect=await canvas.boundingBox()
  const x=rect!.width/2,y=rect!.height/2
  await page.mouse.move(x,y)
  await page.mouse.down()
  await page.mouse.move(x-28,y)
  await expect(game).toHaveAttribute("data-lane","-1")
  await page.mouse.move(x+12,y)
  await expect(game).toHaveAttribute("data-lane","0")
  await page.mouse.up()
  await button("右へ").click()
  await expect(game).toHaveAttribute("data-lane","1")
  await page.keyboard.press("ArrowLeft")
  await expect(game).toHaveAttribute("data-lane","0")
  await button("ジャンプ").click()
  await button("一時停止").click()
  await expect(game).toHaveAttribute("data-phase","paused")
  await button("つづける").click()
  await page.keyboard.press("Escape")
  await button("コースを選ぶ").click()
  await button("ゲーム一覧に戻る").click()
  await expect(page.getByTestId("game-card")).toHaveCount(12)
  expect(errors).toEqual([])
})
