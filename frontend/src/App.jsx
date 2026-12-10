import { useState, useEffect } from 'react'
import {
  Ticket, Moon, Sun, ArrowUpRight, Sparkles,
  LogOut, UserCircle, Search, CalendarDays,
  RefreshCw, ShieldCheck, X, LoaderCircle
} from 'lucide-react'

import AuthForm from './AuthForm'
import EventCard from './EventCard'
import BookingDialog from './BookingDialog'
import MyBookings from './MyBookings'
import AdminDashboard from './AdminDashboard'
import AdvancedFilters, { emptyFilters } from './AdvancedFilters'
import { api } from './api'

export default function App() {
  const [theme, setTheme] = useState(
    () => localStorage.getItem('eventix-theme') || 'dark'
  )

  const [session, setSession] = useState(null)
  const [authOpen, setAuthOpen] = useState(false)
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({ ...emptyFilters })
  const [advancedQuery, setAdvancedQuery] = useState('')
  const [advancedResults, setAdvancedResults] = useState(null)
  const [filterLoading, setFilterLoading] = useState(false)
  const [filterError, setFilterError] = useState('')
  const [category, setCategory] = useState('all')
  const [selected, setSelected] = useState(null)
  const [showBookings, setShowBookings] = useState(false)
  const [showAdmin, setShowAdmin] = useState(false)
  const [confirmation, setConfirmation] = useState(null)
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('eventix-theme', theme)
  }, [theme])

  useEffect(() => {
    if (!session) return

    let active = true
    setLoading(true)
    setError('')

    api('/events', { token: session.access_token })
      .then(data => {
        if (active) setEvents(data)
      })
      .catch(err => {
        if (!active) return

        setError(err.message)

        if (err.status === 401) {
          setSession(null)
          setEvents([])
          setSelected(null)
          setAuthOpen(true)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [session, refresh])

  useEffect(() => {
    if (!session || !advancedQuery) return

    let active = true
    setFilterLoading(true)
    setFilterError('')

    api(`/events/search?${advancedQuery}`, {
      token: session.access_token
    })
      .then(data => {
        if (active) setAdvancedResults(data)
      })
      .catch(err => {
        if (active) {
          setAdvancedResults([])
          setFilterError(err.message)
        }
      })
      .finally(() => {
        if (active) setFilterLoading(false)
      })

    return () => { active = false }
  }, [session, advancedQuery, refresh])

  function applyFilters(query) {
    setSearch('')
    setCategory('all')
    setFilterError('')

    if (query === advancedQuery && query) {
      setRefresh(r => r + 1)
      return
    }

    setAdvancedResults(null)
    setFilterLoading(Boolean(query))
    setAdvancedQuery(query)
  }

  function clearFilters() {
    setFilters({ ...emptyFilters })
    setAdvancedQuery('')
    setAdvancedResults(null)
    setFilterLoading(false)
    setFilterError('')
    setSearch('')
    setCategory('all')
  }

  async function authenticate(mode, credentials) {
    if (mode === 'register') {
      await api('/auth/register', {
        method: 'POST',
        body: credentials
      })
    }

    const result = await api('/auth/login', {
      method: 'POST',
      body: credentials
    })

    clearFilters()
    setSession({ ...result, email: credentials.email })
    setAuthOpen(false)
    setError('')
  }

  async function confirmBooking(quantity) {
    const result = await api(`/events/${selected.id}/book`, {
      method: 'POST',
      token: session.access_token,
      body: { tickets: quantity }
    })

    setConfirmation({
      name: selected.name,
      quantity,
      id: result.id
    })

    setSelected(null)
    setRefresh(r => r + 1)
  }

  function logout() {
    clearFilters()
    setShowAdmin(false)
    setShowBookings(false)
    setConfirmation(null)
    setSession(null)
    setEvents([])
    setSelected(null)
    setError('')
    setAuthOpen(false)
    setLoading(false)
  }

  const visibleEvents = advancedQuery
    ? (advancedResults ?? [])
    : events

  const filteredEvents = visibleEvents.filter(event => {
    const query = search.trim().toLowerCase()

    const matchesSearch = [
      event.name, event.venue, event.category
    ].some(value => value.toLowerCase().includes(query))

    const matchesCategory =
      category === 'all' ||
      event.category.toLowerCase() === category

    return matchesSearch && matchesCategory
  })

  return (
    <div className="min-h-screen">
      <header className="glass sticky top-0 z-50">
        <nav className="mx-auto flex max-w-7xl flex-wrap
          items-center justify-between gap-3 p-4 sm:p-5">

          <a href="#" className="flex items-center gap-3">
            <div className="rounded-xl bg-violet-600
              p-2.5 text-white">
              <Ticket size={24}/>
            </div>

            <span className="text-2xl font-black tracking-tighter">
              EVENTIX<span className="text-violet-500">.</span>
            </span>
          </a>

          <div className="flex items-center gap-2">
            <button
              aria-label="Toggle theme"
              className="glass rounded-xl p-3"
              onClick={() => setTheme(t =>
                t === 'dark' ? 'light' : 'dark'
              )}>
              {theme === 'dark'
                ? <Sun size={19}/>
                : <Moon size={19}/>}
            </button>

            {session && (
              <button
                onClick={() => {
                  setShowAdmin(false)
                  setShowBookings(v => !v)
                  setConfirmation(null)
                }}
                className="glass flex items-center gap-2 rounded-xl p-3 text-sm font-bold">
                <Ticket size={18}/>
                {showBookings ? 'Explore events' : 'My Bookings'}
              </button>
            )}

            {session?.role === 'admin' && (
              <button
                onClick={() => {
                  setShowAdmin(v => !v)
                  setShowBookings(false)
                  setConfirmation(null)
                }}
                className="flex items-center gap-2 rounded-xl bg-violet-600 p-3 text-sm font-bold text-white">
                <ShieldCheck size={18}/>
                {showAdmin ? 'Exit admin' : 'Admin Dashboard'}
              </button>
            )}

            {session ? (
              <button onClick={logout}
                className="glass flex items-center gap-2
                rounded-xl p-3 text-sm font-bold">
                <LogOut size={17}/> Logout
              </button>
            ) : !authOpen && (
              <button onClick={() => setAuthOpen(true)}
                className="flex items-center gap-2 rounded-xl
                bg-violet-600 px-4 py-3 text-sm font-bold text-white">
                <UserCircle size={18}/> Sign in
              </button>
            )}
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-7xl p-5">

        {error && (
          <p role="alert" className="my-4 rounded-xl
            bg-rose-500/10 p-4 text-rose-500">
            {error}
          </p>
        )}

        {authOpen && !session ? (
          <div className="py-10">
            <button onClick={() => setAuthOpen(false)}
              className="mx-auto mb-5 flex items-center gap-2
              text-sm opacity-70">
              <X size={18}/> Back to home
            </button>

            <AuthForm onAuth={authenticate}/>
          </div>
        ) : (
          <>
            <section className="relative mt-4 overflow-hidden
              rounded-[32px] bg-gradient-to-br from-[#100b29]
              via-[#361477] to-[#075985] px-7 py-14
              text-white md:px-16 md:py-24">

              <div className="absolute -right-16 -top-20
                h-96 w-96 rounded-full border border-white/10"/>

              <Ticket size={220} strokeWidth={0.6}
                className="float-animation absolute right-12 top-12
                hidden text-white/20 md:block"/>

              <div className="appear relative max-w-2xl">
                <span className="inline-flex items-center gap-2
                  rounded-full bg-white/10 px-4 py-2
                  text-xs font-bold tracking-widest">
                  <Sparkles size={15}/>
                  YOUR NEXT EXPERIENCE
                </span>

                <h1 className="mt-6 text-5xl font-black
                  leading-tight tracking-tighter md:text-7xl">
                  Life happens.<br/>
                  <span className="text-violet-300">
                    Be there.
                  </span>
                </h1>

                <p className="mt-5 max-w-lg text-white/70">
                  Discover unforgettable experiences and
                  make every moment count.
                </p>

                {session ? (
                  <a href="#discover"
                    className="mt-7 inline-flex items-center gap-2
                    rounded-xl bg-white px-6 py-4
                    font-bold text-violet-950">
                    Explore events <ArrowUpRight size={19}/>
                  </a>
                ) : (
                  <button onClick={() => setAuthOpen(true)}
                    className="mt-7 inline-flex items-center gap-2
                    rounded-xl bg-white px-6 py-4
                    font-bold text-violet-950">
                    Get started <ArrowUpRight size={19}/>
                  </button>
                )}
              </div>
            </section>

            {session ? (
              <section id="discover" className="py-10">
                {showAdmin && session.role === 'admin' ? (
                  <AdminDashboard
                    events={events}
                    token={session.access_token}
                    onChanged={() => setRefresh(r => r + 1)}
                  />
                ) : showBookings ? (
                  <MyBookings
                    token={session.access_token}
                    onChanged={() => setRefresh(r => r + 1)}
                  />
                ) : (<>

                <div className="mb-7 flex flex-wrap
                  items-center justify-between gap-4">

                  <div>
                    <p className="text-xs font-bold tracking-widest
                      text-violet-500">
                      DISCOVER EVENTIX
                    </p>
                    <h2 className="mt-2 text-3xl font-black">
                      Upcoming events
                    </h2>
                    <p className="mt-2 text-sm opacity-60">
                      Welcome, {session.email}
                    </p>

                    {session.role === 'admin' && (
                      <p className="mt-2 flex items-center gap-2
                        text-sm text-violet-500">
                        <ShieldCheck size={17}/> Administrator
                      </p>
                    )}
                  </div>

                  <button onClick={() => setRefresh(r => r + 1)}
                    aria-label="Refresh events"
                    className="glass rounded-xl p-3">
                    <RefreshCw size={20}/>
                  </button>
                </div>

                <div className="mb-5 flex flex-col gap-3 sm:flex-row">
                  <div className="glass flex flex-1
                    items-center gap-3 rounded-xl px-4">
                    <Search size={20} className="text-violet-500"/>

                    <input
                      aria-label="Search events"
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                      placeholder="Search events, venues..."
                      className="w-full bg-transparent py-4 outline-none"
                    />
                  </div>

                  <select
                    aria-label="Event category"
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                    className="glass rounded-xl p-4">
                    <option value="all">All categories</option>
                    {[...new Set(events.map(e =>
                      e.category.toLowerCase()
                    ))].map(value => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                </div>

                <AdvancedFilters
                  values={filters}
                  onChange={setFilters}
                  onApply={applyFilters}
                  onClear={clearFilters}
                  active={Boolean(advancedQuery)}
                />

                {filterError && (
                  <p role="alert" className="mb-5 rounded-xl bg-rose-500/10 p-4 text-rose-500">
                    {filterError}
                  </p>
                )}

                {advancedQuery && !filterLoading && !filterError &&
                  advancedResults !== null && (
                    <p className="mb-5 text-sm font-bold text-violet-500">
                      {filteredEvents.length} {filteredEvents.length === 1 ? 'event' : 'events'} found
                    </p>
                )}

                {loading || filterLoading ? (
                  <div className="flex justify-center p-12">
                    <LoaderCircle size={36}
                      className="animate-spin text-violet-500"/>
                  </div>
                ) : filteredEvents.length === 0 ? (
                  <div className="glass rounded-3xl p-12 text-center">
                    <CalendarDays size={44}
                      className="mx-auto mb-4 text-violet-500"/>
                    <h3 className="text-xl font-bold">
                      No events found
                    </h3>
                    <p className="mt-2 text-sm opacity-60">
                      Try another search or check back later.
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-5 sm:grid-cols-2
                    lg:grid-cols-3">
                    {filteredEvents.map(event => (
                      <EventCard key={event.id}
                        event={event}
                        onBook={event => {
                          setConfirmation(null)
                          setSelected(event)
                        }}/>
                    ))}
                  </div>
                )}
              </>)}
              </section>
            ) : (
              <section className="grid gap-4 py-10 md:grid-cols-3">
                {[
                  [CalendarDays, 'Discover', 'Explore upcoming events.'],
                  [Ticket, 'Book', 'Reserve your next experience.'],
                  [ShieldCheck, 'Experience', 'Simple and secure booking.']
                ].map(([Icon, title, description]) => (
                  <article key={title}
                    className="glass rounded-3xl p-6">
                    <Icon size={30} className="text-violet-500"/>
                    <h3 className="mt-4 text-xl font-bold">
                      {title}
                    </h3>
                    <p className="mt-2 text-sm opacity-60">
                      {description}
                    </p>
                  </article>
                ))}
              </section>
            )}
          </>
        )}
      </main>

      {selected && session && (
        <BookingDialog
          key={selected.id}
          event={selected}
          onConfirm={confirmBooking}
          onClose={() => setSelected(null)}
        />
      )}

      {confirmation && session && (
        <section role="status"
          className="glass appear fixed bottom-5 right-5 left-5 z-[90] rounded-2xl border border-emerald-500/30 p-5 shadow-2xl sm:left-auto sm:w-96">

          <div className="flex items-start gap-3">
            <ShieldCheck size={30} className="text-emerald-500"/>

            <div className="flex-1">
              <h3 className="text-lg font-black text-emerald-500">
                Booking confirmed!
              </h3>

              <p className="mt-2 font-bold">
                {confirmation.name}
              </p>

              <p className="mt-1 text-sm opacity-70">
                {confirmation.quantity} ticket(s) reserved successfully.
              </p>

              <p className="mt-2 text-xs opacity-60">
                Booking reference: #{confirmation.id}
              </p>
            </div>

            <button aria-label="Dismiss confirmation"
              onClick={() => setConfirmation(null)}>
              <X size={20}/>
            </button>
          </div>
        </section>
      )}

      <footer className="border-t border-violet-500/10
        p-6 text-center text-sm opacity-60">
        EVENTIX — Discover. Book. Experience.
      </footer>
    </div>
  )
}
