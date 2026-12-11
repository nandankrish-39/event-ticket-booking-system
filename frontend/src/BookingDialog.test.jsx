import { afterEach, describe, it, expect, vi } from 'vitest'
import {
  render, screen, fireEvent, cleanup, waitFor
} from '@testing-library/react'

import BookingDialog from './BookingDialog'

afterEach(cleanup)

const event = {
  id: 1,
  name: 'Neon Nights',
  venue: 'Bengaluru',
  category: 'concert',
  date_time: '2099-12-26T18:00:00Z',
  ticket_price: 499,
  seats_available: 2
}

function setup(onConfirm = vi.fn().mockResolvedValue(undefined)) {
  render(
    <BookingDialog
      event={event}
      onConfirm={onConfirm}
      onClose={vi.fn()}
    />
  )
  return onConfirm
}

describe('BookingDialog', () => {
  it('displays the selected event', () => {
    setup()
    expect(screen.getByText('Neon Nights')).toBeTruthy()
  })

  it('updates ticket quantity and total price', () => {
    setup()

    fireEvent.click(screen.getByRole('button', {
      name: /increase quantity/i
    }))

    expect(screen.getByTestId('ticket-total').textContent)
      .toMatch(/998/)
  })

  it('prevents quantities below one', () => {
    setup()

    expect(screen.getByRole('button', {
      name: /decrease quantity/i
    }).disabled).toBe(true)
  })

  it('prevents booking more than available seats', () => {
    setup()

    const increase = screen.getByRole('button', {
      name: /increase quantity/i
    })

    fireEvent.click(increase)

    expect(increase.disabled).toBe(true)
  })

  it('submits the selected ticket quantity', async () => {
    const onConfirm = setup()

    fireEvent.click(screen.getByRole('button', {
      name: /increase quantity/i
    }))

    fireEvent.click(screen.getByRole('button', { name: /continue to demo payment/i }))
    fireEvent.click(screen.getByRole('button', {
      name: /confirm booking/i
    }))

    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledWith(2)
    })
  })

  it('displays booking errors', async () => {
    setup(
      vi.fn().mockRejectedValue(
        new Error('Not enough seats available')
      )
    )

    fireEvent.click(screen.getByRole('button', { name: /continue to demo payment/i }))
    fireEvent.click(screen.getByRole('button', {
      name: /confirm booking/i
    }))

    expect(await screen.findByRole('alert'))
      .toHaveProperty(
        'textContent', 'Not enough seats available'
      )
  })
})

// Demo checkout must never create a reservation before explicit confirmation.
it('opens demo payment without booking and supports fictional card details', () => {
  const onConfirm = setup()
  fireEvent.click(screen.getByRole('button', { name: /continue to demo payment/i }))
  expect(onConfirm).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('radio', { name: /card/i }))
  expect(screen.getByRole('textbox', { name: 'Sample card' }).readOnly).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: /back to tickets/i }))
  expect(screen.getByRole('button', { name: /increase quantity/i })).toBeTruthy()
  expect(onConfirm).not.toHaveBeenCalled()
})

it('prevents duplicate submission while a booking is pending', () => {
  const onConfirm = setup(vi.fn(() => new Promise(() => {})))
  fireEvent.click(screen.getByRole('button', { name: /continue to demo payment/i }))
  const submit = screen.getByRole('button', { name: /confirm booking/i })
  fireEvent.click(submit)
  fireEvent.click(submit)
  expect(onConfirm).toHaveBeenCalledTimes(1)
  expect(submit.disabled).toBe(true)
})
