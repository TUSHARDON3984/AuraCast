"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Search, MapPin, Mic, MicOff, Loader2 } from "lucide-react"
import { toast } from "sonner"

export function SearchBar({
  onSearch,
  onLocate,
  loading,
}: {
  onSearch: (city: string) => void
  onLocate: () => void
  loading: boolean
}) {
  const [value, setValue] = useState("")
  const [listening, setListening] = useState(false)
  const recognitionRef = useRef<any>(null)
  const onSearchRef = useRef(onSearch)

  // Keep a stable ref to onSearch so the speech recognition effect only
  // runs once on mount (avoids leaking recognition instances on re-renders).
  useEffect(() => {
    onSearchRef.current = onSearch
  }, [onSearch])

  // Set up Web Speech API once on mount. Cleanup stops any active session.
  useEffect(() => {
    if (typeof window === "undefined") return
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) return
    const rec = new SR()
    rec.lang = "en-US"
    rec.interimResults = false
    rec.maxAlternatives = 1
    rec.onresult = (e: any) => {
      const transcript = e.results[0][0].transcript.replace(/\.$/, "").trim()
      setValue(transcript)
      onSearchRef.current(transcript)
    }
    rec.onerror = () => {
      setListening(false)
      toast.error("Couldn't hear you. Try again.")
    }
    rec.onend = () => setListening(false)
    recognitionRef.current = rec
    return () => {
      try {
        rec.abort?.()
      } catch {}
      recognitionRef.current = null
    }
  }, [])

  function toggleVoice() {
    const rec = recognitionRef.current
    if (!rec) {
      toast.error("Voice search isn't supported in this browser.")
      return
    }
    if (listening) {
      try {
        rec.stop()
      } catch {}
      setListening(false)
      return
    }
    try {
      rec.start()
      setListening(true)
    } catch {
      // start() can throw if already started — reset state.
      setListening(false)
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const q = value.trim()
    if (!q) {
      toast.error("Please enter a city name")
      return
    }
    onSearch(q)
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Search a city (e.g. Tokyo, London, New Delhi)"
          aria-label="Search city"
          autoComplete="off"
          className="pl-9 pr-10"
        />
        <Button
          type="button"
          size="icon"
          variant="ghost"
          onClick={toggleVoice}
          aria-label={listening ? "Stop voice input" : "Start voice input"}
          className="absolute right-1 top-1/2 h-8 w-8 -translate-y-1/2"
        >
          {listening ? <MicOff className="h-4 w-4 text-destructive" /> : <Mic className="h-4 w-4" />}
        </Button>
      </div>
      <div className="flex gap-2">
        <Button type="submit" disabled={!value.trim()} className="flex-1 sm:flex-none">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          Search
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={onLocate}
          disabled={loading}
          aria-label="Use my location"
        >
          <MapPin className="h-4 w-4" />
          <span className="hidden sm:inline">My location</span>
        </Button>
      </div>
    </form>
  )
}
