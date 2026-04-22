"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { AlertTriangle, Bell, CloudRain, Flame, Snowflake, Sun, Wind, Droplets } from "lucide-react"
import { cn } from "@/lib/utils"

interface Alert {
  level: "info" | "warning" | "danger"
  title: string
  message: string
  icon: string
}

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  rain: CloudRain,
  heat: Flame,
  cold: Snowflake,
  wind: Wind,
  humidity: Droplets,
  sun: Sun,
}

const levelStyles = {
  info: "border-primary/30 bg-primary/5 text-foreground",
  warning: "border-accent bg-accent/10 text-foreground",
  danger: "border-destructive/40 bg-destructive/5 text-foreground",
}

const levelIconStyles = {
  info: "bg-primary/15 text-primary",
  warning: "bg-accent/30 text-accent-foreground",
  danger: "bg-destructive/15 text-destructive",
}

export function SmartAlerts({ alerts }: { alerts: Alert[] }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Bell className="h-4 w-4 text-primary" />
          Smart Alerts
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {alerts.map((alert, i) => {
          const Icon = iconMap[alert.icon] ?? AlertTriangle
          return (
            <div
              key={i}
              className={cn(
                "flex items-start gap-3 rounded-lg border p-3",
                levelStyles[alert.level],
              )}
            >
              <div className={cn("rounded-md p-2", levelIconStyles[alert.level])}>
                <Icon className="h-4 w-4" />
              </div>
              <div className="flex flex-col gap-0.5">
                <h4 className="text-sm font-semibold">{alert.title}</h4>
                <p className="text-sm text-muted-foreground leading-relaxed">{alert.message}</p>
              </div>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
