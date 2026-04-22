/**
 * GET /api/weather?city=London
 * GET /api/weather?lat=51.5&lon=-0.12
 *
 * Fetches current weather from OpenWeatherMap. Equivalent to a Flask endpoint:
 *   @app.get("/api/weather") returning JSON.
 */
import { NextResponse } from "next/server"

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

  let url: string
  if (lat && lon) {
    url = `${BASE}/weather?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`
  } else if (city) {
    url = `${BASE}/weather?q=${encodeURIComponent(city)}&units=metric&appid=${API_KEY}`
  } else {
    return NextResponse.json({ error: "Provide ?city= or ?lat&lon=" }, { status: 400 })
  }

  try {
    const res = await fetch(url, { cache: "no-store" })
    if (!res.ok) {
      const body = await res.json().catch(() => ({}))
      return NextResponse.json(
        { error: body.message || "City not found" },
        { status: res.status },
      )
    }
    const data = await res.json()

    // Reshape OpenWeatherMap's verbose payload into a clean contract for the UI.
    return NextResponse.json({
      city: data.name,
      country: data.sys?.country,
      coords: { lat: data.coord.lat, lon: data.coord.lon },
      temp: data.main.temp,
      feelsLike: data.main.feels_like,
      humidity: data.main.humidity,
      pressure: data.main.pressure,
      windSpeed: data.wind.speed,
      windDeg: data.wind.deg,
      condition: data.weather[0]?.main ?? "Clear",
      description: data.weather[0]?.description ?? "",
      icon: data.weather[0]?.icon ?? "01d",
      sunrise: data.sys.sunrise,
      sunset: data.sys.sunset,
      timestamp: data.dt,
      timezone: data.timezone,
    })
  } catch (e) {
    return NextResponse.json({ error: "Failed to fetch weather" }, { status: 500 })
  }
}
