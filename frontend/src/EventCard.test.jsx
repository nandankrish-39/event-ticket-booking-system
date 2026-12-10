import { afterEach, describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import EventCard from './EventCard'

afterEach(cleanup)

const event = {
  id: 1,
  event_code: 'EVT001',
  name: 'Neon Nights',
  venue: 'Bengaluru',
  category: 'concert',
  date_time: '2099-12-26T18:00:00Z',
  ticket_price: 499,
  seats_available: 85
}

describe('EventCard', () => {
  it('displays event information', () => {
    render(<EventCard event={event} onBook={vi.fn()} />)

    expect(screen.getByText('Neon Nights')).toBeTruthy()
    expect(screen.getByText(/Bengaluru/)).toBeTruthy()
    expect(screen.getByText(/₹\s*499/)).toBeTruthy()
    expect(screen.getByText(/85 seats available/i)).toBeTruthy()
  })

  it('allows booking available tickets', () => {
    const onBook = vi.fn()
    render(<EventCard event={event} onBook={onBook} />)

    fireEvent.click(
      screen.getByRole('button', { name: /book now/i })
    )

    expect(onBook).toHaveBeenCalledWith(event)
  })

  it('disables booking when sold out', () => {
    render(
      <EventCard
        event={{ ...event, seats_available: 0 }}
        onBook={vi.fn()}
      />
    )

    expect(
      screen.getByRole('button', { name: /sold out/i }).disabled
    ).toBe(true)
  })

  it('disables booking for past events', () => {
    render(
      <EventCard
        event={{
          ...event,
          date_time: '2000-01-01T10:00:00Z'
        }}
        onBook={vi.fn()}
      />
    )

    expect(
      screen.getByRole('button', { name: /event ended/i }).disabled
    ).toBe(true)
  })
})
