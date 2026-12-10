import { afterEach, it, expect, vi } from 'vitest'
import {
  render, screen, fireEvent, cleanup, waitFor
} from '@testing-library/react'
import App from './App'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  localStorage.clear()
})

async function login(role) {
  let events = []

  const fetchMock = vi.fn(async (url, options) => {
    let data
    const method = options?.method || 'GET'
    const body = options?.body
      ? JSON.parse(options.body) : null

    if (url === '/api/auth/login') {
      data = {
        access_token: 'test-token',
        role
      }
    } else if (url === '/api/events' && method === 'GET') {
      data = events.map(event => ({ ...event }))
    } else if (url === '/api/events' && method === 'POST') {
      expect(options.headers.Authorization)
        .toBe('Bearer test-token')

      data = { id: 1, ...body }
      events.push(data)
    } else if (url === '/api/events/1' && method === 'PUT') {
      events[0] = { id: 1, ...body }
      data = events[0]
    } else if (url === '/api/events/1/add-seats') {
      expect(method).toBe('POST')
      expect(body.seats).toBe(50)

      events[0].seats_available += body.seats
      data = events[0]
    } else if (url === '/api/events/1' && method === 'DELETE') {
      events = []
      return { ok: true, status: 204 }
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

  await screen.findByText('Upcoming events')

  return fetchMock
}

it('allows administrators to manage events', async () => {
  await login('admin')

  fireEvent.click(screen.getByRole('button', {
    name: /admin dashboard/i
  }))

  fireEvent.click(screen.getByRole('button', {
    name: /new event/i
  }))

  const fields = [
    ['Event code', 'EVT100'],
    ['Event name', 'Future Festival'],
    ['Venue', 'Bengaluru'],
    ['Category', 'concert'],
    ['Date and time', '2099-12-26T18:00'],
    ['Ticket price', '499'],
    ['Available seats', '100']
  ]

  for (const [label, value] of fields) {
    fireEvent.change(screen.getByLabelText(label), {
      target: { value }
    })
  }

  fireEvent.click(screen.getByRole('button', {
    name: /^create event$/i
  }))

  expect(await screen.findByText('Future Festival'))
    .toBeTruthy()

  fireEvent.click(screen.getByRole('button', {
    name: /edit future festival/i
  }))

  fireEvent.change(screen.getByLabelText('Event name'), {
    target: { value: 'Future Festival 2' }
  })

  fireEvent.click(screen.getByRole('button', {
    name: /save changes/i
  }))

  expect(await screen.findByText('Future Festival 2'))
    .toBeTruthy()

  fireEvent.click(screen.getByRole('button', {
    name: /add seats to future festival 2/i
  }))

  fireEvent.change(screen.getByLabelText('Seats to add'), {
    target: { value: '50' }
  })

  fireEvent.click(screen.getByRole('button', {
    name: /confirm add seats/i
  }))

  expect(await screen.findByText(/150 seats available/i))
    .toBeTruthy()

  fireEvent.click(screen.getByRole('button', {
    name: /delete future festival 2/i
  }))

  fireEvent.click(screen.getByRole('button', {
    name: /confirm deletion/i
  }))

  await waitFor(() => {
    expect(screen.queryByText('Future Festival 2'))
      .toBeNull()
  })
})

it('hides admin controls from regular customers', async () => {
  await login('user')

  expect(screen.queryByRole('button', {
    name: /admin dashboard/i
  })).toBeNull()
})
