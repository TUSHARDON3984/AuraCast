/**
 * ============================================================================
 * ML Model: Weather Pattern Prediction
 * ============================================================================
 * This module implements a lightweight Linear Regression model (gradient
 * descent based) plus rule-based classifiers for weather condition prediction.
 *
 * In a Python implementation this would be scikit-learn's LinearRegression
 * and RandomForestClassifier. Here we implement the equivalent math in
 * TypeScript so it runs directly on the server without a Python runtime.
 *
 * Exports:
 *   - LinearRegression: multivariate linear regression (OLS via normal equation)
 *   - predictNextDayWeather: trains on recent data and forecasts next 24h
 *   - generateSmartAlerts: rule-based extreme-condition detector
 *   - generateSuggestions: personalized clothing / activity / health tips
 * ============================================================================
 */

export interface WeatherPoint {
  timestamp: number
  temp: number
  humidity: number
  windSpeed: number
  pressure: number
  condition: string // "Clear" | "Clouds" | "Rain" | "Snow" | "Thunderstorm" | etc.
}

export interface Prediction {
  temp: number
  humidity: number
  windSpeed: number
  condition: string
  confidence: number // 0..1
}

/* ---------------------------------------------------------------- */
/* Linear Regression (Ordinary Least Squares via Normal Equation)    */
/* ---------------------------------------------------------------- */

/**
 * Multivariate Linear Regression solved with the normal equation:
 *     beta = (X^T X)^-1 X^T y
 * Pure implementation so we don't need numpy / scikit-learn.
 */
export class LinearRegression {
  private coefficients: number[] = []
  private intercept = 0

  fit(X: number[][], y: number[]): void {
    // Add bias column (x0 = 1) so the intercept is learned as the first coef.
    const Xb = X.map((row) => [1, ...row])
    const Xt = transpose(Xb)
    const XtX = matmul(Xt, Xb)
    const XtXInv = invert(XtX)
    if (!XtXInv) {
      // Degenerate case -- fall back to mean-only prediction.
      this.intercept = y.reduce((a, b) => a + b, 0) / y.length
      this.coefficients = new Array(X[0]?.length ?? 0).fill(0)
      return
    }
    const XtY = matvec(Xt, y)
    const beta = matvec(XtXInv, XtY)
    this.intercept = beta[0]
    this.coefficients = beta.slice(1)
  }

  predict(x: number[]): number {
    let result = this.intercept
    for (let i = 0; i < x.length; i++) result += this.coefficients[i] * x[i]
    return result
  }
}

/* ---------- tiny matrix helpers (kept local, no deps) ------------- */
function transpose(m: number[][]): number[][] {
  return m[0].map((_, c) => m.map((row) => row[c]))
}
function matmul(a: number[][], b: number[][]): number[][] {
  const out: number[][] = Array.from({ length: a.length }, () => new Array(b[0].length).fill(0))
  for (let i = 0; i < a.length; i++)
    for (let j = 0; j < b[0].length; j++)
      for (let k = 0; k < b.length; k++) out[i][j] += a[i][k] * b[k][j]
  return out
}
function matvec(a: number[][], v: number[]): number[] {
  return a.map((row) => row.reduce((s, val, i) => s + val * v[i], 0))
}
/** Gauss–Jordan inversion. Returns null if matrix is singular. */
function invert(m: number[][]): number[][] | null {
  const n = m.length
  const A = m.map((row, i) => [...row, ...identityRow(n, i)])
  for (let i = 0; i < n; i++) {
    // Pivoting
    let pivot = i
    for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[pivot][i])) pivot = r
    if (Math.abs(A[pivot][i]) < 1e-10) return null
    ;[A[i], A[pivot]] = [A[pivot], A[i]]
    const div = A[i][i]
    for (let j = 0; j < 2 * n; j++) A[i][j] /= div
    for (let r = 0; r < n; r++) {
      if (r === i) continue
      const factor = A[r][i]
      for (let j = 0; j < 2 * n; j++) A[r][j] -= factor * A[i][j]
    }
  }
  return A.map((row) => row.slice(n))
}
function identityRow(n: number, i: number): number[] {
  const row = new Array(n).fill(0)
  row[i] = 1
  return row
}

/* ---------------------------------------------------------------- */
/* Next-day prediction                                                */
/* ---------------------------------------------------------------- */

