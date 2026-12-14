// @vitest-environment node
import { NextRequest } from 'next/server'
import { describe, expect, it } from 'vitest'

import { GET } from '@/app/oauth/logout/route'

describe('GET /oauth/logout', () => {
  it('expires the author and state cookies and returns to recommendations', async () => {
    const response = await GET(new NextRequest('http://localhost:3000/oauth/logout'))

    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('http://localhost:3000/recommendations')

    const cookies = response.headers.getSetCookie?.() ?? [response.headers.get('set-cookie') ?? '']
    const joined = cookies.join('\n')
    expect(joined).toMatch(/rec_author=;[^\n]*Max-Age=0/)
    expect(joined).toMatch(/gh_state=;[^\n]*Max-Age=0/)
  })
})
