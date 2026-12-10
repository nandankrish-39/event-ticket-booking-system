import { useState, useEffect } from 'react'
import {
  Ticket, MapPin, CalendarDays,
  RefreshCw, X, LoaderCircle
} from 'lucide-react'
import { api } from './api'

const money = value => Number(value).toLocaleString('en-IN', {
  style: 'currency',
  currency: 'INR'
})

export default function MyBookings({ token, onChanged }) {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)
  const [busy, setBusy] = useState(false)
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')

    api('/bookings/me', { token })
      .then(data => {
        if (active) setBookings(data)
      })
      .catch(err => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [token, refresh])

  async function cancelBooking() {
    if (busy || !selected) return

    setBusy(true)
    setError('')

    try {
      await api(`/bookings/${selected.id}/cancel`, {
        method: 'POST',
        token
      })

      setSelected(null)
      setRefresh(r => r + 1)
      onChanged()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="appear py-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <p className="text-xs font-bold tracking-widest text-violet-500">
            YOUR EXPERIENCES
          </p>
          <h2 className="mt-2 text-4xl font-black">
            My Bookings
          </h2>
          <p className="mt-2 text-sm opacity-60">
            Manage your tickets and upcoming experiences.
          </p>
        </div>

        <button aria-label="Refresh bookings"
          onClick={() => setRefresh(r => r + 1)}
          className="glass rounded-xl p-3">
          <RefreshCw size={20}/>
        </button>
      </div>

      {error && (
        <p role="alert" className="mb-5 rounded-xl bg-rose-500/10 p-4 text-rose-500">
          {error}
        </p>
      )}

      {loading ? (
        <LoaderCircle size={36}
          className="mx-auto animate-spin text-violet-500"/>
      ) : bookings.length === 0 ? (
        <div className="glass rounded-3xl p-12 text-center">
          <Ticket size={48} className="mx-auto mb-4 text-violet-500"/>
          <h3 className="text-xl font-bold">No bookings yet</h3>
          <p className="mt-2 opacity-60">
            Your reserved tickets will appear here.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {bookings.map(booking => {
            const status = booking.status.toLowerCase()
            const date = new Date(booking.event_date)
            const canCancel = status === 'confirmed' &&
              date.getTime() > Date.now()

            const total = booking.total_price ??
              booking.total_amount ??
              (booking.total_paise != null
                ? booking.total_paise / 100 : null)

            return (
              <article key={booking.id}
                className="glass overflow-hidden rounded-3xl">

                <div className="bg-gradient-to-br from-violet-950 to-indigo-800 p-6 text-white">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold tracking-widest text-violet-300">
                      EVENTIX TICKET
                    </span>
                    <Ticket size={26}/>
                  </div>

                  <h3 className="mt-5 text-2xl font-black">
                    {booking.event_name}
                  </h3>

                  <p className="mt-3 flex items-center gap-2 text-sm text-white/70">
                    <MapPin size={16}/> {booking.venue}
                  </p>

                  <p className="mt-2 flex items-center gap-2 text-sm text-white/70">
                    <CalendarDays size={16}/>
                    {date.toLocaleString('en-IN')}
                  </p>
                </div>

                <div className="border-t-2 border-dashed border-violet-500/30 p-6">
                  <div className="flex items-center justify-between">
                    <span className="text-sm opacity-60">Booking status</span>

                    <span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${
                      status === 'confirmed'
                        ? 'bg-emerald-500/10 text-emerald-500'
                        : 'bg-rose-500/10 text-rose-500'
                    }`}>
                      {status}
                    </span>
                  </div>

                  <div className="my-5 grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs opacity-60">Tickets</p>
                      <p className="text-2xl font-black">
                        {booking.tickets}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs opacity-60">Total amount</p>
                      <p className="text-2xl font-black text-violet-500">
                        {total == null ? 'Unavailable' : money(total)}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl bg-violet-500/10 p-4 text-center">
                    <p className="text-xs opacity-60">BOOKING REFERENCE</p>
                    <p className="mt-2 font-mono text-xl font-bold tracking-widest">
                      EVT-{String(booking.id).padStart(6, '0')}
                    </p>
                  </div>

                  {canCancel && (
                    <button
                      onClick={() => setSelected(booking)}
                      className="mt-5 w-full rounded-xl border border-rose-500/30 p-3 font-bold text-rose-500 hover:bg-rose-500/10">
                      Cancel booking
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-5 backdrop-blur-md">
          <section role="dialog" aria-modal="true"
            aria-label="Cancel reservation"
            className="glass w-full max-w-md rounded-3xl p-6">

            <div className="flex justify-between">
              <h3 className="text-2xl font-black">
                Cancel reservation?
              </h3>

              <button aria-label="Close cancellation"
                disabled={busy}
                onClick={() => setSelected(null)}>
                <X size={22}/>
              </button>
            </div>

            <p className="mt-4 font-bold">{selected.event_name}</p>

            <p className="mt-3 text-sm opacity-70">
              Your reservation will be cancelled and
              the reserved seats will become available again.
            </p>

            {error && (
              <p className="mt-3 text-sm text-rose-500">{error}</p>
            )}

            <button disabled={busy} onClick={cancelBooking}
              className="mt-6 w-full rounded-xl bg-rose-600 p-4 font-bold text-white disabled:opacity-50">
              {busy ? 'Cancelling...' : 'Confirm cancellation'}
            </button>

            <button disabled={busy}
              onClick={() => setSelected(null)}
              className="glass mt-3 w-full rounded-xl p-3">
              Keep my tickets
            </button>
          </section>
        </div>
      )}
    </section>
  )
}
