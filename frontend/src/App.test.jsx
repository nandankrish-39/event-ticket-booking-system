import { afterEach, describe, it, expect, vi } from 'vitest'
import {
  render, screen, fireEvent, cleanup
} from '@testing-library/react'
import App from './App'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  sessionStorage.clear()
  localStorage.clear()
})

const sampleEvent = {
  id: 1,
  event_code: 'EVT001',
  name: 'Neon Nights',
  venue: 'Bengaluru',
  category: 'concert',
  date_time: '2099-12-26T18:00:00Z',
  ticket_price: 499,
  seats_available: 85
}

describe('EVENTIX integration', () => {
  it('opens the authentication interface', () => {
    render(<App />)

    fireEvent.click(
      screen.getByRole('button', { name: /^sign in$/i })
    )

    expect(
      screen.getByLabelText(/email address/i)
    ).toBeTruthy()
  })

  it('logs in and loads real events through the API', async () => {
    const fetchMock = vi.fn(async (url) => {
      if (url === '/api/auth/login') {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            access_token: 'test-token',
            token_type: 'bearer',
            role: 'user'
          })
        }
      }

      if (url === '/api/events') {
        return {
          ok: true,
          status: 200,
          json: async () => [sampleEvent]
        }
      }

      throw new Error('Unexpected API request')
    })

    vi.stubGlobal('fetch', fetchMock)

    render(<App />)

    fireEvent.click(
      screen.getByRole('button', { name: /^sign in$/i })
    )

    fireEvent.change(
      screen.getByLabelText(/email address/i),
      { target: { value: 'user@example.com' } }
    )

    fireEvent.change(
      screen.getByLabelText(/^password$/i),
      { target: { value: 'SecurePass123!' } }
    )

    fireEvent.click(
      screen.getByRole('button', {
        name: /sign in to eventix/i
      })
    )

    expect(
      await screen.findByText('Neon Nights')
    ).toBeTruthy()

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/events',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer test-token'
        })
      })
    )
  })
})
