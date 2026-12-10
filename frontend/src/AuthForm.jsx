import { useState } from 'react'
import {
  Ticket, Mail, Lock, Eye, EyeOff,
  ArrowRight, ShieldCheck, LoaderCircle
} from 'lucide-react'

export default function AuthForm({ onAuth }) {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const isLogin = mode === 'login'

  function switchMode(next) {
    setMode(next)
    setPassword('')
    setError('')
    setVisible(false)
  }

  async function submit(e) {
    e.preventDefault()
    if (loading) return

    setLoading(true)
    setError('')

    try {
      await onAuth(mode, {
        email: email.trim(),
        password
      })
    } catch (err) {
      setError(err.message || 'Authentication failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="appear glass mx-auto w-full
      max-w-md rounded-[32px] p-6 sm:p-9">

      <div className="mb-7 text-center">
        <div className="mx-auto mb-5 flex h-24 w-24
          items-center justify-center rounded-3xl
          bg-violet-600/15">
          <Ticket size={54} strokeWidth={1.4}
            className="float-animation text-violet-500"/>
        </div>

        <h2 className="text-3xl font-black tracking-tight">
          {isLogin ? 'Welcome back.' : 'Join EVENTIX.'}
        </h2>

        <p className="mt-3 text-sm opacity-60">
          Extraordinary experiences await.
        </p>
      </div>

      <div className="mb-6 flex gap-1 rounded-xl
        bg-violet-500/10 p-1">

        <button type="button"
          disabled={loading}
          aria-pressed={isLogin}
          onClick={() => switchMode('login')}
          className={`flex-1 rounded-lg p-3 text-sm
          font-bold transition-all ${
            isLogin ? 'bg-violet-600 text-white' : 'opacity-70'
          }`}>
          Sign in
        </button>

        <button type="button"
          disabled={loading}
          aria-pressed={!isLogin}
          onClick={() => switchMode('register')}
          className={`flex-1 rounded-lg p-3 text-sm
          font-bold transition-all ${
            !isLogin ? 'bg-violet-600 text-white' : 'opacity-70'
          }`}>
          Create account
        </button>
      </div>

      <form onSubmit={submit} className="space-y-5">

        <div>
          <label htmlFor="auth-email"
            className="mb-2 block text-sm font-medium">
            Email address
          </label>

          <div className="glass flex items-center gap-3
            rounded-xl px-4 focus-within:ring-2
            focus-within:ring-violet-500">

            <Mail size={19} className="text-violet-500"/>

            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              disabled={loading}
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full bg-transparent py-4
              text-sm outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="auth-password"
            className="mb-2 block text-sm font-medium">
            Password
          </label>

          <div className="glass flex items-center gap-3
            rounded-xl px-4 focus-within:ring-2
            focus-within:ring-violet-500">

            <Lock size={19} className="text-violet-500"/>

            <input
              id="auth-password"
              type={visible ? 'text' : 'password'}
              autoComplete={isLogin
                ? 'current-password' : 'new-password'}
              required
              minLength={8}
              maxLength={128}
              disabled={loading}
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="min-w-0 flex-1 bg-transparent
              py-4 text-sm outline-none"
            />

            <button
              type="button"
              aria-label={visible
                ? 'Hide password' : 'Show password'}
              onClick={() => setVisible(v => !v)}
              className="p-2 opacity-60 hover:opacity-100">
              {visible
                ? <EyeOff size={19}/>
                : <Eye size={19}/>}
            </button>
          </div>
        </div>

        {error && (
          <p role="alert"
            className="rounded-xl border border-rose-500/30
            bg-rose-500/10 p-3 text-sm text-rose-500">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center
          gap-3 rounded-xl bg-gradient-to-r
          from-violet-600 to-indigo-600 p-4
          font-bold text-white transition-all
          hover:brightness-110 active:scale-[0.98]
          disabled:opacity-50">

          {loading ? (
            <>
              <LoaderCircle size={20} className="animate-spin"/>
              Please wait...
            </>
          ) : (
            <>
              {isLogin
                ? 'Sign in to EVENTIX'
                : 'Register with EVENTIX'}
              <ArrowRight size={19}/>
            </>
          )}
        </button>
      </form>

      <div className="mt-6 flex items-center justify-center
        gap-2 text-xs opacity-60">
        <ShieldCheck size={16} className="text-emerald-500"/>
        Secure authentication
      </div>
    </section>
  )
}
