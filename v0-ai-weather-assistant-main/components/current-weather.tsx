"use client"

/**
 * CurrentWeather — HUD-style hero panel for the active city.
 * Large temperature readout, animated icon, and a grid of telemetry stats
 * rendered in a monospace typeface for a techy feel.
 */

import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { WeatherIcon } from "./weather-icon"
import {
  Droplets,
  Wind,
  Gauge,
  Sunrise,
  Sunset,
  Heart,
  Thermometer,
  MapPin,
} from "lucide-react"

export interface CurrentWeatherData {
  city: string
  country?: string
  temp: number
  feelsLike: number
  humidity: number
  pressure: number
  windSpeed: number
  condition: string
  description: string
  icon: string
  sunrise: number
  sunset: number
  timezone: number
}

export function CurrentWeather({
  data,
  isFavorite,
  onToggleFavorite,
}: {
  data: CurrentWeatherData
  isFavorite: boolean
  onToggleFavorite: () => void
}) {
  const formatTime = (unix: number) => {
    const d = new Date((unix + data.timezone) * 1000)
    return d.toUTCString().slice(17, 22)
  }

  return (
    <Card className="relative overflow-hidden border-border/60 bg-card/70 backdrop-blur-xl hud-corners">
      {/* Decorative background */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/15 via-transparent to-accent/10"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary/20 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-16 -bottom-20 h-56 w-56 rounded-full bg-accent/20 blur-3xl"
      />

      <CardContent className="relative p-6 md:p-8">
        {/* Status strip */}
        <div className="mb-5 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
            </span>
            live telemetry
          </span>
          <span>auracast · prime</span>
        </div>

        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          {/* Left: city + temp */}
          <div className="flex items-start gap-5">
            <div className="relative rounded-2xl border border-primary/30 bg-primary/10 p-4 text-primary glow-primary">
              <div className="animate-float">
                <WeatherIcon
                  condition={data.condition}
                  iconCode={data.icon}
                  className="h-16 w-16 md:h-20 md:w-20"
                />
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-primary" />
                <h2 className="text-2xl font-semibold text-balance md:text-3xl">
                  {data.city}
                  {data.country && (
                    <span className="ml-2 font-mono text-sm font-normal tracking-widest text-muted-foreground">
                      {data.country}
                    </span>
                  )}
                </h2>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={onToggleFavorite}
                  aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
                  className="h-8 w-8"
                >
                  <Heart
                    className={
                      isFavorite ? "fill-destructive text-destructive" : "text-muted-foreground"
                    }
                  />
                </Button>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="bg-gradient-to-br from-foreground to-primary bg-clip-text text-7xl font-light leading-none tracking-tighter text-transparent md:text-8xl">
                  {Math.round(data.temp)}°
                </span>
                <span className="font-mono text-lg text-muted-foreground">C</span>
              </div>

              <p className="text-sm capitalize text-muted-foreground">{data.description}</p>
              <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                feels · <span className="text-foreground">{Math.round(data.feelsLike)}°</span>
              </p>
            </div>
          </div>

          {/* Right: telemetry grid */}
          <div className="grid grid-cols-2 gap-2.5 md:gap-3">
            <Stat icon={<Droplets className="h-4 w-4" />} label="Humidity" value={`${data.humidity}%`} />
            <Stat icon={<Wind className="h-4 w-4" />} label="Wind" value={`${data.windSpeed.toFixed(1)} m/s`} />
            <Stat icon={<Gauge className="h-4 w-4" />} label="Pressure" value={`${data.pressure} hPa`} />
            <Stat icon={<Thermometer className="h-4 w-4" />} label="Feels" value={`${Math.round(data.feelsLike)}°`} />
            <Stat icon={<Sunrise className="h-4 w-4" />} label="Sunrise" value={formatTime(data.sunrise)} />
            <Stat icon={<Sunset className="h-4 w-4" />} label="Sunset" value={formatTime(data.sunset)} />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function Stat({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode
  label: string
  value: string
}) {
  return (
    <div className="group flex items-center gap-3 rounded-lg border border-border/60 bg-background/50 px-3 py-2 transition-colors hover:border-primary/40 hover:bg-background/80">
      <div className="rounded-md bg-primary/10 p-1.5 text-primary transition-colors group-hover:bg-primary/20">
        {icon}
      </div>
      <div className="flex flex-col leading-tight">
        <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          {label}
        </span>
        <span className="font-mono text-sm font-medium tabular-nums">{value}</span>
      </div>
    </div>
  )
}
