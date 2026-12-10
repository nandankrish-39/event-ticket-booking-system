import { afterEach, it, expect, vi } from 'vitest'
import {
  render, screen, fireEvent, cleanup
} from '@testing-library/react'
import App from './App'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  localStorage.clear()
})

it('displays and cancels a customer booking', async () => {
  let status = 'confirmed'

  const fetchMock = vi.fn(async (url, options) => {
    let data

    if (url === '/api/auth/login') {
      data = {
        access_token: 'test-token',
        role: 'user'
      }
    } else if (url === '/api/events') {
      data = []
    } else if (url === '/api/bookings/me') {
      data = [{
        id: 1,
        event_id: 1,
        event_name: 'Neon Nights',
        venue: 'Bengaluru',
        event_date: '2099-12-26T18:00:00Z',
        tickets: 2,
        total_price: 998,
        booked_at: '2026-12-11T10:00:00Z',
        status
      }]
    } else if (url === '/api/bookings/1/cancel') {
      expect(options.method).toBe('POST')
      expect(options.headers.Authorization)
        .toBe('Bearer test-token')

      status = 'cancelled'
      data = { id: 1, status }
    } else {
      throw new Error('Unexpected API request')
    }

    return {
      ok: true,
      status: 200,
      json: async () => data
    }
  })

  vi.stubGlobal('fetch', fetchMock)

  render(<App />)

  fireEvent.click(screen.getByRole('button', {
    name: /^sign in$/i
  }))

  fireEvent.change(
    screen.getByLabelText(/email address/i),
    { target: { value: 'user@example.com' } }
  )

  fireEvent.change(
    screen.getByLabelText(/^password$/i),
    { target: { value: 'SecurePass123!' } }
  )

  fireEvent.click(screen.getByRole('button', {
    name: /sign in to eventix/i
  }))

  fireEvent.click(await screen.findByRole('button', {
    name: /my bookings/i
  }))

  expect(await screen.findByText('Neon Nights'))
    .toBeTruthy()

  fireEvent.click(screen.getByRole('button', {
    name: /^cancel booking$/i
  }))

  fireEvent.click(screen.getByRole('button', {
    name: /confirm cancellation/i
  }))

  expect(await screen.findByText(/^cancelled$/i))
    .toBeTruthy()
})
