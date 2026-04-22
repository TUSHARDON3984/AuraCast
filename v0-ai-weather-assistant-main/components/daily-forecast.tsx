"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { WeatherIcon } from "./weather-icon"
import { Droplets } from "lucide-react"

interface DailyPoint {
  date: string
  tempMin: number
  tempMax: number
  condition: string
  description: string
  icon: string
  pop: number
  humidity: number
}

export function DailyForecast({ days }: { days: DailyPoint[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>5-Day Forecast</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {days.map((d, i) => (
            <div
              key={d.date}
              className="flex flex-col items-center gap-2 rounded-lg border border-border/60 bg-background/50 p-4 transition-colors hover:bg-accent/5"
            >
              <span className="text-xs font-medium text-muted-foreground">
                {i === 0
                  ? "Today"
                  : new Date(d.date).toLocaleDateString(undefined, { weekday: "short" })}
              </span>
              <WeatherIcon
                condition={d.condition}
                iconCode={d.icon}
                className="h-10 w-10 text-primary"
                animated={false}
              />
              <span className="text-xs capitalize text-muted-foreground text-center line-clamp-1">
                {d.condition}
              </span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-base font-semibold">{Math.round(d.tempMax)}°</span>
                <span className="text-sm text-muted-foreground">{Math.round(d.tempMin)}°</span>
              </div>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Droplets className="h-3 w-3" />
                <span>{Math.round((d.pop ?? 0) * 100)}%</span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
