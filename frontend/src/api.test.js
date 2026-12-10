import { afterEach, describe, it, expect, vi } from 'vitest'
import { api } from './api'

afterEach(() => vi.unstubAllGlobals())

function mockResponse(data, status = 200) {
  const mock = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => data
  })

  vi.stubGlobal('fetch', mock)
  return mock
}

describe('API communication', () => {
  it('retrieves JSON responses', async () => {
    mockResponse([{ id: 1 }])

    expect(await api('/events')).toEqual([{ id: 1 }])
  })

  it('sends authentication and JSON request bodies', async () => {
    const mock = mockResponse({ id: 1 }, 201)

    await api('/events/1/book', {
      method: 'POST',
      token: 'test-token',
      body: { tickets: 2 }
    })

    expect(mock).toHaveBeenCalledWith(
      '/api/events/1/book',
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: 'Bearer test-token',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ tickets: 2 })
      }
    )
  })

  it('handles successful empty responses', async () => {
    mockResponse(null, 204)

    expect(await api('/events/1', {
      method: 'DELETE'
    })).toBeNull()
  })

  it('handles authentication errors', async () => {
    mockResponse({ detail: 'Unauthorized' }, 401)

    await expect(api('/events')).rejects.toMatchObject({
      message: 'Unauthorized',
      status: 401
    })
  })

  it('formats validation errors', async () => {
    mockResponse({
      detail: [
        { msg: 'Invalid ticket quantity' },
        { msg: 'Required field' }
      ]
    }, 422)

    await expect(api('/events')).rejects.toThrow(
      'Invalid ticket quantity. Required field'
    )
  })

  it('handles unspecified server errors', async () => {
    mockResponse({}, 500)

    await expect(api('/events')).rejects.toMatchObject({
      message: 'Something went wrong.',
      status: 500
    })
  })

  it('propagates network failures', async () => {
    vi.stubGlobal('fetch',
      vi.fn().mockRejectedValue(new Error('Network unavailable'))
    )

    await expect(api('/events')).rejects.toThrow(
      'Network unavailable'
    )
  })
})
