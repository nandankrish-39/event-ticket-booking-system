import { useState } from 'react'
import {
  ShieldCheck, Plus, Pencil, Trash2, Ticket,
  CalendarDays, Layers, IndianRupee, X, RefreshCw
} from 'lucide-react'
import { api } from './api'

const emptyEvent = {
  event_code: '',
  name: '',
  venue: '',
  category: '',
  date_time: '',
  ticket_price: '',
  seats_available: ''
}

const money = value => Number(value).toLocaleString('en-IN', {
  style: 'currency',
  currency: 'INR'
})

function localDate(value) {
  const date = new Date(value)
  return new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  ).toISOString().slice(0, 16)
}

export default function AdminDashboard({ events, token, onChanged }) {
  const [action, setAction] = useState(null)
  const [form, setForm] = useState({ ...emptyEvent })
  const [seats, setSeats] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const totalSeats = events.reduce(
    (sum, event) => sum + event.seats_available, 0
  )

  const ticketValue = events.reduce(
    (sum, event) => sum + event.ticket_price * event.seats_available, 0
  )

  function open(mode, event = null) {
    setError('')
    setMessage('')
    setSeats('')
    setAction({ mode, event })

    setForm(event ? {
      event_code: event.event_code,
      name: event.name,
      venue: event.venue,
      category: event.category,
      date_time: localDate(event.date_time),
      ticket_price: event.ticket_price,
      seats_available: event.seats_available
    } : { ...emptyEvent })
  }

  async function submit(e) {
    e.preventDefault()

    if (busy || !action) return

    setBusy(true)
    setError('')

    try {
      const { mode, event } = action

      if (mode === 'create' || mode === 'edit') {
        const body = {
          ...form,
          event_code: form.event_code.trim().toUpperCase(),
          name: form.name.trim(),
          venue: form.venue.trim(),
          category: form.category.trim(),
          date_time: new Date(form.date_time).toISOString(),
          ticket_price: Number(form.ticket_price),
          seats_available: Number(form.seats_available)
        }

        await api(
          mode === 'create' ? '/events' : `/events/${event.id}`,
          {
            token,
            method: mode === 'create' ? 'POST' : 'PUT',
            body
          }
        )

        setMessage(mode === 'create'
          ? 'Event created successfully.'
          : 'Event updated successfully.')
      }

      if (mode === 'seats') {
        await api(`/events/${event.id}/add-seats`, {
          token,
          method: 'POST',
          body: { seats: Number(seats) }
        })

        setMessage('Additional seats added successfully.')
      }

      if (mode === 'delete') {
        await api(`/events/${event.id}`, {
          token,
          method: 'DELETE'
        })

        setMessage('Event deleted successfully.')
      }

      setAction(null)
      onChanged()
    } catch (err) {
      setError(err.message || 'Operation failed.')
    } finally {
      setBusy(false)
    }
  }

  const stats = [
    [CalendarDays, 'Upcoming events', events.length],
    [Ticket, 'Seats in inventory', totalSeats.toLocaleString('en-IN')],
    [IndianRupee, 'Available ticket value', money(ticketValue)],
    [Layers, 'Categories', new Set(events.map(e => e.category)).size]
  ]

  const fields = [
    ['Event code', 'event_code', 'text'],
    ['Event name', 'name', 'text'],
    ['Venue', 'venue', 'text'],
    ['Category', 'category', 'text'],
    ['Date and time', 'date_time', 'datetime-local'],
    ['Ticket price', 'ticket_price', 'number'],
    ['Available seats', 'seats_available', 'number']
  ]

  return (
    <section className="appear py-6">
      <div className="rounded-3xl bg-gradient-to-br from-violet-950 to-indigo-800 p-8 text-white">
        <p className="flex items-center gap-2 text-xs font-bold tracking-widest text-violet-300">
          <ShieldCheck size={19}/> ADMINISTRATION
        </p>
        <h2 className="mt-4 text-3xl font-black sm:text-4xl">
          EVENTIX Control Center
        </h2>
        <p className="mt-3 text-sm text-white/70">
          Manage events, ticket inventory and availability.
        </p>
      </div>

      <div className="my-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([Icon, label, value]) => (
          <article key={label} className="glass rounded-2xl p-5">
            <Icon size={25} className="text-violet-500"/>
            <p className="mt-4 text-xs opacity-60">{label}</p>
            <p className="mt-2 break-words text-2xl font-black">
              {value}
            </p>
          </article>
        ))}
      </div>

      {message && (
        <p role="status" className="mb-5 rounded-xl bg-emerald-500/10 p-4 text-emerald-500">
          {message}
        </p>
      )}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-2xl font-black">Manage events</h3>

        <div className="flex gap-2">
          <button aria-label="Refresh admin events"
            onClick={onChanged} className="glass rounded-xl p-3">
            <RefreshCw size={20}/>
          </button>

          <button onClick={() => open('create')}
            className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 font-bold text-white">
            <Plus size={20}/> New event
          </button>
        </div>
      </div>

      {events.length === 0 && (
        <div className="glass rounded-3xl p-10 text-center">
          <CalendarDays size={40} className="mx-auto mb-4 text-violet-500"/>
          No upcoming events. Create your first event.
        </div>
      )}

      <div className="space-y-3">
        {events.map(event => (
          <article key={event.id}
            className="glass flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">

            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-violet-500">
                {event.event_code}
              </p>
              <h4 className="mt-1 text-lg font-black">
                {event.name}
              </h4>
              <p className="mt-1 text-sm opacity-60">
                {event.venue} - {event.category}
              </p>
              <p className="mt-2 text-sm">
                {money(event.ticket_price)} per ticket
              </p>
              <p className="mt-1 text-sm text-emerald-500">
                {event.seats_available} seats available
              </p>
            </div>

            <div className="flex gap-2">
              <button aria-label={`Edit ${event.name}`}
                onClick={() => open('edit', event)}
                className="rounded-xl bg-violet-500/10 p-3 text-violet-500">
                <Pencil size={19}/>
              </button>

              <button aria-label={`Add seats to ${event.name}`}
                onClick={() => open('seats', event)}
                className="rounded-xl bg-emerald-500/10 p-3 text-emerald-500">
                <Plus size={20}/>
              </button>

              <button aria-label={`Delete ${event.name}`}
                onClick={() => open('delete', event)}
                className="rounded-xl bg-rose-500/10 p-3 text-rose-500">
                <Trash2 size={19}/>
              </button>
            </div>
          </article>
        ))}
      </div>

      {action && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-md">

          <section role="dialog" aria-modal="true"
            aria-label="Event management"
            className="glass my-auto w-full max-w-xl rounded-3xl p-6">

            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-2xl font-black">
                {{
                  create: 'Create a new event',
                  edit: 'Edit event',
                  seats: 'Increase seat availability',
                  delete: 'Delete event?'
                }[action.mode]}
              </h3>

              <button aria-label="Close admin form"
                disabled={busy} onClick={() => setAction(null)}>
                <X size={23}/>
              </button>
            </div>

            <form onSubmit={submit}>
              {(action.mode === 'create' || action.mode === 'edit') && (
                <div className="grid gap-4 sm:grid-cols-2">
                  {fields.map(([label, key, type]) => (
                    <div key={key}>
                      <label htmlFor={`admin-${key}`}
                        className="mb-2 block text-sm font-bold">
                        {label}
                      </label>

                      <input
                        id={`admin-${key}`}
                        type={type}
                        required
                        min={type === 'number' ? 0 : undefined}
                        step={key === 'ticket_price' ? '0.01'
                          : type === 'number' ? '1' : undefined}
                        value={form[key]}
                        onChange={e => setForm(previous => ({
                          ...previous,
                          [key]: e.target.value
                        }))}
                        className="glass w-full rounded-xl p-3 outline-none focus:ring-2 focus:ring-violet-500"
                      />
                    </div>
                  ))}
                </div>
              )}

              {action.mode === 'seats' && (
                <div>
                  <p className="mb-4 font-bold">{action.event.name}</p>

                  <label htmlFor="additional-seats"
                    className="mb-2 block text-sm font-bold">
                    Seats to add
                  </label>

                  <input id="additional-seats" type="number"
                    min="1" max="1000000" step="1" required
                    value={seats}
                    onChange={e => setSeats(e.target.value)}
                    className="glass w-full rounded-xl p-4"/>
                </div>
              )}

              {action.mode === 'delete' && (
                <div>
                  <p className="font-bold">{action.event.name}</p>
                  <p className="mt-3 text-sm opacity-70">
                    This action cannot be undone. Events with booking
                    history cannot be deleted.
                  </p>
                </div>
              )}

              {error && (
                <p role="alert" className="mt-4 rounded-xl bg-rose-500/10 p-4 text-rose-500">
                  {error}
                </p>
              )}

              <button type="submit" disabled={busy}
                className={`mt-6 w-full rounded-xl p-4 font-bold text-white disabled:opacity-50 ${
                  action.mode === 'delete'
                    ? 'bg-rose-600' : 'bg-violet-600'
                }`}>
                {busy ? 'Processing...' : {
                  create: 'Create event',
                  edit: 'Save changes',
                  seats: 'Confirm add seats',
                  delete: 'Confirm deletion'
                }[action.mode]}
              </button>
            </form>
          </section>
        </div>
      )}
    </section>
  )
}
