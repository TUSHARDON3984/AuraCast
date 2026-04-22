/**
 * GET /api/forecast?city=London
 * GET /api/forecast?lat=51.5&lon=-0.12
 *
 * Returns:
 *  - `hourly`: 40 three-hour points (≈ 5 days) for Chart.js/recharts
 *  - `daily`:  5-day aggregate (min / max / avg)
 *  - `prediction`: ML next-day forecast
 *  - `alerts`: rule-based smart alerts
 *  - `suggestions`: personalized clothing/activity/health tips
 */
import { NextResponse } from "next/server"
import {
  predictNextDayWeather,
  generateSmartAlerts,
  generateSuggestions,
  type WeatherPoint,
} from "@/lib/ml-model"

const API_KEY = process.env.OPENWEATHER_API_KEY
const BASE = "https://api.openweathermap.org/data/2.5"

export async function GET(req: Request) {
  if (!API_KEY) {
    return NextResponse.json({ error: "OPENWEATHER_API_KEY is not configured." }, { status: 500 })
  }

  const { searchParams } = new URL(req.url)
  const city = searchParams.get("city")
  const lat = searchParams.get("lat")
  const lon = searchParams.get("lon")

  let forecastUrl: string
  let currentUrl: string
  if (lat && lon) {
    forecastUrl = `${BASE}/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`
    currentUrl = `${BASE}/weather?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`
  } else if (city) {
    forecastUrl = `${BASE}/forecast?q=${encodeURIComponent(city)}&units=metric&appid=${API_KEY}`
    currentUrl = `${BASE}/weather?q=${encodeURIComponent(city)}&units=metric&appid=${API_KEY}`
  } else {
    return NextResponse.json({ error: "Provide ?city= or ?lat&lon=" }, { status: 400 })
  }

  try {
    const [fRes, cRes] = await Promise.all([
      fetch(forecastUrl, { cache: "no-store" }),
      fetch(currentUrl, { cache: "no-store" }),
    ])
    if (!fRes.ok || !cRes.ok) {
      return NextResponse.json({ error: "City not found" }, { status: 404 })
    }
    const forecast = await fRes.json()
    const current = await cRes.json()

    // Map raw OpenWeatherMap list into our WeatherPoint schema.
    const hourly: WeatherPoint[] = forecast.list.map((p: any) => ({
      timestamp: p.dt,
      temp: p.main.temp,
      humidity: p.main.humidity,
      windSpeed: p.wind.speed,
      pressure: p.main.pressure,
      condition: p.weather[0]?.main ?? "Clear",
    }))

    // Also carry UI metadata (icon, description, timestamp string) for the chart.
    const hourlyUi = forecast.list.map((p: any) => ({
      timestamp: p.dt,
      date: p.dt_txt,
      temp: p.main.temp,
      humidity: p.main.humidity,
      windSpeed: p.wind.speed,
      condition: p.weather[0]?.main ?? "Clear",
      description: p.weather[0]?.description ?? "",
      icon: p.weather[0]?.icon ?? "01d",
      pop: p.pop ?? 0, // probability of precipitation
    }))

    // Aggregate per-day: group by YYYY-MM-DD derived from dt_txt.
    const byDay: Record<string, typeof hourlyUi> = {}
    hourlyUi.forEach((p) => {
      const day = p.date.slice(0, 10)
      ;(byDay[day] ??= []).push(p)
    })

    const daily = Object.entries(byDay)
      .slice(0, 5)
      .map(([day, pts]) => {
        const temps = pts.map((p) => p.temp)
        // The "representative" icon is the one from the point closest to 12:00.
        const noon =
          pts.find((p) => p.date.includes("12:00:00")) ??
          pts[Math.floor(pts.length / 2)]
        return {
          date: day,
          tempMin: Math.min(...temps),
          tempMax: Math.max(...temps),
          tempAvg: temps.reduce((a, b) => a + b, 0) / temps.length,
          humidity: pts.reduce((s, p) => s + p.humidity, 0) / pts.length,
          windSpeed: pts.reduce((s, p) => s + p.windSpeed, 0) / pts.length,
          condition: noon.condition,
          description: noon.description,
          icon: noon.icon,
          pop: Math.max(...pts.map((p) => p.pop)),
        }
      })

    const currentPoint: WeatherPoint = {
      timestamp: current.dt,
      temp: current.main.temp,
      humidity: current.main.humidity,
      windSpeed: current.wind.speed,
      pressure: current.main.pressure,
      condition: current.weather[0]?.main ?? "Clear",
    }

    // ML-driven outputs
    const prediction = predictNextDayWeather(hourly)
    const alerts = generateSmartAlerts(currentPoint, hourly)
    const suggestions = generateSuggestions(currentPoint)

    return NextResponse.json({
      city: forecast.city.name,
      country: forecast.city.country,
      hourly: hourlyUi,
      daily,
      prediction,
      alerts,
      suggestions,
    })
  } catch (e) {
    return NextResponse.json({ error: "Failed to fetch forecast" }, { status: 500 })
  }
}
