"use client"

import { Button } from "@/components/ui/button"
import { Heart, X } from "lucide-react"

export function Favorites({
  cities,
  onSelect,
  onRemove,
}: {
  cities: string[]
  onSelect: (city: string) => void
  onRemove: (city: string) => void
}) {
  if (cities.length === 0) return null

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <Heart className="h-3.5 w-3.5" /> Favorites:
      </span>
      {cities.map((c) => (
        <div
          key={c}
          className="group flex items-center gap-1 rounded-full border border-border bg-background pl-3 pr-1 py-0.5 text-sm transition-colors hover:bg-secondary"
        >
          <button type="button" onClick={() => onSelect(c)} className="font-medium">
            {c}
          </button>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => onRemove(c)}
            className="h-5 w-5 rounded-full opacity-60 hover:opacity-100"
            aria-label={`Remove ${c}`}
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
      ))}
    </div>
  )
}
