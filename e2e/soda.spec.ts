import { expect, test } from "@playwright/test"
import { layers, menuId, ordersFor, titles } from "../lib/soda"

test("毎日、三杯で全材料を使い、81回で全レシピを一巡する", () => {
  const first = new Set<string>()
  for (let replay = 0; replay < 81; replay++) {
    const orders = ordersFor("2026-09-05", replay)
    first.add(menuId(orders[0]))
    for (const key of layers) expect(new Set(orders.map((recipe) => recipe[key])).size).toBe(3)
  }
  expect(first.size).toBe(81)
})

test("トラちゃんをなでて、三杯作って、カフェに飾る", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("button", { name: /三匹のソーダ屋さん/ })).toBeInViewport({ ratio: 0.9 })
  await expect(page.getByRole("button", { name: /ゲームを選ぶ/ })).toBeInViewport({ ratio: 0.9 })
  await page.getByRole("button", { name: "トラちゃんをなでる" }).click()
  await expect(page.getByText("ごろごろ…", { exact: true })).toBeVisible()
  await page.getByRole("button", { name: /三匹のソーダ屋さん/ }).click()
  await expect(page).toHaveURL(/#soda$/)
  await expect(page.getByTestId("tab-games")).toHaveAttribute("aria-current", "page")
  const game = page.getByTestId("game-expanded")
  for (let round = 0; round < 3; round++) {
    if (round > 0) await game.getByRole("button", { name: /材料名を見る/ }).click()
    const memo = game.locator("dd")
    await expect(memo).toHaveCount(4)
    for (const [index, key] of layers.entries()) {
      const name = await memo.nth(index).innerText()
      const group = game.getByRole("group", { name: titles[key], exact: true })
      await group.getByRole("button", { name, exact: true }).click()
    }
    if (round === 0) {
      const base = game.getByRole("group", { name: titles.base })
      await base.locator('[aria-pressed="false"]').first().click()
      await game.getByRole("button", { name: /に渡す/ }).click()
      await expect(game.getByText(/ドリンクをもう一度/)).toBeVisible()
      await base.getByRole("button", { name: await memo.first().innerText() }).click()
    }
    await game.getByRole("button", { name: /に渡す/ }).click()
    if (round < 2) await game.getByRole("button", { name: "次の注文へ" }).click()
  }
  await expect(game.getByText(/ベスト 6 \/ 9/)).toBeVisible()
  await game.getByRole("button", { name: "カフェに飾る" }).click()
  await expect(game.getByRole("button", { name: "カフェに展示中" })).toBeDisabled()
  await game.getByRole("button", { name: "カフェ編集室へ" }).click()
  const lab = page.getByRole("region", { name: "猫カフェ・メニュー工房" })
  await expect(lab.getByRole("button", { name: "カフェに展示中" })).toBeVisible()
  await page.reload()
  await expect(lab.getByRole("button", { name: "カフェに展示中" })).toBeVisible()
  await lab.getByRole("group", { name: "アイス" }).locator('[aria-pressed="false"]').first().click()
  await lab.getByRole("button", { name: "カフェに飾る" }).click()
  await expect(lab.getByText("2作品", { exact: true })).toBeVisible()
  const collection = lab.getByRole("button", { name: /・/ })
  await expect(collection).toHaveCount(2)
  await collection.last().click()
  await lab.getByRole("button", { name: "カフェに飾る" }).click()
  await expect(lab.getByText("2作品", { exact: true })).toBeVisible()
  await page.getByTestId("tab-home").click()
  await expect(page.getByRole("button", { name: /ベスト ★ 6 \/ 9/ })).toBeVisible()
})

test("ゲーム一覧とソーダ屋さんを行き来できる", async ({ page }) => {
  await page.goto("/#games")
  await page.getByTestId("game-card").filter({ hasText: "三匹のソーダ屋さん" }).click()
  await expect(page.getByRole("heading", { name: "三匹のソーダ屋さん" })).toBeVisible()
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.getByTestId("game-back-button").click()
  await expect(page.getByTestId("game-card")).toHaveCount(12)
})
