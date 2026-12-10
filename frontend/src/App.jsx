import { useState, useEffect } from 'react'
import {
  Ticket, Moon, Sun, ArrowUpRight,
  Sparkles, CalendarDays, ShieldCheck
} from 'lucide-react'

export default function App() {
  const [theme, setTheme] = useState('dark')

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  return (
    <div className="min-h-screen">
      <header className="glass sticky top-0 z-50">
        <nav className="mx-auto flex max-w-7xl items-center justify-between p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-violet-600 p-2.5 text-white">
              <Ticket size={24}/>
            </div>
            <span className="text-2xl font-black tracking-tighter">
              EVENTIX<span className="text-violet-500">.</span>
            </span>
          </div>

          <button
            aria-label="Toggle theme"
            className="glass rounded-xl p-3"
            onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')}
          >
            {theme === 'dark' ? <Sun size={20}/> : <Moon size={20}/>}
          </button>
        </nav>
      </header>

      <main className="mx-auto max-w-7xl p-5">
        <section className="relative mt-5 overflow-hidden rounded-[32px]
          bg-gradient-to-br from-[#100b29] via-[#361477] to-[#075985]
          px-7 py-16 text-white md:px-16 md:py-28">

          <div className="absolute -right-20 -top-24 h-96 w-96
            rounded-full border border-white/10"/>

          <div className="absolute -right-8 top-10 h-72 w-72
            rounded-full border border-white/10"/>

          <Ticket size={220} strokeWidth={0.6}
            className="float-animation absolute right-10 top-16
            hidden text-white/20 md:block"/>

          <div className="appear relative max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full
              border border-white/20 bg-white/10 px-4 py-2 text-xs
              font-semibold tracking-widest">
              <Sparkles size={15}/>
              YOUR NEXT EXPERIENCE
            </span>

            <h1 className="mt-7 text-5xl font-black leading-tight
              tracking-tighter md:text-7xl">
              Life happens.<br/>
              <span className="text-violet-300">Be there.</span>
            </h1>

            <p className="mt-5 max-w-lg leading-relaxed text-white/70">
              Discover unforgettable experiences, extraordinary
              performances and moments that bring us together.
            </p>

            <a href="#discover"
              className="mt-8 inline-flex items-center gap-3 rounded-2xl
              bg-white px-6 py-4 font-bold text-violet-950">
              Explore EVENTIX <ArrowUpRight size={20}/>
            </a>
          </div>
        </section>

        <section id="discover" className="py-12">
          <p className="text-sm font-bold tracking-widest text-violet-500">
            DISCOVER MORE
          </p>

          <h2 className="mt-2 text-3xl font-black tracking-tight">
            Experiences beyond ordinary.
          </h2>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {[
              [CalendarDays, 'Discover', 'Explore upcoming events.'],
              [Ticket, 'Book', 'Reserve your next experience.'],
              [ShieldCheck, 'Experience', 'Secure and simple ticket booking.']
            ].map(([Icon, title, description]) => (
              <article key={title}
                className="glass rounded-3xl p-6 transition-all
                duration-300 hover:-translate-y-1">
                <Icon size={30} className="text-violet-500"/>
                <h3 className="mt-4 text-xl font-bold">{title}</h3>
                <p className="mt-2 text-sm opacity-70">{description}</p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-violet-500/10 p-6
        text-center text-sm opacity-60">
        EVENTIX — Discover. Book. Experience.
      </footer>
    </div>
  )
}
