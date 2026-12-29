import { chromium } from "playwright"
import { mkdir } from "node:fs/promises"

const dir = "docs/cafe-review"
await mkdir(dir, { recursive: true })
const browser = await chromium.launch()
try {
  for (const [device, width, height] of [["phone",390,844], ["pc",1366,900], ["small",320,700]]) {
    const page = await browser.newPage({ viewport:{ width, height }, locale: "ja-JP", timezoneId: "Asia/Tokyo", reducedMotion: "reduce" })
    page.setDefaultTimeout(6500)
    page.on("pageerror", error => console.error("demo page error", error.message.slice(0, 200)))
    await page.route("**/*", route => new URL(route.request().url()).origin === "http://127.0.0.1:3030" ? route.continue() : route.abort())
    async function capture(name) {
      console.log("Checking", device, name)
      await page.evaluate(async () => {
        await Promise.race([document.fonts.ready, new Promise(resolve => setTimeout(resolve, 3000))])
        await Promise.race([new Promise(resolve => setTimeout(resolve, 3000)), Promise.all(Array.from(document.images).filter(el => el.getBoundingClientRect().top < innerHeight).map(el => el.decode().catch(() => {})))])
      })
      await page.waitForTimeout(250)
      await page.screenshot({path: dir + "/" + device + "-" + name + ".jpg", quality: 92, animations: "disabled"})
    }
    await page.goto("http://127.0.0.1:3030/")
    await page.getByTestId("home-content").waitFor()
    await capture("home")
    if (device !== "small") {
      await page.getByTestId("tab-games").click()
      await page.getByTestId("game-card").first().waitFor()
      await capture("games")
      await page.getByTestId("game-card").filter({hasText:"三匹のソーダ屋さん"}).click()
      await page.locator("#soda-title").waitFor()
      await page.locator("#soda-title").evaluate(el => el.closest("section").scrollIntoView())
      await capture("soda")
    }
    await page.goto("http://127.0.0.1:3030/?review=trip#trip")
    await page.getByRole("button", {name: /さくらの坂道で遊ぶ/}).waitFor()
    await page.evaluate(() => window.scrollTo(0,0))
    await capture("album")
    await page.getByRole("button", {name: /さくらの坂道で遊ぶ/}).click()
    const board = page.getByTestId("trip-board")
    await board.waitFor()
    await capture("puzzle")
    for (let i = 0; i < 8; i++) {
      await page.getByRole("button", {name: "ヒント"}).click({timeout:3000})
      const pair = board.locator('[data-hint="true"]')
      await pair.first().click({timeout:3000})
      await pair.last().click({timeout:3000})
    }
    await page.getByRole("button", {name:"絵はがきを保存"}).waitFor({timeout:3000})
    await capture("letter")
    await page.close()
  }
} finally {
  await browser.close()
}
