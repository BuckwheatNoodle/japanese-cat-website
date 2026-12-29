"use client"

import Image from "next/image"
import { assetPath } from "@/lib/utils"

export type TabId = "home" | "games" | "coloring" | "fortune" | "diary"

type Tab = {
  id: TabId
  label: string

  testId: string
}

const TABS: Tab[] = [
  { id: "home", label: "ホーム", testId: "tab-home" },
  { id: "games", label: "ゲーム", testId: "tab-games" },
  { id: "coloring", label: "ぬりえ", testId: "tab-coloring" },
  { id: "fortune", label: "占い", testId: "tab-fortune" },
  { id: "diary", label: "日記", testId: "tab-diary" },
]

type BottomTabsProps = {
  activeTab: TabId | null
  onTabChange: (tab: TabId) => void
}

export function BottomTabs({ activeTab, onTabChange }: BottomTabsProps) {

  return (
    <nav data-testid="bottom-tabs" className="bottom-tabs" aria-label="メインメニュー">
      <div className="bottom-tabs-inner">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              data-cue="tap"
              data-testid={tab.testId}
              aria-current={isActive ? "page" : undefined}
              onClick={() => onTabChange(tab.id)}
              className="bottom-tab"
            >
              <span className="tab-icon-wrap" aria-hidden="true">
                <Image src={assetPath("/cafe/" + (tab.id === "home" ? "cafe" : tab.id) + ".webp")} alt="" fill sizes="40px" />
              </span>
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
