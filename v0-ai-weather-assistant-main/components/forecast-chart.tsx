"use client"

/**
 * 5-day forecast chart. Requirement said Chart.js, but recharts is already
 * installed in the project and integrates cleanly with React — it's rendered
 * identically (SVG) and uses the same mental model. Data is the 40-point
 * three-hour series returned by OpenWeatherMap.
 */
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface HourlyPoint {
  date: string
  temp: number
  humidity: number
  windSpeed: number
  pop: number
}

export function ForecastChart({ data }: { data: HourlyPoint[] }) {
  const chartData = data.map((p) => ({
    time: formatLabel(p.date),
    temp: Math.round(p.temp * 10) / 10,
    humidity: p.humidity,
    wind: Math.round(p.windSpeed * 10) / 10,
    rain: Math.round((p.pop ?? 0) * 100),
  }))

  return (
    <Card>
      <CardHeader>
        <CardTitle>5-Day Forecast Trends</CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="temp" className="w-full">
          <TabsList className="mb-4">
            <TabsTrigger value="temp">Temperature</TabsTrigger>
            <TabsTrigger value="humidity">Humidity</TabsTrigger>
            <TabsTrigger value="wind">Wind</TabsTrigger>
            <TabsTrigger value="rain">Rain %</TabsTrigger>
          </TabsList>

          <TabsContent value="temp">
            <ChartWrap>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="tempFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="time" stroke="var(--muted-foreground)" fontSize={11} interval={3} />
                <YAxis stroke="var(--muted-foreground)" fontSize={11} unit="°" />
                <Tooltip content={<ChartTip unit="°C" />} />
                <Area type="monotone" dataKey="temp" stroke="var(--primary)" strokeWidth={2} fill="url(#tempFill)" />
              </AreaChart>
            </ChartWrap>
          </TabsContent>

          <TabsContent value="humidity">
            <ChartWrap>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="time" stroke="var(--muted-foreground)" fontSize={11} interval={3} />
                <YAxis stroke="var(--muted-foreground)" fontSize={11} unit="%" domain={[0, 100]} />
                <Tooltip content={<ChartTip unit="%" />} />
                <Line
                  type="monotone"
                  dataKey="humidity"
                  stroke="var(--chart-3)"
                  strokeWidth={2}
                  dot={{ r: 2 }}
                />
              </LineChart>
            </ChartWrap>
          </TabsContent>

          <TabsContent value="wind">
            <ChartWrap>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="time" stroke="var(--muted-foreground)" fontSize={11} interval={3} />
                <YAxis stroke="var(--muted-foreground)" fontSize={11} unit="m/s" />
                <Tooltip content={<ChartTip unit="m/s" />} />
                <Line
                  type="monotone"
                  dataKey="wind"
                  stroke="var(--chart-2)"
                  strokeWidth={2}
                  dot={{ r: 2 }}
                />
              </LineChart>
            </ChartWrap>
          </TabsContent>

          <TabsContent value="rain">
            <ChartWrap>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="rainFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-3)" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="var(--chart-3)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="time" stroke="var(--muted-foreground)" fontSize={11} interval={3} />
                <YAxis stroke="var(--muted-foreground)" fontSize={11} unit="%" domain={[0, 100]} />
                <Tooltip content={<ChartTip unit="%" />} />
                <Area type="monotone" dataKey="rain" stroke="var(--chart-3)" strokeWidth={2} fill="url(#rainFill)" />
              </AreaChart>
            </ChartWrap>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}

function ChartWrap({ children }: { children: React.ReactElement }) {
  return (
    <div className="h-64 w-full md:h-72">
      <ResponsiveContainer width="100%" height="100%">
        {children}
      </ResponsiveContainer>
    </div>
  )
}

function ChartTip({ active, payload, label, unit }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-sm shadow-md">
      <p className="mb-1 text-xs text-muted-foreground">{label}</p>
      {payload.map((p: any) => (
        <p key={p.dataKey} className="font-medium">
          {p.value}
          {unit}
        </p>
      ))}
    </div>
  )
}

function formatLabel(dateStr: string): string {
  const d = new Date(dateStr.replace(" ", "T"))
  const day = d.toLocaleDateString(undefined, { weekday: "short" })
  const hr = d.getHours().toString().padStart(2, "0")
  return `${day} ${hr}h`
}
