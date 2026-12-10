import { afterEach, describe, it, expect, vi } from 'vitest'
import {
  render, screen, fireEvent,
  cleanup, waitFor
} from '@testing-library/react'
import AuthForm from './AuthForm'

afterEach(cleanup)

describe('AuthForm', () => {
  it('displays login fields', () => {
    render(<AuthForm onAuth={vi.fn()} />)

    expect(screen.getByLabelText(/email address/i)).toBeTruthy()
    expect(screen.getByLabelText(/^password$/i)).toBeTruthy()

    expect(screen.getByRole('button', {
      name: /sign in to eventix/i
    })).toBeTruthy()
  })

  it('supports account registration', () => {
    render(<AuthForm onAuth={vi.fn()} />)

    fireEvent.click(screen.getByRole('button', {
      name: /^create account$/i
    }))

    expect(screen.getByRole('button', {
      name: /register with eventix/i
    })).toBeTruthy()
  })

  it('submits login credentials', async () => {
    const onAuth = vi.fn().mockResolvedValue(undefined)

    render(<AuthForm onAuth={onAuth} />)

    fireEvent.change(
      screen.getByLabelText(/email address/i), {
        target: { value: 'user@example.com' }
      }
    )

    fireEvent.change(
      screen.getByLabelText(/^password$/i), {
        target: { value: 'SecurePass123!' }
      }
    )

    fireEvent.click(screen.getByRole('button', {
      name: /sign in to eventix/i
    }))

    await waitFor(() => {
      expect(onAuth).toHaveBeenCalledWith('login', {
        email: 'user@example.com',
        password: 'SecurePass123!'
      })
    })
  })
})
