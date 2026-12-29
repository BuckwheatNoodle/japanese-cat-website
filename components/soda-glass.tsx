import { useId } from "react"
import { recipeName, type Recipe } from "@/lib/soda"

const liquids = { soda: ["#adf59c", "#159869"], berry: ["#ffadc0", "#db3561"], milk: ["#fffef3", "#f3ca84"] }
const scoops = { vanilla: ["#fffde1", "#f5bc65"], strawberry: ["#ffe3df", "#f77a8e"], mint: ["#e1fff3", "#56c9ac"] }

function Topping({ kind }: { kind: Recipe["topping"] }) {
  if (kind === "star") return (
    <path fill="#ffda4f" d="M76 9 84 24 101 27 89 39 91 56 76 48 60 56 63 39 51 27 68 24Z" />
  )
  if (kind === "cookie") return (
    <g transform="rotate(-12 77 34)" fill="#eca45c">
      <path d="M55 34 54 14Q55 8 68 22Q77 19 85 22Q101 8 101 16L99 35Q103 54 77 55Q51 54 55 34Z" />
      <path d="M64 36v3m25-3v3m-17 3q3 4 5 0q3 4 5 0" fill="none" />
    </g>
  )
  return (
    <g>
      <path d="M76 39Q75 13 54 8" fill="none" stroke="#608045" strokeWidth="4" />
      <circle cx="75" cy="40" r="16" fill="#eb4137" />
      <path d="M64 38q1-6 7-6" fill="none" stroke="#fff6d9" strokeWidth="5" />
    </g>
  )
}

function Garnish({ kind }: { kind: Recipe["garnish"] }) {
  if (kind === "ribbon") return (
    <g fill="#ff8278">
      <path d="M99 138 87 163 82 154 73 156 89 133M101 138 113 163 118 154 127 156 111 133" />
      <path d="M100 134Q69 104 71 135T100 134Q131 104 129 135T100 134Z" />
      <rect x="92" y="126" width="16" height="16" rx="6" fill="#ffb2a1" />
    </g>
  )
  if (kind === "flower") return (
    <g fill="#fff9e3">
      {[0, 72, 144, 216, 288].map((angle) => <ellipse key={angle} transform={"rotate(" + angle + " 100 137)"} cx="100" cy="120" rx="10" ry="14" />)}
      <circle cx="100" cy="137" r="11" fill="#ffcd46" />
    </g>
  )
  return (
    <g fill="#fca095">
      <path d="M79 146Q80 139 92 132Q100 126 108 132Q125 145 119 152Q115 158 104 154Q100 152 96 154Q76 161 79 146Z" />
      {[[76,131],[90,118],[110,118],[124,131]].map(([x,y]) => <ellipse key={x} cx={x} cy={y} rx="6" ry="8" />)}
    </g>
  )
}

export function SodaGlass({ recipe, width = 160 }: { recipe: Recipe; width?: number }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "")
  const drink = liquids[recipe.base]
  const ice = scoops[recipe.scoop]
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240" width={width} height={width * 1.2}
      role="img" aria-label={recipeName(recipe)} fill="none" stroke="#78462d" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <linearGradient id={id + "drink"} x2="0%" y2="100%">
          <stop stopColor={drink[0]} /><stop offset="1" stopColor={drink[1]} />
        </linearGradient>
        <radialGradient id={id + "ice"} cx="35%" cy="25%" r="78%">
          <stop stopColor={ice[0]} /><stop offset="1" stopColor={ice[1]} />
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="220" rx="80" ry="13" fill="#99562e" opacity=".15" stroke="none" />
      <ellipse cx="100" cy="216" rx="46" ry="10" fill="#cce8d7" />
      <path d="M37 82C47 124 16 172 79 195Q93 199 87 209L74 215Q100 222 126 215L113 209Q107 199 121 195C184 172 153 124 163 82Z" fill="#e3fffa" />
      <ellipse cx="100" cy="82" rx="63" ry="12" fill="#fff7dc" />
      <path d="M45 91C54 123 26 188 100 191C174 188 146 123 155 91Q100 106 45 91Z" fill={"url(#" + id + "drink)"} stroke="none" />
      <path d="M120 105 160 14" strokeWidth="15" />
      <path d="M120 105 160 14" stroke="#fff" strokeWidth="10" />
      <path d="M120 105 160 14" stroke="#f16558" strokeDasharray="9 8" strokeWidth="10" strokeLinecap="butt" />
      <path d="M51 82C51 12 145 13 148 81Q154 97 132 95Q113 106 100 98Q81 105 69 96Q43 98 51 82Z" fill={"url(#" + id + "ice)"} />
      <path d="M94 47Q107 42 119 54" stroke="white" opacity=".85" strokeWidth="8" />
      <path d="M72 71l4-2m27 9 4 1m17-14 3 3m-39-8 2 2m-28 19 4 2m68 2 3-3" stroke={recipe.scoop === "strawberry" ? "#d54660" : "#8d5e38"} opacity=".56" />
      <Topping kind={recipe.topping} />
      <path d="M38 83Q100 109 162 83M53 109Q48 152 62 160" stroke="white" strokeWidth="6" opacity=".83" />
      <g className="cafe-fizz" stroke="#fff" strokeWidth="2" opacity=".85">
        {[[65,115,5],[140,114,4],[131,164,6],[89,176,4],[67,141,3],[142,145,3],[111,167,2],[72,163,2]].map(([x,y,r]) => <circle key={x} cx={x} cy={y} r={r} />)}
      </g>
      <circle cx="100" cy="135" r="33" fill="#fff9e6" stroke="#fff" strokeWidth="4" opacity=".8" />
      <Garnish kind={recipe.garnish} />
    </svg>
  )
}
