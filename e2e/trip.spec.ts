import { expect, test } from "@playwright/test"
import { createInitialAppState, reduceProgression } from "../lib/progression"
import { getCatGestures } from "../lib/cat-club-content"
import { deal, destination, postcards, tripId } from "../lib/postcards"

test("6枚の旅先を巡り、すべてのピースが動いて始まる", () => {
  const days = Array.from({ length: 6 }, (_, i) => tripId(destination("2026-06-0" + (i + 1))))
  expect(new Set(days).size).toBe(postcards.length)
  for (const side of [2, 3, 4] as const) {
    for (let attempt = 0; attempt < 12; attempt++) {
      const shuffled = deal(side)
      expect(shuffled.every((v, i) => v !== i)).toBe(true)
      expect(shuffled.sort((a, b) => a - b)).toEqual(Array.from({length: side * side}, (_, i) => i))
    }
  }
})

test("絵はがきごとに最高ピース数を記録し、猫クラブでは1種類と数える", () => {
  let state = createInitialAppState()
  const complete = (gameId: string, score: number) => {
    state = reduceProgression(state, {
      type: "game.completed", gameId, score, won: true, occurredAt: new Date().toISOString(),
      eventId: "trip-test-" + state.stats.gamesPlayed,
    })
  }
  const unlocked = () => getCatGestures(state).find((gesture) => gesture.id === "zoomies")?.unlocked
  for (const item of postcards) complete(tripId(item), 16)
  complete(tripId(postcards[0]), 4)
  expect(Object.values(state.stats.gameHighScores)).toEqual([16, 16, 16, 16, 16, 16])
  expect(unlocked()).toBe(false)
  complete("soda", 9)
  expect(unlocked()).toBe(true)
})

test("絵はがきを完成し、保存して手紙を読み返す", async ({ page }) => {
  await page.goto("/")
  await page.getByRole("button", {name: /旅する絵はがき/}).click()
  await expect(page).toHaveURL(/#trip$/)
  await expect(page.getByTestId("tab-games")).toHaveAttribute("aria-current", "page")
  await page.getByRole("button", {name: "4ピース", exact: true}).click()
  await page.getByRole("button", {name: /さくらの坂道で遊ぶ/}).click()
  const board = page.getByTestId("trip-board")
  await expect(board.getByRole("button")).toHaveCount(4)
  await page.getByRole("button", {name: "お手本"}).click()
  await expect(board.getByRole("button")).toHaveCount(0)
  await page.getByRole("button", {name: "絵に戻る"}).click()
  for (let i = 0; i < 3; i++) {
    await page.getByRole("button", {name: "ヒント"}).click()
    const pair = board.locator('[data-hint="true"]')
    await pair.last().click()
    await pair.first().click()
  }
  await expect(page.getByText("3手で完成！")).toBeVisible()
  const download = page.waitForEvent("download")
  await page.getByRole("button", {name: "絵はがきを保存"}).click()
  expect((await download).suggestedFilename()).toBe("miyuki-sakura.png")
  await page.reload()
  await expect(page.getByText("1 / 6 通")).toBeVisible()
  await page.getByRole("button", {name: /さくらの坂道の手紙を読む/}).click()
  await expect(page.getByText("かごの中に、花びらが一枚。")).toBeVisible()
  await page.getByTestId("game-back-button").click()
  await expect(page.getByTestId("game-card")).toHaveCount(12)
  await page.getByTestId("tab-home").click()
  await expect(page.getByRole("button", {name: /手紙 1 \/ 6/})).toBeVisible()
})

test("難易度とキーボード操作、小さい画面での表示", async ({ page }) => {
  await page.goto("/#games")
  await page.getByTestId("game-card").filter({hasText: "旅する絵はがき"}).click()
  await page.setViewportSize({width: 320, height: 700})
  await page.getByRole("button", {name: "16ピース", exact: true}).click()
  await page.getByRole("button", {name: /ほたるの合図で遊ぶ/}).click()
  const tiles = page.getByTestId("trip-board").getByRole("button")
  await expect(tiles).toHaveCount(16)
  await tiles.first().press("Enter")
  await expect(tiles.first()).toHaveAttribute("aria-pressed", "true")
  await tiles.nth(1).press("Space")
  await expect(page.getByText("1 手", {exact:true})).toBeVisible()
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})
