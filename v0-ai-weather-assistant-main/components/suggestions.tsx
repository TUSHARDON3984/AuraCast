"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Shirt, Activity, HeartPulse, Lightbulb } from "lucide-react"

interface Suggestion {
  category: "clothing" | "activity" | "health"
  text: string
}

const categoryMeta = {
  clothing: { icon: Shirt, label: "What to Wear" },
  activity: { icon: Activity, label: "Activities" },
  health: { icon: HeartPulse, label: "Health Tips" },
}

export function Suggestions({ suggestions }: { suggestions: Suggestion[] }) {
  const grouped = {
    clothing: suggestions.filter((s) => s.category === "clothing"),
    activity: suggestions.filter((s) => s.category === "activity"),
    health: suggestions.filter((s) => s.category === "health"),
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Lightbulb className="h-4 w-4 text-primary" />
          Personalized Suggestions
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-3">
        {(Object.keys(grouped) as (keyof typeof grouped)[]).map((cat) => {
          const Icon = categoryMeta[cat].icon
          return (
            <div key={cat} className="flex flex-col gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Icon className="h-4 w-4 text-primary" />
                {categoryMeta[cat].label}
              </div>
              <ul className="flex flex-col gap-1.5 text-sm text-muted-foreground">
                {grouped[cat].length === 0 ? (
                  <li className="italic">No specific tips right now.</li>
                ) : (
                  grouped[cat].map((s, i) => (
                    <li key={i} className="flex gap-2 leading-relaxed">
                      <span className="mt-1 h-1 w-1 flex-shrink-0 rounded-full bg-primary" />
                      <span>{s.text}</span>
                    </li>
                  ))
                )}
              </ul>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
