import { beforeEach, describe, expect, it, vi } from 'vitest'

const sdk = vi.hoisted(() => ({
  generateContent: vi.fn(),
  generateContentStream: vi.fn(),
  keys: [] as string[],
}))

vi.mock('@google/genai', () => ({
  GoogleGenAI: class {
    models = {
      generateContent: sdk.generateContent,
      generateContentStream: sdk.generateContentStream,
    }
    constructor(options: { apiKey: string }) {
      sdk.keys.push(options.apiKey)
    }
  },
}))

import { askGemini, askGeminiStream } from '@/lib/ask-gemini'

const knowledge = 'PORTFOLIO OWNER:\nName: Ada\n\nPROJECTS:\n- Ledger API: Double-entry ledger.'
const config = { apiKey: 'test-key', model: 'gemini-2.5-flash', timeoutMs: 5000, thinkingBudget: 0 }

beforeEach(() => {
  sdk.generateContent.mockReset()
  sdk.generateContentStream.mockReset()
  sdk.keys.length = 0
})

describe('askGemini', () => {
  it('sends the model, grounded contents and the system instruction, then returns the reply', async () => {
    sdk.generateContent.mockResolvedValue({ text: '**Ada** builds a double-entry ledger.' })

    const reply = await askGemini(
      'what does ada build?',
      knowledge,
      [
        { role: 'user', content: 'hi' },
        { role: 'model', content: 'hello' },
      ],
      config,
    )

    expect(reply).toBe('Ada builds a double-entry ledger.')
    expect(sdk.keys).toEqual(['test-key'])

    const params = sdk.generateContent.mock.calls[0][0]
    expect(params.model).toBe('gemini-2.5-flash')
    expect(params.config.systemInstruction).toMatch(/portfolio assistant/)
    expect(params.config.httpOptions.timeout).toBe(5000)
    expect(params.config.thinkingConfig).toEqual({ thinkingBudget: 0 })

    const contents = params.contents
    expect(contents).toHaveLength(3)
    expect(contents[0]).toEqual({ role: 'user', parts: [{ text: 'hi' }] })
    expect(contents[1].role).toBe('model')
    expect(contents[2].parts[0].text).toContain('<portfolio_knowledge>')
    expect(contents[2].parts[0].text).toContain('Ledger API')
    expect(contents[2].parts[0].text).toContain('Visitor question: what does ada build?')
  })

  it('names the owner in the system instruction from the knowledge, not from code', async () => {
    sdk.generateContent.mockResolvedValue({ text: 'Sure.' })
    await askGemini('who is ada?', knowledge, [], config)
    const instruction = sdk.generateContent.mock.calls[0][0].config.systemInstruction
    expect(instruction).toContain("You are Ada's portfolio assistant")
  })

  it('returns null on quota/network errors so the route can fall back', async () => {
    sdk.generateContent.mockRejectedValue(new Error('429 Too Many Requests'))
    await expect(askGemini('who is ada?', knowledge, [], config)).resolves.toBeNull()
  })

  it('returns null when the model returns nothing usable', async () => {
    sdk.generateContent.mockResolvedValue({ text: '   ' })
    await expect(askGemini('who is ada?', knowledge, [], config)).resolves.toBeNull()
  })

  it('never calls the SDK without a config', async () => {
    await expect(askGemini('who is ada?', knowledge, [], null)).resolves.toBeNull()
    expect(sdk.generateContent).not.toHaveBeenCalled()
  })
})

describe('askGeminiStream', () => {
  async function* chunks(...pieces: string[]) {
    for (const piece of pieces) yield { text: piece }
  }

  it('emits deltas as they arrive and returns the full reply', async () => {
    sdk.generateContentStream.mockResolvedValue(chunks('My name', ' is ', '**Abdullah**.'))

    const deltas: string[] = []
    const reply = await askGeminiStream(
      'what is your name?',
      knowledge,
      [],
      (d) => deltas.push(d),
      config,
    )

    expect(deltas).toEqual(['My name', ' is ', 'Abdullah.'])
    expect(reply).toBe('My name is Abdullah.')
    expect(sdk.generateContentStream.mock.calls[0][0].config.thinkingConfig).toEqual({
      thinkingBudget: 0,
    })
  })

  it('keeps what was already streamed when the stream breaks mid-answer', async () => {
    async function* flaky() {
      yield { text: 'My name is ' }
      throw new Error('network reset')
    }
    sdk.generateContentStream.mockResolvedValue(flaky())

    const deltas: string[] = []
    const reply = await askGeminiStream(
      'what is your name?',
      knowledge,
      [],
      (d) => deltas.push(d),
      config,
    )

    expect(deltas).toEqual(['My name is '])
    expect(reply).toBe('My name is')
  })

  it('returns null when nothing usable arrived, so the route can fall back', async () => {
    sdk.generateContentStream.mockRejectedValue(new Error('429 quota'))
    const deltas: string[] = []
    const reply = await askGeminiStream(
      'what is your name?',
      knowledge,
      [],
      (d) => deltas.push(d),
      config,
    )

    expect(reply).toBeNull()
    expect(deltas).toEqual([])
  })

  it('skips empty chunks without emitting them', async () => {
    sdk.generateContentStream.mockResolvedValue(chunks('', 'Ada', ''))
    const deltas: string[] = []
    await askGeminiStream('who is ada?', knowledge, [], (d) => deltas.push(d), config)
    expect(deltas).toEqual(['Ada'])
  })
})