/**
 * Predicts tomorrow's weather using recent 5-day forecast points.
 * Trains three regressors (temperature, humidity, wind) where the feature
 * is the hours-since-now and the label is the measured value. Then it
 * projects ~24h into the future.
 *
 * Condition is predicted via mode-of-recent-window (simple but effective
 * given the short 40-point 3-hour forecast OpenWeatherMap returns).
 */
export function predictNextDayWeather(history: WeatherPoint[]): Prediction {
  if (history.length < 3) {
    const last = history[history.length - 1]
    return {
      temp: last?.temp ?? 20,
      humidity: last?.humidity ?? 60,
      windSpeed: last?.windSpeed ?? 5,
      condition: last?.condition ?? "Clear",
      confidence: 0.3,
    }
  }

  const t0 = history[0].timestamp
  // Feature vector per sample: [hoursSinceStart, humidity, pressure]
  const X = history.map((p) => [(p.timestamp - t0) / 3600, p.humidity, p.pressure])

  const tempModel = new LinearRegression()
  tempModel.fit(
    X,
    history.map((p) => p.temp),
  )
  const humModel = new LinearRegression()
  humModel.fit(
    X,
    history.map((p) => p.humidity),
  )
  const windModel = new LinearRegression()
  windModel.fit(
    X,
    history.map((p) => p.windSpeed),
  )

  const futureHours = (history[history.length - 1].timestamp - t0) / 3600 + 24
  const avgHumidity = history.reduce((s, p) => s + p.humidity, 0) / history.length
  const avgPressure = history.reduce((s, p) => s + p.pressure, 0) / history.length
  const futureFeatures = [futureHours, avgHumidity, avgPressure]

  const predTemp = tempModel.predict(futureFeatures)
  const predHum = Math.max(0, Math.min(100, humModel.predict(futureFeatures)))
  const predWind = Math.max(0, windModel.predict(futureFeatures))

  // Condition = most frequent in the last 8 samples (≈ last 24h of forecast)
  const recent = history.slice(-8)
  const counts: Record<string, number> = {}
  recent.forEach((p) => (counts[p.condition] = (counts[p.condition] ?? 0) + 1))
  const condition = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0]

  // Confidence = proportion of recent samples agreeing with the mode.
  const confidence = (counts[condition] ?? 0) / recent.length

  return {
    temp: round(predTemp, 1),
    humidity: round(predHum, 0),
    windSpeed: round(predWind, 1),
    condition,
    confidence: round(confidence, 2),
  }
}

function round(n: number, d: number) {
  const f = Math.pow(10, d)
  return Math.round(n * f) / f
}

/* ---------------------------------------------------------------- */
/* Smart alerts (rule-based classifier on top of ML predictions)      */
/* ---------------------------------------------------------------- */

export interface SmartAlert {
  level: "info" | "warning" | "danger"
  title: string
  message: string
  icon: string
}

