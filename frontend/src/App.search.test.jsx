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

it('filters events using the backend search API', async () => {
  const events = [
    {
      id: 1,
      event_code: 'EVT001',
      name: 'Neon Nights',
      venue: 'Bengaluru',
      category: 'concert',
      date_time: '2099-12-26T18:00:00Z',
      ticket_price: 499,
      seats_available: 100
    },
    {
      id: 2,
      event_code: 'EVT002',
      name: 'Tech Summit',
      venue: 'Mysuru',
      category: 'conference',
      date_time: '2099-12-27T18:00:00Z',
      ticket_price: 999,
      seats_available: 50
    }
  ]

  const fetchMock = vi.fn(async (url, options) => {
    let data

    if (url === '/api/auth/login') {
      data = {
        access_token: 'test-token',
        role: 'user'
      }
    } else if (url === '/api/events') {
      data = events
    } else if (url.startsWith('/api/events/search?')) {
      const query = new URLSearchParams(url.split('?')[1])

      expect(query.get('venue')).toBe('Bengaluru')
      expect(query.get('min_price')).toBe('100')
      expect(query.get('max_price')).toBe('500')
      expect(options.headers.Authorization)
        .toBe('Bearer test-token')

      data = [events[0]]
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

  fireEvent.change(screen.getByLabelText(/email address/i), {
    target: { value: 'user@example.com' }
  })

  fireEvent.change(screen.getByLabelText(/^password$/i), {
    target: { value: 'SecurePass123!' }
  })

  fireEvent.click(screen.getByRole('button', {
    name: /sign in to eventix/i
  }))

  expect(await screen.findByText('Tech Summit')).toBeTruthy()

  fireEvent.click(screen.getByRole('button', {
    name: /advanced filters/i
  }))

  fireEvent.change(screen.getByLabelText('Venue'), {
    target: { value: 'Bengaluru' }
  })

  fireEvent.change(screen.getByLabelText('Minimum price'), {
    target: { value: '100' }
  })

  fireEvent.change(screen.getByLabelText('Maximum price'), {
    target: { value: '500' }
  })

  fireEvent.click(screen.getByRole('button', {
    name: /apply filters/i
  }))

  await screen.findByText('Neon Nights')

  await screen.findByText('1 event found')

  expect(screen.queryByText('Tech Summit')).toBeNull()

  fireEvent.click(screen.getByRole('button', {
    name: /clear filters/i
  }))

  expect(await screen.findByText('Tech Summit')).toBeTruthy()
})
