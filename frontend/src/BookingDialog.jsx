import { useState } from 'react'
import { Ticket, X, Plus, Minus, MapPin, ArrowRight, ShieldCheck } from 'lucide-react'

const money = value => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2
}).format(value)

export default function BookingDialog({ event, onConfirm, onClose }) {
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const unavailable = event.seats_available < 1 ||
    new Date(event.date_time).getTime() <= Date.now()

  const total = Math.round(event.ticket_price * 100) * quantity / 100

  async function confirm() {
    if (loading || unavailable || quantity > event.seats_available) return

    setLoading(true)
    setError('')

    try {
      await onConfirm(quantity)
    } catch (err) {
      setError(err.message || 'Booking failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-md">
      <section role="dialog" aria-modal="true" aria-label="Ticket checkout"
        className="appear glass my-auto w-full max-w-lg rounded-[32px] p-6 shadow-2xl">

        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold tracking-widest text-violet-500">
              YOUR EXPERIENCE
            </p>
            <h2 className="mt-2 text-2xl font-black">
              Reserve your tickets
            </h2>
          </div>
          <button aria-label="Close checkout" disabled={loading}
            onClick={onClose} className="glass rounded-xl p-3">
            <X size={20}/>
          </button>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-violet-950 to-indigo-800 p-6 text-white">
          <Ticket size={100} strokeWidth={0.7}
            className="absolute -right-3 top-0 rotate-12 text-white/15"/>

          <p className="text-xs font-bold uppercase text-violet-300">
            {event.category}
          </p>

          <h3 className="relative mt-3 text-xl font-black">
            {event.name}
          </h3>

          <p className="mt-3 flex items-center gap-2 text-sm">
            <MapPin size={16}/> {event.venue}
          </p>

          <p className="mt-2 text-sm text-white/70">
            {new Date(event.date_time).toLocaleString('en-IN')}
          </p>

          <p className="mt-4 text-sm text-emerald-300">
            {event.seats_available} seats available
          </p>
        </div>

        <div className="my-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h4 className="font-bold">General admission</h4>
            <p className="text-sm opacity-60">
              {money(event.ticket_price)} per ticket
            </p>
          </div>

          <div className="flex items-center gap-4">
            <button aria-label="Decrease quantity"
              disabled={quantity <= 1 || loading}
              onClick={() => setQuantity(q => q - 1)}
              className="glass rounded-xl p-3 disabled:opacity-30">
              <Minus size={18}/>
            </button>

            <span className="text-xl font-black">{quantity}</span>

            <button aria-label="Increase quantity"
              disabled={quantity >= event.seats_available || loading || unavailable}
              onClick={() => setQuantity(q => q + 1)}
              className="glass rounded-xl p-3 disabled:opacity-30">
              <Plus size={18}/>
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-violet-500/10 p-5">
          <p className="text-sm opacity-60">
            {quantity} x {money(event.ticket_price)}
          </p>

          <div className="mt-3 flex items-center justify-between">
            <span className="font-bold">Total amount</span>
            <span data-testid="ticket-total"
              className="text-3xl font-black text-violet-500">
              {money(total)}
            </span>
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-rose-500/10 p-4 text-sm text-rose-500">
            {error}
          </p>
        )}

        <button
          disabled={loading || unavailable || quantity > event.seats_available}
          onClick={confirm}
          className="mt-6 flex w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 p-4 font-bold text-white transition-all hover:brightness-110 disabled:opacity-40">
          {loading ? 'Reserving tickets...' : 'Confirm booking'}
          <ArrowRight size={20}/>
        </button>

        <p className="mt-5 flex items-center justify-center gap-2 text-xs opacity-60">
          <ShieldCheck size={17} className="text-emerald-500"/>
          Secure reservation - No online payment
        </p>
      </section>
    </div>
  )
}
