/**
 * POST /api/chat
 * Body: { message: string, context: { city, current, daily, prediction } }
 *
 * A lightweight intent-matching chatbot. It interprets natural-language
 * questions about the weather and answers using the cached context that
 * the frontend already fetched. No external LLM call required.
 */
import { NextResponse } from "next/server"

interface ChatContext {
  city?: string
  current?: {
    temp: number
    humidity: number
    windSpeed: number
    condition: string
    description: string
    feelsLike: number
  }
  daily?: Array<{
    date: string
    tempMin: number
    tempMax: number
    condition: string
    pop: number
  }>
  prediction?: {
    temp: number
    humidity: number
    windSpeed: number
    condition: string
    confidence: number
  }
}

export async function POST(req: Request) {
  const { message, context } = (await req.json()) as {
    message: string
    context: ChatContext
  }

  if (!message) return NextResponse.json({ reply: "Ask me anything about the weather!" })
  if (!context?.current) {
    return NextResponse.json({
      reply: "Search for a city first so I can help you with accurate weather info.",
    })
  }

  const reply = answerQuestion(message.toLowerCase(), context)
  return NextResponse.json({ reply })
}

/**
 * Pattern-based intent router. Each intent has keyword triggers and a
 * response generator with access to the full context.
 */
function answerQuestion(q: string, ctx: ChatContext): string {
  const { city, current, daily, prediction } = ctx

  // Rain tomorrow?
  if (/rain|umbrella|wet/i.test(q) && /tomorrow|next day/i.test(q)) {
    const tomorrow = daily?.[1]
    if (!tomorrow) return "I don't have tomorrow's forecast yet."
    const chance = Math.round((tomorrow.pop ?? 0) * 100)
    if (/rain|drizzle|thunder/i.test(tomorrow.condition) || chance >= 40) {
      return `Yes, there's about a ${chance}% chance of rain in ${city} tomorrow. I'd take an umbrella.`
    }
    return `No, ${city} looks mostly ${tomorrow.condition.toLowerCase()} tomorrow (only ${chance}% chance of precipitation).`
  }

  // Rain today / now?
  if (/rain|umbrella|wet/i.test(q)) {
    if (/rain|drizzle|thunder/i.test(current!.condition)) {
      return `Yes, it's currently ${current!.description} in ${city}. Take cover.`
    }
    return `No rain in ${city} right now — it's ${current!.description}.`
  }

  // Best time to go outside?
  if (/best time|when.*(?:go|out)|good time|outside|walk/i.test(q)) {
    if (!daily) return "I need the forecast data first."
    const today = daily[0]
    const condOk = !/rain|thunder|snow/i.test(today.condition)
    if (condOk && today.tempMax >= 18 && today.tempMax <= 28) {
      return `Today looks great in ${city}. Aim for late morning or early evening when it's around ${Math.round(today.tempMax)}°C.`
    }
    if (today.tempMax >= 30) {
      return `It's hot in ${city} (up to ${Math.round(today.tempMax)}°C). Go out early morning or after sunset.`
    }
    if (/rain|thunder/i.test(today.condition)) {
      const dry = daily.find((d) => !/rain|thunder/i.test(d.condition))
      return dry
        ? `Today is wet in ${city}. ${new Date(dry.date).toLocaleDateString(undefined, { weekday: "long" })} looks drier.`
        : `Looks wet across the next few days in ${city}. Plan indoor activities.`
    }
    return `It's ${current!.description} in ${city} — comfortable enough for a short walk.`
  }

  // Temperature
  if (/temperature|how (?:hot|cold|warm)|degrees/i.test(q)) {
    return `It's ${Math.round(current!.temp)}°C in ${city}, feels like ${Math.round(current!.feelsLike)}°C. Conditions: ${current!.description}.`
  }

  // Humidity
  if (/humid/i.test(q)) {
    return `Humidity in ${city} is ${current!.humidity}%.`
  }

  // Wind
  if (/wind|breezy/i.test(q)) {
    return `Wind speed in ${city} is ${current!.windSpeed.toFixed(1)} m/s.`
  }

  // Tomorrow generic
  if (/tomorrow|next day/i.test(q)) {
    if (prediction) {
      return `My model predicts tomorrow in ${city}: ~${prediction.temp}°C, ${prediction.condition.toLowerCase()}, ${prediction.humidity}% humidity (${Math.round(prediction.confidence * 100)}% confidence).`
    }
    const d = daily?.[1]
    if (d) return `Tomorrow in ${city}: ${d.condition}, ${Math.round(d.tempMin)}–${Math.round(d.tempMax)}°C.`
  }

  // Weekly summary
  if (/week|5.?day|days|forecast/i.test(q)) {
    if (!daily) return "No forecast loaded yet."
    const summary = daily
      .map(
        (d) =>
          `${new Date(d.date).toLocaleDateString(undefined, { weekday: "short" })}: ${d.condition} ${Math.round(d.tempMin)}–${Math.round(d.tempMax)}°`,
      )
      .join(" · ")
    return `5-day forecast for ${city} — ${summary}.`
  }

  // Clothing
  if (/wear|clothing|dress|outfit/i.test(q)) {
    const t = current!.temp
    if (t >= 30) return `It's hot (${Math.round(t)}°C) — light cotton, shorts, hat, and sunglasses.`
    if (t >= 22) return `Comfortable (${Math.round(t)}°C) — T-shirt and light trousers work well.`
    if (t >= 15) return `Mild (${Math.round(t)}°C) — a light jacket or long-sleeve is good.`
    if (t >= 5) return `Cool (${Math.round(t)}°C) — wear a warm coat and closed shoes.`
    return `Cold (${Math.round(t)}°C) — bundle up: heavy coat, scarf, gloves.`
  }

  // Hello
  if (/^(hi|hello|hey|yo)\b/i.test(q)) {
    return `Hi! I'm your weather assistant. Ask me "Will it rain tomorrow?" or "Best time to go outside?".`
  }

  // Help
  if (/help|what can you do/i.test(q)) {
    return `I can answer: Will it rain tomorrow? What's the temperature? Best time to go outside? What should I wear? Give me the 5-day forecast. Ask away!`
  }

  // Fallback
  return `I understood your question about ${city ?? "your location"} but I'm not sure how to answer that one yet. Try asking about rain, temperature, wind, or the best time to head out.`
}
