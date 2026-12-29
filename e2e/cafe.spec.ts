import { expect, test } from "@playwright/test"

test("三匹のあいさつと音量設定", async ({ page }) => {
  await page.goto("/")
  const sounds = page.locator(".site-frame > audio").first()
  await page.getByRole("button", { name: "キキをなでる" }).click()
  await expect(page.getByText("にゃっ。見つかった！")).toBeVisible()
  await expect(sounds).toHaveAttribute("src", /cat-meow\.mp3/)
  await expect.poll(() => sounds.evaluate((node: HTMLAudioElement) => node.currentTime)).toBeGreaterThan(0)
  await page.getByRole("button", { name: "すべての音を消す" }).click()
  await page.getByRole("button", { name: "フワをなでる" }).click()
  await expect(sounds).toHaveAttribute("src", /cat-meow\.mp3/)
  await expect(sounds).toHaveJSProperty("paused", true)
  await page.getByRole("button", { name: "トラちゃんをなでる" }).click()
  await expect(page.getByText("三匹ともごきげん！", { exact: false })).toBeVisible()
  await page.getByRole("button", { name: "音をオンにする" }).click()
  await page.getByRole("button", { name: /三匹のソーダ屋さん/ }).click()
  await expect(sounds).toHaveAttribute("src", /cafe-fizz\.wav/)
  await expect.poll(() => sounds.evaluate((node: HTMLAudioElement) => node.currentTime)).toBeGreaterThan(0)
  await page.getByTestId("tab-home").click()
  await expect(page.getByText(/三匹ともごきげん！/)).toBeVisible()
})

test("画面幅を変えても表紙とアイコンが収まる", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/")
  const home = page.getByTestId("home-content")
  await expect(home).toBeVisible()
  await expect.poll(() => page.evaluate(async () => {
    const rounded = await document.fonts.load('800 32px "Cafe Rounded"', '美雪')
    return rounded.length
  })).toBeGreaterThan(0)
  for (const width of [320, 390, 540, 768, 780, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    const layout = await home.evaluate((el) => {
      const all = Array.from(el.querySelectorAll("button, strong, h2, img"))
      const props = (item: Element) => {
        const {x,y,width,height} = item.getBoundingClientRect()
        return [x,y,width,height].map(Math.round)
      }
      const visible = all.filter((node) => node.clientWidth > 1 && props(node)[1] < 900)
      return {
        width: document.documentElement.scrollWidth,
        boxes: visible.map(props),
        clipped: visible.filter((node) => node.scrollWidth > node.clientWidth + 3 && getComputedStyle(node).overflow !== "visible").map(props)
      }
    })
    expect(layout.boxes.length).toBeGreaterThan(10)
    expect(layout.width).toBe(width)
    expect(layout.clipped).toHaveLength(0)
  }
})

test("ゲームの看板イラストが読み込める", async ({ page }) => {
  await page.goto("/#games")
  const covers = page.getByTestId("game-card").locator("img")
  await expect(covers).toHaveCount(12)
  for (const cover of await covers.all()) {
    await cover.scrollIntoViewIfNeeded()
    await expect.poll(() => cover.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
  }
})

test("なでた時の演出と動きを減らす設定", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.goto("/")
  const cat = page.getByRole("button", { name: "トラちゃんをなでる" })
  await cat.click()
  await expect.poll(() => cat.evaluate(el => el.getAnimations({ subtree: true }).some(anim =>
    Number(anim.effect?.getComputedTiming().duration) > 100))).toBe(true)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await cat.click()
  await expect(page.getByText("そこ、そこ！")).toBeVisible()
  await expect.poll(() => cat.evaluate(el => el.getAnimations({ subtree: true }).every(anim =>
    Number(anim.effect?.getComputedTiming().duration) < 1))).toBe(true)
})
