"use client"

import { useEffect, useRef, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { MessageCircle, Send, Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"

interface Message {
  role: "user" | "bot"
  text: string
}

export function Chatbot({ context }: { context: any }) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "bot",
      text: "Hi! I'm your weather assistant. Ask me things like 'Will it rain tomorrow?' or 'What should I wear?'",
    },
  ])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" })
  }, [messages])

  async function send() {
    const msg = input.trim()
    if (!msg || loading) return
    setInput("")
    setMessages((m) => [...m, { role: "user", text: msg }])
    setLoading(true)
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg, context }),
      })
      const data = await res.json()
      setMessages((m) => [...m, { role: "bot", text: data.reply ?? "..." }])
    } catch {
      setMessages((m) => [...m, { role: "bot", text: "Sorry, something went wrong." }])
    } finally {
      setLoading(false)
    }
  }

  const examples = ["Will it rain tomorrow?", "What should I wear?", "Best time to go outside?"]

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <MessageCircle className="h-4 w-4 text-primary" />
          AI Weather Assistant
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div
          ref={scrollRef}
          className="flex h-64 flex-col gap-3 overflow-y-auto rounded-lg border border-border/60 bg-background/50 p-3"
        >
          {messages.map((m, i) => (
            <div
              key={i}
              className={cn(
                "flex max-w-[85%] gap-2 rounded-lg px-3 py-2 text-sm leading-relaxed",
                m.role === "user"
                  ? "ml-auto bg-primary text-primary-foreground"
                  : "mr-auto bg-secondary text-secondary-foreground",
              )}
            >
              {m.role === "bot" && <Sparkles className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" />}
              <span>{m.text}</span>
            </div>
          ))}
          {loading && (
            <div className="mr-auto flex gap-1 rounded-lg bg-secondary px-3 py-2">
              <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground" />
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {examples.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setInput(q)}
              className="rounded-full border border-border bg-background px-3 py-1 text-xs text-muted-foreground transition-colors hover:bg-secondary"
            >
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            send()
          }}
          className="flex gap-2"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about the weather..."
            aria-label="Chat input"
            disabled={loading}
          />
          <Button type="submit" size="icon" disabled={loading || !input.trim()} aria-label="Send">
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
