import {
  CalendarDays, MapPin, Ticket, ArrowUpRight,
  Music, Trophy, Cpu, Sparkles
} from 'lucide-react'

const themes = {
  concert: {
    gradient: 'linear-gradient(135deg,#21104b,#6d28d9,#0891b2)',
    Icon: Music
  },
  sports: {
    gradient: 'linear-gradient(135deg,#052e16,#059669,#0891b2)',
    Icon: Trophy
  },
  conference: {
    gradient: 'linear-gradient(135deg,#172554,#2563eb,#0891b2)',
    Icon: Cpu
  },
  theatre: {
    gradient: 'linear-gradient(135deg,#500724,#be185d,#ea580c)',
    Icon: Sparkles
  }
}

export default function EventCard({ event, onBook }) {
  const ended = new Date(event.date_time).getTime() <= Date.now()
  const soldOut = event.seats_available <= 0
  const unavailable = ended || soldOut

  const theme = themes[event.category.toLowerCase()] || {
    gradient: 'linear-gradient(135deg,#312e81,#7c3aed,#db2777)',
    Icon: Sparkles
  }

  const Icon = theme.Icon

  const price = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
    minimumFractionDigits: 0
  }).format(event.ticket_price)

  const date = new Date(event.date_time).toLocaleString(
    'en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    }
  )

  return (
    <article
      className="group overflow-hidden rounded-3xl border
      transition-all duration-300 hover:-translate-y-1
      hover:shadow-2xl"
      style={{
        background: 'var(--panel, #171721)',
        color: 'var(--text, #f8fafc)',
        borderColor: 'var(--border, #30303d)'
      }}
    >
      <div
        className="relative flex h-44 items-end overflow-hidden p-5 text-white"
        style={{ background: theme.gradient }}
      >
        <span className="absolute left-4 top-4 rounded-full
          bg-black/30 px-3 py-1 text-xs font-bold
          uppercase tracking-widest backdrop-blur-md">
          {event.category}
        </span>

        <div aria-hidden="true"
          className="absolute -right-12 -top-10 h-64 w-64
          rounded-full border border-white/20"
        />

        <div aria-hidden="true"
          className="absolute right-6 top-8 h-40 w-40
          rounded-full border border-white/20"
        />

        <Icon
          aria-hidden="true"
          size={84}
          strokeWidth={1}
          className="absolute right-8 top-10 text-white/80
          transition-transform duration-500 group-hover:scale-110"
        />

        <p className="relative text-xl font-black tracking-tight">
          LIVE THE<br />MOMENT.
        </p>
      </div>

      <div className="space-y-4 p-5">
        <h2 className="text-xl font-bold tracking-tight">
          {event.name}
        </h2>

        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2">
            <CalendarDays size={17} className="text-violet-400" />
            <span>{date}</span>
          </div>

          <div className="flex items-center gap-2">
            <MapPin size={17} className="text-violet-400" />
            <span>{event.venue}</span>
          </div>

          <div className={`flex items-center gap-2 ${
            soldOut ? 'text-rose-500' : 'text-emerald-500'
          }`}>
            <Ticket size={17} />
            <span>{event.seats_available} seats available</span>
          </div>
        </div>

        <div
          className="flex flex-wrap items-center justify-between gap-3 border-t pt-4"
          style={{ borderColor: 'var(--border, #30303d)' }}
        >
          <div>
            <p className="text-xs opacity-60">Per ticket</p>
            <p className="text-2xl font-black">{price}</p>
          </div>

          <button
            type="button"
            disabled={unavailable}
            onClick={() => onBook(event)}
            className="flex items-center gap-2 rounded-xl
            bg-violet-600 px-4 py-3 text-sm font-bold
            text-white transition-all duration-200
            hover:bg-violet-500 active:scale-95
            focus-visible:outline-2 focus-visible:outline-violet-400
            disabled:cursor-not-allowed disabled:opacity-40"
          >
            {ended ? 'Event ended' : soldOut ? 'Sold out' : 'Book now'}
            {!unavailable && <ArrowUpRight size={16} />}
          </button>
        </div>
      </div>
    </article>
  )
}
