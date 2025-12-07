import { afterEach, describe, expect, it, vi } from 'vitest'

import { evaluateFlags, fetchFlags, type FeatureFlag } from './featureFlags'

const mockFlag: FeatureFlag = {
  id: 'flag-1',
  key: 'flag-1',
  name: 'Example flag',
  description: null,
  tags: ['beta'],
  type: 'BOOLEAN',
}

const jsonResponse = (body: unknown, status = 200) =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  }) as Response

const mockFetch = (response: Response) => {
  const fetchMock = vi.fn().mockResolvedValue(response)
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('feature flags client', () => {
  it('sends evaluate requests with validated payload', async () => {
    const fetchMock = mockFetch(jsonResponse({ flags: { 'flag-1': true } }))

    const result = await evaluateFlags(
      'development',
      { id: 'user-1', role: 'admin' },
      ['flag-1'],
    )

    expect(result).toEqual({ 'flag-1': true })
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/evaluate',
      expect.objectContaining({
        method: 'POST',
        body: expect.stringContaining('"environment":"development"'),
      }),
    )
  })

  it('fetches available flags and parses schema', async () => {
    const fetchMock = mockFetch(jsonResponse({ data: [mockFlag] }))

    const flags = await fetchFlags()

    expect(flags).toEqual([mockFlag])
    expect(fetchMock).toHaveBeenCalledWith('/api/flags', {
      headers: expect.objectContaining({ 'x-user-id': 'test-app' }),
    })
  })

  it('throws when backend responds with error body', async () => {
    mockFetch(jsonResponse({ error: { message: 'Validation failed' } }, 422))

    await expect(
      evaluateFlags('development', { id: 'user-1' }, ['flag-1']),
    ).rejects.toThrow('Validation failed')
  })
})
