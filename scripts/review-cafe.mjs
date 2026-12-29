import { chromium } from "playwright"
import { mkdir } from "node:fs/promises"

const dir = "docs/cafe-review"
await mkdir(dir, { recursive: true })
const browser = await chromium.launch()
try {
  for (const [device, width, height] of [["phone",390,844], ["pc",1366,900], ["small",320,700]]) {
    const page = await browser.newPage({ viewport:{ width, height }, locale: "ja-JP", timezoneId: "Asia/Tokyo", reducedMotion: "reduce", serviceWorkers: "block" })
    await page.route("**/*", route => new URL(route.request().url()).origin === "http://127.0.0.1:3030" ? route.continue() : route.abort())
    async function capture(name) {
      await page.evaluate(async () => {
        await document.fonts.ready
        await Promise.all(Array.from(document.images).filter(el => el.getBoundingClientRect().top < innerHeight).map(el => el.decode().catch(() => {})))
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
      await page.locator("#soda-title").evaluate(el => el.scrollIntoView())
      await capture("soda")
    }
    await page.close()
  }
} finally {
  await browser.close()
}
