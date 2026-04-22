"use client"

/**
 * AuraCast — AI-powered weather assistant
 *
 * Architecture:
 *   /api/weather   — current conditions (OpenWeatherMap wrapper)
 *   /api/forecast  — 5-day forecast + ML prediction + alerts + suggestions
 *   /api/chat      — natural-language chatbot
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Toaster, toast } from "sonner"
import { CloudLightning, Loader2, Activity } from "lucide-react"

import { SearchBar } from "@/components/search-bar"
import { Favorites } from "@/components/favorites"
import { ThemeToggle } from "@/components/theme-toggle"
import { CurrentWeather, type CurrentWeatherData } from "@/components/current-weather"
import { ForecastChart } from "@/components/forecast-chart"
import { DailyForecast } from "@/components/daily-forecast"
import { AiPrediction } from "@/components/ai-prediction"
import { SmartAlerts } from "@/components/smart-alerts"
import { Suggestions } from "@/components/suggestions"
import { Chatbot } from "@/components/chatbot"

interface ForecastData {
  city: string
  country: string
  hourly: any[]
  daily: any[]
  prediction: { temp: number; humidity: number; windSpeed: number; condition: string; confidence: number }
  alerts: { level: "info" | "warning" | "danger"; title: string; message: string; icon: string }[]
  suggestions: { category: "clothing" | "activity" | "health"; text: string }[]
}

const FAV_KEY = "auracast.favorites"

export default function Home() {
  const [current, setCurrent] = useState<CurrentWeatherData | null>(null)
  const [forecast, setForecast] = useState<ForecastData | null>(null)
  const [loading, setLoading] = useState(false)
  const [favorites, setFavorites] = useState<string[]>([])
  const [clock, setClock] = useState<string>("")

  // AbortController for in-flight requests so a new search cancels the previous one.
  const abortRef = useRef<AbortController | null>(null)

  // Live UTC clock in the header — updates every second.
  useEffect(() => {
    const tick = () => {
      const d = new Date()
      const hh = d.getUTCHours().toString().padStart(2, "0")
      const mm = d.getUTCMinutes().toString().padStart(2, "0")
      const ss = d.getUTCSeconds().toString().padStart(2, "0")
      setClock(`${hh}:${mm}:${ss} UTC`)
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  // Load saved favorites once on mount.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(FAV_KEY)
      if (raw) setFavorites(JSON.parse(raw))
    } catch {}
  }, [])

  // Persist favorites whenever they change.
  useEffect(() => {
    try {
      localStorage.setItem(FAV_KEY, JSON.stringify(favorites))
    } catch {}
  }, [favorites])

  // Core fetch: takes either a city name or coords, cancels any prior request.
  const fetchWeather = useCallback(
    async (query: { city?: string; lat?: number; lon?: number }) => {
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller

      const params = new URLSearchParams()
      if (query.city) params.set("city", query.city)
      if (query.lat !== undefined) params.set("lat", String(query.lat))
      if (query.lon !== undefined) params.set("lon", String(query.lon))
      const qs = params.toString()

      setLoading(true)
      try {
        const [wRes, fRes] = await Promise.all([
          fetch(`/api/weather?${qs}`, { signal: controller.signal }),
          fetch(`/api/forecast?${qs}`, { signal: controller.signal }),
        ])
        if (!wRes.ok) {
          const e = await wRes.json().catch(() => ({}))
          throw new Error(e.error || "City not found. Please check the spelling.")
        }
        if (!fRes.ok) {
          const e = await fRes.json().catch(() => ({}))
          throw new Error(e.error || "Couldn't load forecast for this location.")
        }
        const w = (await wRes.json()) as CurrentWeatherData
        const f = (await fRes.json()) as ForecastData
        setCurrent(w)
        setForecast(f)
      } catch (e: any) {
        if (e.name === "AbortError") return
        toast.error(e.message || "Failed to load weather")
      } finally {
        if (abortRef.current === controller) {
          setLoading(false)
          abortRef.current = null
        }
      }
    },
    [],
  )

  const fetchByCity = useCallback((city: string) => fetchWeather({ city }), [fetchWeather])

  const handleLocate = useCallback(() => {
    if (!navigator.geolocation) {
      toast.error("Geolocation isn't supported by your browser.")
      return
    }
    toast.info("Detecting your location...")
    navigator.geolocation.getCurrentPosition(
      (pos) => fetchWeather({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      (err) => {
        const msg =
          err.code === err.PERMISSION_DENIED
            ? "Location permission denied. Please allow access or search manually."
            : "Couldn't get your location. Try searching by name instead."
        toast.error(msg)
      },
      { timeout: 10000, maximumAge: 60000 },
    )
  }, [fetchWeather])

  // Load a default city on first visit so the page isn't blank.
  useEffect(() => {
    fetchByCity("London")
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const toggleFavorite = useCallback(() => {
    if (!current) return
    const name = current.city
    setFavorites((prev) => {
      if (prev.includes(name)) {
        toast.success(`Removed ${name} from favorites`)
        return prev.filter((c) => c !== name)
      }
      toast.success(`Added ${name} to favorites`)
      return [...prev, name]
    })
  }, [current])

  const removeFavorite = useCallback((c: string) => {
    setFavorites((prev) => prev.filter((x) => x !== c))
  }, [])

  const chatContext = useMemo(
    () =>
      forecast && current
        ? {
            city: current.city,
            current: {
              temp: current.temp,
              humidity: current.humidity,
              windSpeed: current.windSpeed,
              condition: current.condition,
              description: current.description,
              feelsLike: current.feelsLike,
            },
            daily: forecast.daily,
            prediction: forecast.prediction,
          }
        : {},
    [current, forecast],
  )

  return (
    <>
      <main className="relative min-h-screen overflow-hidden bg-background">
        {/* Ambient background layers */}
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-grid opacity-60" />
        <div
          aria-hidden
          className="aurora -left-32 top-0 h-[520px] w-[520px] bg-primary"
          style={{ opacity: 0.25 }}
        />
        <div
          aria-hidden
          className="aurora -right-24 top-40 h-[420px] w-[420px] bg-accent"
          style={{ opacity: 0.2 }}
        />

        <Toaster position="top-center" richColors closeButton />

        <div className="relative mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 md:px-6 md:py-10">
          {/* Header */}
          <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="relative rounded-xl border border-primary/30 bg-primary/10 p-2.5 text-primary glow-primary">
                <CloudLightning className="h-5 w-5" />
              </div>
              <div className="flex flex-col leading-tight">
                <div className="flex items-baseline gap-2">
                  <h1 className="text-xl font-semibold tracking-tight md:text-2xl">AuraCast</h1>
                  <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
                    v1.0
                  </span>
                </div>
                <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
                  ai · weather · assistant
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Status pill */}
              <div className="hidden items-center gap-2 rounded-full border border-border/60 bg-card/60 px-3 py-1.5 font-mono text-[11px] backdrop-blur-md sm:flex">
                <Activity className="h-3 w-3 text-primary" />
                <span className="tabular-nums text-muted-foreground">{clock}</span>
              </div>
              <ThemeToggle />
            </div>
          </header>

          {/* Search section */}
          <section className="flex flex-col gap-3">
            <SearchBar onSearch={fetchByCity} onLocate={handleLocate} loading={loading} />
            <Favorites cities={favorites} onSelect={fetchByCity} onRemove={removeFavorite} />
          </section>

          {/* Initial load spinner */}
          {loading && !current && (
            <div className="flex flex-col items-center justify-center gap-3 py-20 text-muted-foreground">
              <div className="relative">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <span className="absolute inset-0 animate-ping rounded-full bg-primary/20" />
              </div>
              <p className="font-mono text-xs uppercase tracking-widest">syncing weather feed</p>
            </div>
          )}

          {current && forecast && (
            <div className="flex flex-col gap-6 animate-in fade-in duration-700">
              <CurrentWeather
                data={current}
                isFavorite={favorites.includes(current.city)}
                onToggleFavorite={toggleFavorite}
              />

              <div className="grid gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2">
                  <SectionLabel eyebrow="02 · alerts" title="Smart alerts" />
                  <SmartAlerts alerts={forecast.alerts} />
                </div>
                <div>
                  <SectionLabel eyebrow="03 · predict" title="ML forecast" />
                  <AiPrediction prediction={forecast.prediction} />
                </div>
              </div>

              <div>
                <SectionLabel eyebrow="04 · 5-day outlook" title="Daily forecast" />
                <DailyForecast days={forecast.daily} />
              </div>

              <div>
                <SectionLabel eyebrow="05 · telemetry" title="Hourly trends" />
                <ForecastChart data={forecast.hourly} />
              </div>

              <div>
                <SectionLabel eyebrow="06 · advisor" title="Personalized suggestions" />
                <Suggestions suggestions={forecast.suggestions} />
              </div>

              <div>
                <SectionLabel eyebrow="07 · assistant" title="Ask AuraCast" />
                <Chatbot context={chatContext} />
              </div>

              <footer className="pt-4 text-center font-mono text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
                openweathermap · on-device linear regression · next.js runtime
              </footer>
            </div>
          )}
        </div>
      </main>
    </>
  )
}

function SectionLabel({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="mb-3 flex items-center gap-3">
      <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-primary">{eyebrow}</span>
      <span className="h-px flex-1 bg-border" />
      <span className="text-sm font-medium text-muted-foreground">{title}</span>
    </div>
  )
}
