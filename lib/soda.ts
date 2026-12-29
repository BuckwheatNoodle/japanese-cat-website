import type { CafeMenuCreation } from "@/lib/progression"

export type Recipe = Omit<CafeMenuCreation, "id" | "createdAt">
export const layers = ["base", "scoop", "topping", "garnish"] as const
export type Layer = typeof layers[number]

export const titles = { base: "ドリンク", scoop: "アイス", topping: "トッピング", garnish: "飾り" }
// Each ingredient has a name for the workbench and a clue for the later orders.
export const ingredients = {
  base: [
    ["soda", "ソーダ", "しゅわしゅわの緑色"],
    ["milk", "ミルク", "牧場から届く白い飲みもの"],
    ["berry", "ベリー", "甘酸っぱい赤い果実のジュース"],
  ],
  scoop: [
    ["vanilla", "バニラ", "カスタードみたいな淡い黄色"],
    ["strawberry", "いちご", "つぶつぶのあるピンク色"],
    ["mint", "ミント", "葉っぱの香りで口の中がすうっとするよ"],
  ],
  topping: [
    ["cherry", "さくらんぼ", "赤い実に細い枝が一本"],
    ["cookie", "猫クッキー", "サクサクの耳がふたつ"],
    ["star", "星シュガー", "夜空にきらめく五つのとんがり"],
  ],
  garnish: [
    ["ribbon", "リボン", "ちょうちょ結びにしてね"],
    ["paw", "肉球", "歩くと砂に残る、ぷにぷにのあと"],
    ["flower", "お花", "まんなかは黄色、まわりに花びらが五枚"],
  ],
} as const

export const houseRecipe: Recipe = { base: "soda", scoop: "vanilla", topping: "cherry", garnish: "paw" }

export function ingredient(recipe: Recipe, key: Layer) {
  return ingredients[key].find(([id]) => id === recipe[key])!
}

export function recipeName(recipe: Recipe) {
  return layers.map((key) => ingredient(recipe, key)[1]).join("・")
}

export function menuId(recipe: Recipe) {
  return "menu-" + layers.map((key) => recipe[key]).join("-")
}

export const staff = [
  { name: "トラちゃん", art: "/content/collections/cats/maron.webp", line: "お客さんのメモ、走って取ってきたよ！", thanks: "しっぽが勝手に踊っちゃう！" },
  { name: "キキ", art: "/content/collections/cats/kuro.webp", line: "ふふっ。なぞなぞが混ざってるよ。", thanks: "名探偵みたいだね。大正解！" },
  { name: "フワ", art: "/content/collections/cats/yuki.webp", line: "窓ぎわのお席、最後の一杯だよ。", thanks: "お客さん、にっこりしてたよ。" },
]

// A shift uses every ingredient exactly once. Replays rotate through new combinations.
export function ordersFor(date: string, replay: number): Recipe[] {
  const day = Math.floor(Date.parse(date + "T00:00:00Z") / 86400000) + 1000000
  const seed = day * 17 + replay * 29
  return staff.map((_, index) => {
    const pick = (column: number) => {
      const offset = Math.floor(seed / 3 ** column)
      const direction = Math.floor(seed / 3 ** (column + 4)) % 2 ? 1 : 2
      return (offset + index * direction) % 3
    }
    return {
      base: ingredients.base[pick(0)][0],
      scoop: ingredients.scoop[pick(1)][0],
      topping: ingredients.topping[pick(2)][0],
      garnish: ingredients.garnish[pick(3)][0],
    }
  })
}

export function orderClue(recipe: Recipe, key: Layer, round: number, hint: boolean) {
  const [, name, clue] = ingredient(recipe, key)
  return hint || layers.indexOf(key) >= round * 2 ? name : clue
}

export function mismatches(draft: Recipe, order: Recipe) {
  return layers.filter((key) => draft[key] !== order[key])
}

export function points(misses: number, hint: boolean) {
  return Math.max(1, 3 - misses - Number(hint))
}