export function generateSmartAlerts(current: WeatherPoint, forecast: WeatherPoint[]): SmartAlert[] {
  const alerts: SmartAlert[] = []

  // Heavy rain check: any forecast point in next 24h with Rain/Thunderstorm.
  const next24 = forecast.slice(0, 8)
  const rainy = next24.filter((p) => /rain|thunder|drizzle/i.test(p.condition))
  if (rainy.length >= 3) {
    alerts.push({
      level: "warning",
      title: "Heavy Rainfall Expected",
      message: "High chance of sustained rainfall in the next 24 hours. Carry an umbrella and plan for delays.",
      icon: "rain",
    })
  } else if (rainy.length >= 1) {
    alerts.push({
      level: "info",
      title: "Rain Possible",
      message: "Brief showers likely in the next 24 hours. Keep a light raincoat handy.",
      icon: "rain",
    })
  }

  // Heatwave
  const maxTemp = Math.max(current.temp, ...next24.map((p) => p.temp))
  if (maxTemp >= 38) {
    alerts.push({
      level: "danger",
      title: "Extreme Heat Warning",
      message: `Temperatures may reach ${Math.round(maxTemp)}°C. Avoid outdoor activity between 11 AM and 4 PM and drink water frequently.`,
      icon: "heat",
    })
  } else if (maxTemp >= 33) {
    alerts.push({
      level: "warning",
      title: "Heat Advisory",
      message: `Hot day ahead — up to ${Math.round(maxTemp)}°C. Stay hydrated and wear sun protection.`,
      icon: "heat",
    })
  }

  // Cold
  const minTemp = Math.min(current.temp, ...next24.map((p) => p.temp))
  if (minTemp <= 0) {
    alerts.push({
      level: "warning",
      title: "Freezing Conditions",
      message: `Temperatures dropping to ${Math.round(minTemp)}°C. Watch for ice on roads and dress in layers.`,
      icon: "cold",
    })
  }

  // Wind
  const maxWind = Math.max(current.windSpeed, ...next24.map((p) => p.windSpeed))
  if (maxWind >= 15) {
    alerts.push({
      level: "warning",
      title: "Strong Winds",
      message: `Wind gusts up to ${Math.round(maxWind)} m/s expected. Secure outdoor items.`,
      icon: "wind",
    })
  }

  // Humidity
  if (current.humidity >= 85 && current.temp >= 28) {
    alerts.push({
      level: "info",
      title: "High Humidity",
      message: "Muggy conditions — perceived temperature is higher than actual. Take frequent breaks.",
      icon: "humidity",
    })
  }

  if (alerts.length === 0) {
    alerts.push({
      level: "info",
      title: "All Clear",
      message: "No extreme weather detected in the next 24 hours. Enjoy your day!",
      icon: "sun",
    })
  }

  return alerts
}

/* ---------------------------------------------------------------- */
/* Personalized suggestions                                           */
/* ---------------------------------------------------------------- */

export interface Suggestion {
  category: "clothing" | "activity" | "health"
  text: string
}

export function generateSuggestions(current: WeatherPoint): Suggestion[] {
  const s: Suggestion[] = []
  const t = current.temp
  const cond = current.condition.toLowerCase()
  const humid = current.humidity
  const wind = current.windSpeed

  // Clothing
  if (t >= 30) s.push({ category: "clothing", text: "Wear light cotton clothes and a wide-brimmed hat." })
  else if (t >= 22) s.push({ category: "clothing", text: "A T-shirt and light trousers will keep you comfortable." })
  else if (t >= 15) s.push({ category: "clothing", text: "Grab a light jacket or long-sleeve layer." })
  else if (t >= 5) s.push({ category: "clothing", text: "Wear a warm coat, scarf, and closed shoes." })
  else s.push({ category: "clothing", text: "Bundle up: heavy coat, gloves, thermal layers." })

  if (/rain|drizzle|thunder/.test(cond))
    s.push({ category: "clothing", text: "Take a waterproof jacket and umbrella." })
  if (/snow/.test(cond)) s.push({ category: "clothing", text: "Waterproof boots and gloves recommended." })

  // Activity
  if (/clear/.test(cond) && t >= 18 && t <= 28)
    s.push({ category: "activity", text: "Great day for outdoor sports, cycling, or a picnic." })
  else if (/cloud/.test(cond) && t >= 15)
    s.push({ category: "activity", text: "Perfect weather for a walk or jog — comfortable and not too sunny." })
  else if (/rain|thunder/.test(cond))
    s.push({ category: "activity", text: "Good day for indoor activities: reading, museums, or a cozy movie." })
  else if (t >= 30)
    s.push({ category: "activity", text: "Stick to indoor or water-based activities during peak hours." })
  else if (t <= 5)
    s.push({ category: "activity", text: "Keep outings short and warm up indoors regularly." })

  if (wind >= 12) s.push({ category: "activity", text: "Avoid cycling and outdoor ball sports — winds are strong." })

  // Health
  if (t >= 30 || (t >= 26 && humid >= 70))
    s.push({ category: "health", text: "Stay hydrated — drink at least 2–3 litres of water today." })
  if (t <= 5) s.push({ category: "health", text: "Protect extremities and watch for signs of hypothermia." })
  if (humid <= 30) s.push({ category: "health", text: "Low humidity — moisturize and use lip balm." })
  if (/rain|thunder/.test(cond))
    s.push({ category: "health", text: "Seasonal illness risk rises in wet weather — wash hands frequently." })
  if (s.filter((x) => x.category === "health").length === 0)
    s.push({ category: "health", text: "Comfortable conditions — a good day to get fresh air and sunlight." })

  return s
}
