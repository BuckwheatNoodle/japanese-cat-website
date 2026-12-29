"use client"

import { useState } from "react"
import { Check, ChefHat, Sparkles } from "lucide-react"
import { useProgression } from "@/components/progression-provider"
import { createEventId } from "@/lib/progression"
import { houseRecipe, ingredients, layers, menuId, recipeName, titles, type Recipe } from "@/lib/soda"
import { SodaGlass } from "./soda-glass"
import styles from "./experience.module.css"
import css from "./soda.module.css"

export function IngredientPicker({ recipe, onChange }: { recipe: Recipe; onChange: (recipe: Recipe) => void }) {
  return (
    <div className={css.picker}>
      {layers.map((key) => (
        <fieldset key={key}>
          <legend>{titles[key]}</legend>
          <div>
            {ingredients[key].map(([id, name]) => (
              <button key={id} type="button" data-cue="fizz" aria-pressed={recipe[key] === id} onClick={() => onChange({ ...recipe, [key]: id })}>
                {recipe[key] === id && <Check size={14} aria-hidden="true" />}
                {name}
              </button>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  )
}

export function FeatureDrink({ recipe }: { recipe: Recipe }) {
  const { state, recordEvent } = useProgression()
  const [failed, setFailed] = useState(false)
  const id = menuId(recipe)
  const active = state.room.featuredMenuId === id

  function save() {
    setFailed(!recordEvent({
      type: "room.menuSaved", eventId: createEventId("cafe-menu"), occurredAt: new Date().toISOString(),
      menu: { id, base: recipe.base, scoop: recipe.scoop, topping: recipe.topping, garnish: recipe.garnish },
    }))
  }

  return (
    <>
      <button type="button" data-cue="tap" className={styles.menuSaveButton} onClick={save} disabled={active}>
        {active ? <><Check aria-hidden="true" />カフェに展示中</> : <><Sparkles aria-hidden="true" />カフェに飾る</>}
      </button>
      {failed && !active && <p role="alert">保存できませんでした。設定で記録の状態を確認してね。</p>}
    </>
  )
}

export function CafeMenuMaker() {
  const { state } = useProgression()
  const { menuCreations, featuredMenuId } = state.room
  const [draft, setDraft] = useState<Recipe>(() => menuCreations.find((item) => item.id === featuredMenuId) ?? houseRecipe)

  return (
    <section className={styles.menuMaker} aria-labelledby="menu-maker-title">
      <div className={styles.sectionHeading}>
        <div><p className={styles.kicker}><ChefHat /> CAFE MENU LAB</p><h3 id="menu-maker-title">猫カフェ・メニュー工房</h3></div>
        <small>{menuCreations.length}作品</small>
      </div>
      <div className={styles.menuMakerLayout}>
        <div className={styles.menuPreview}>
          <SodaGlass recipe={draft} />
          <strong>{recipeName(draft)}</strong>
          <p>三匹の審査員へ出す、今日のおすすめです。</p>
        </div>
        <div className={styles.menuOptions}>
          <IngredientPicker recipe={draft} onChange={setDraft} />
          <FeatureDrink key={menuId(draft)} recipe={draft} />
        </div>
      </div>
      {menuCreations.length > 0 && (
        <div className={css.gallery}>
          <h4>これまでのメニュー</h4>
          <p>最近の24作品から選んで、また作れるよ。</p>
          <div>
            {[...menuCreations].reverse().map((item) => (
              <button type="button" key={item.id} data-cue="tap" aria-pressed={menuId(draft) === item.id}
                aria-label={recipeName(item) + (item.id === featuredMenuId ? " 展示中" : "")} onClick={() => setDraft(item)}>
                <SodaGlass recipe={item} width={68} />
                {item.id === featuredMenuId && <small>展示中</small>}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
