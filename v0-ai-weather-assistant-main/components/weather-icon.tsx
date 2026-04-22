"use client"

/**
 * Weather condition icon. Maps OpenWeatherMap condition strings to lucide
 * icons with a subtle animation (tailwind animate-* utilities).
 */
import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow, Moon, Sun } from "lucide-react"
import { cn } from "@/lib/utils"

export function WeatherIcon({
  condition,
  iconCode,
  className,
  animated = true,
}: {
  condition?: string
  iconCode?: string // e.g. "01d", "10n"
  className?: string
  animated?: boolean
}) {
  const isNight = iconCode?.endsWith("n")
  const c = (condition ?? "").toLowerCase()

  if (/thunder/.test(c)) {
    return <CloudLightning className={cn(animated && "animate-pulse", className)} aria-label="Thunderstorm" />
  }
  if (/drizzle/.test(c)) {
    return <CloudDrizzle className={cn(animated && "animate-bounce", className)} aria-label="Drizzle" />
  }
  if (/rain/.test(c)) {
    return <CloudRain className={cn(animated && "animate-bounce", className)} aria-label="Rain" />
  }
  if (/snow/.test(c)) {
    return <CloudSnow className={cn(animated && "animate-pulse", className)} aria-label="Snow" />
  }
  if (/fog|mist|haze|smoke/.test(c)) {
    return <CloudFog className={className} aria-label="Fog" />
  }
  if (/cloud/.test(c)) {
    return <Cloud className={cn(animated && "animate-pulse", className)} aria-label="Cloudy" />
  }
  if (isNight) {
    return <Moon className={className} aria-label="Clear night" />
  }
  return <Sun className={cn(animated && "animate-pulse", className)} aria-label="Sunny" />
}
