import { buildFacts, type AskContext } from '@/lib/ask'

/**
 * Optional local model (Ollama, LM Studio, llama.cpp — anything that speaks the
 * OpenAI chat-completions API). Answers are grounded in `buildFacts`; when the
 * model is unreachable or steps outside the facts we fall back to the scripted
 * engine instead of surfacing an error.
 */

export type LlmConfig = {
  baseUrl: string
  model: string
  apiKey?: string
  timeoutMs: number
}

export const OFF_TOPIC = 'OFF_TOPIC'

export function llmConfig(): LlmConfig | null {
  const baseUrl = process.env.LLM_BASE_URL?.trim()
  const model = process.env.LLM_MODEL?.trim()
  if (!baseUrl || !model) return null

  return {
    baseUrl: baseUrl.replace(/\/+$/, ''),
    model,
    apiKey: process.env.LLM_API_KEY?.trim() || undefined,
    timeoutMs: Number(process.env.LLM_TIMEOUT_MS ?? 8000),
  }
}

export function buildMessages(
  question: string,
  ctx: AskContext,
): { role: 'system' | 'user'; content: string }[] {
  const system = [
    `You are the terminal on ${ctx.name}'s portfolio site.`,
    'Answer ONLY with facts listed under FACTS. Never invent employers, dates, numbers, links or opinions.',
    `If FACTS do not contain the answer, reply with exactly ${OFF_TOPIC} and nothing else.`,
    'Two sentences maximum, terminal tone, plain text, no markdown, no emoji.',
    'Prefer the paths already present in FACTS (for example /projects) when pointing somewhere.',
  ].join(' ')

  return [
    { role: 'system', content: system },
    { role: 'user', content: `FACTS:\n${buildFacts(ctx)}\n\nQUESTION: ${question}` },
  ]
}

/** Normalises a model reply; null means "do not show this, use the witty line". */
export function coerceReply(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const reply = raw
    .replace(/\s+/g, ' ')
    .replace(/^["'`]+|["'`]+$/g, '')
    .trim()

  if (!reply) return null
  if (reply.toUpperCase().includes(OFF_TOPIC)) return null
  return reply
}

export async function askLocalModel(
  question: string,
  ctx: AskContext,
  config: LlmConfig,
): Promise<string | null> {
  try {
    const response = await fetch(`${config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {}),
      },
      body: JSON.stringify({
        model: config.model,
        messages: buildMessages(question, ctx),
        temperature: 0.2,
        max_tokens: 240,
        stream: false,
      }),
      signal: AbortSignal.timeout(config.timeoutMs),
    })

    if (!response.ok) return null

    const data = (await response.json()) as {
      choices?: { message?: { content?: unknown } }[]
    }
    return coerceReply(data.choices?.[0]?.message?.content)
  } catch {
    return null
  }
}
