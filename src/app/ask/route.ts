import { NextResponse } from 'next/server'

import { answerQuestion, cdTarget, classify, isCommand } from '@/lib/ask'
import { askGemini, askGeminiStream, normaliseHistory, type ChatTurn } from '@/lib/ask-gemini'
import { askLocalModel, llmConfig } from '@/lib/ask-llm'
import {
  collectKnowledge,
  renderKnowledge,
  toAskContext,
  type KnowledgeData,
} from '@/lib/knowledge'

// Answers depend on the visitor's question and on live CMS content — never cache.
export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const WINDOW_MS = 60_000
const MAX_PER_WINDOW = 20
const MAX_QUESTION_CHARS = 400
const hits = new Map<string, { count: number; resetAt: number }>()

function rateLimited(key: string): boolean {
  const now = Date.now()
  const entry = hits.get(key)
  if (!entry || entry.resetAt < now) {
    hits.set(key, { count: 1, resetAt: now + WINDOW_MS })
    return false
  }
  entry.count += 1
  return entry.count > MAX_PER_WINDOW
}

function json(data: Record<string, unknown>, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
}

/**
 * Context for the topic gate: a follow-up such as "what database did it use?"
 * inherits the topic of the visitor's previous questions.
 */
function gateText(question: string, history: ChatTurn[]): string {
  const previous = history
    .filter((turn) => turn.role === 'user')
    .slice(-2)
    .map((turn) => turn.content)
    .join(' ')

  return previous ? `${previous} ${question}` : question
}

function inScope(question: string, history: ChatTurn[], data: KnowledgeData): boolean {
  const context = toAskContext(data)
  return (
    Boolean(classify(question, context)) || Boolean(classify(gateText(question, history), context))
  )
}

/** Non-streaming answer: Gemini, then the optional local model, then the scripted engine. */
async function answer(
  question: string,
  data: KnowledgeData,
  history: ChatTurn[],
): Promise<{ reply: string; engine: string }> {
  const context = toAskContext(data)
  const knowledge = renderKnowledge(data, { question: gateText(question, history) })

  const geminiReply = await askGemini(question, knowledge, history)
  if (geminiReply) return { reply: geminiReply, engine: 'gemini' }

  const config = llmConfig()
  if (config) {
    const reply = await askLocalModel(question, context, config)
    if (reply) return { reply, engine: 'local-model' }
  }

  return { reply: answerQuestion(question, context), engine: 'script' }
}

const STREAM_HEADERS = {
  'Cache-Control': 'no-store, no-transform',
  'Content-Type': 'text/event-stream; charset=utf-8',
  'X-Accel-Buffering': 'no',
}

/**
 * Server-sent events for the typing effect. Each message is one `data:` line of
 * JSON: `{ delta }` pieces as they arrive, then `{ done: true, engine }`.
 */
function streamAnswer(question: string, history: ChatTurn[], data: KnowledgeData | null) {
  const encoder = new TextEncoder()

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false
      const send = (payload: Record<string, unknown>) => {
        if (closed) return
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`))
      }
      const fallbackText = 'The terminal lost its connection to the CMS. Try again in a second.'

      try {
        if (!data) {
          send({ delta: fallbackText })
          send({ done: true, engine: 'script' })
          return
        }

        const context = toAskContext(data)

        // Shell commands and off-topic questions are answered by the scripted engine only.
        if (isCommand(question) || !inScope(question, history, data)) {
          const navigate = cdTarget(question, context)
          send({ delta: answerQuestion(question, context) })
          send({ done: true, engine: 'script', ...(navigate ? { navigate } : {}) })
          return
        }

        const knowledge = renderKnowledge(data, { question: gateText(question, history) })
        let streamedAny = false

        const geminiReply = await askGeminiStream(question, knowledge, history, (delta) => {
          streamedAny = true
          send({ delta })
        })

        if (geminiReply) {
          send({ done: true, engine: 'gemini' })
          return
        }

        // Gemini failed. Keep any partial text; otherwise fall back down the chain.
        if (streamedAny) {
          send({ done: true, engine: 'gemini' })
          return
        }

        const fallback = await answer(question, data, history)
        send({ delta: fallback.reply })
        send({ done: true, engine: fallback.engine })
      } catch {
        try {
          send({ delta: fallbackText })
          send({ done: true, engine: 'script' })
        } catch {
          // stream already gone
        }
      } finally {
        closed = true
        try {
          controller.close()
        } catch {
          // already closed
        }
      }
    },
  })

  return new Response(body, { headers: STREAM_HEADERS })
}

export async function POST(request: Request) {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'local'

  if (rateLimited(ip)) {
    return json({ error: 'Slow down a moment, then try again.' }, 429)
  }

  const body = (await request.json().catch(() => null)) as {
    question?: unknown
    history?: unknown
    stream?: unknown
  } | null
  const question = String(body?.question ?? '').trim()

  if (!question) {
    return json({ error: 'Ask something first.' }, 400)
  }
  if (question.length > MAX_QUESTION_CHARS) {
    return json({ error: 'Keep it under 400 characters.' }, 400)
  }

  const history = normaliseHistory(body?.history)

  if (body?.stream === true) {
    const data = await collectKnowledge().catch(() => null)
    return streamAnswer(question, history, data)
  }

  try {
    // One live fetch per request feeds both the scripted engine and the model.
    const data = await collectKnowledge()
    const context = toAskContext(data)

    if (isCommand(question) || !inScope(question, history, data)) {
      const navigate = cdTarget(question, context)
      return json({
        reply: answerQuestion(question, context),
        engine: 'script',
        ...(navigate ? { navigate } : {}),
      })
    }

    return json(await answer(question, data, history))
  } catch {
    return json({ reply: 'The terminal lost its connection to the CMS. Try again in a second.' })
  }
}
