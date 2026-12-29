export type Postcard = {
  id: string
  art: number
  cat: "トラちゃん" | "キキ" | "フワ"
  title: string
  scene: string
  letter: [string, string, string]
}

export const postcards: Postcard[] = [
  {
    id: "sakura", art: 0, cat: "トラちゃん", title: "さくらの坂道",
    scene: "桜の川沿いを自転車で走るトラちゃん",
    letter: ["橋まで、さくらと競争したよ。", "ぼくの勝ち！ と思ったら、", "かごの中に、花びらが一枚。"],
  },
  {
    id: "sail", art: 1, cat: "フワ", title: "しましまの帆",
    scene: "赤い帆のヨットで灯台を目指すフワ",
    letter: ["海の上にも、道があったよ。", "お船のうしろに、白いあわ。", "ふりむくたびに、のびていくの。"],
  },
  {
    id: "firefly", art: 2, cat: "キキ", title: "ほたるの合図",
    scene: "あじさいの咲く池でホタルを見つめるキキ",
    letter: ["ほたるが、ちかっ。", "お返しに、ぼくもまばたき。", "池の中からも、ちかっ。"],
  },
  {
    id: "sun", art: 4, cat: "キキ", title: "ひまわりの海",
    scene: "ひまわりのかごから蝶を見上げる麦わら帽子のキキ",
    letter: ["ひまわりにかくれたのに、", "ちょうちょに見つかっちゃった。", "ぼくの目も、黄色いからかな。"],
  },
  {
    id: "maple", art: 5, cat: "トラちゃん", title: "もみじの汽車",
    scene: "赤いリュックを背負って汽車に乗るトラちゃんと紅葉",
    letter: ["きっぷは一枚しかないのに、", "もみじがひらり、ただ乗りだ。", "リュックに入れて、つれて帰るね。"],
  },
  {
    id: "snow", art: 3, cat: "フワ", title: "雪のともだち",
    scene: "雪の中で小さな雪ねこにマフラーを巻くフワ",
    letter: ["雪の子に、おそろいのマフラー。", "ぎゅっとしたら、とけちゃうから、", "かわりに、ひげをくっつけたよ。"],
  },
]

export function postcardArt(card: Postcard) {
  return "/cafe/trip-" + card.art + ".webp"
}

export function tripId(card: Postcard) {
  return "trip-" + card.id
}

// Advance once per local calendar day, independent of daylight saving time.
export function destination(date: string) {
  return postcards[Math.floor(Date.parse(date + "T00:00:00Z") / 86400000) % postcards.length]
}

export type Side = 2 | 3 | 4

// Sattolo's shuffle forms one cycle, so no piece starts solved.
export function deal(side: Side) {
  const pieces = Array.from({ length: side * side }, (_, i) => i)
  for (let i = pieces.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * i)
    ;[pieces[i], pieces[j]] = [pieces[j], pieces[i]]
  }
  return pieces
}
