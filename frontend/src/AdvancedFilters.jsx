import { useState } from 'react'
import { SlidersHorizontal, Search, RotateCcw } from 'lucide-react'

export const emptyFilters = {
  name: '',
  venue: '',
  category: '',
  start_date: '',
  end_date: '',
  min_price: '',
  max_price: ''
}

export default function AdvancedFilters({
  values, onChange, onApply, onClear, active
}) {
  const [open, setOpen] = useState(active)
  const [error, setError] = useState('')

  const fields = [
    ['Event name', 'name', 'text'],
    ['Venue', 'venue', 'text'],
    ['Category', 'category', 'text'],
    ['From date', 'start_date', 'date'],
    ['To date', 'end_date', 'date'],
    ['Minimum price', 'min_price', 'number'],
    ['Maximum price', 'max_price', 'number']
  ]

  function submit(e) {
    e.preventDefault()
    setError('')

    if (values.min_price !== '' &&
        values.max_price !== '' &&
        Number(values.min_price) > Number(values.max_price)) {
      setError('Minimum price cannot exceed maximum price.')
      return
    }

    if (values.start_date && values.end_date &&
        values.start_date > values.end_date) {
      setError('Start date cannot exceed end date.')
      return
    }

    const query = new URLSearchParams()

    for (const [key, value] of Object.entries(values)) {
      if (!value.trim()) continue

      if (key === 'start_date') {
        query.set(key, new Date(value + 'T00:00:00').toISOString())
      } else if (key === 'end_date') {
        query.set(key, new Date(value + 'T23:59:59.999').toISOString())
      } else {
        query.set(key, value.trim())
      }
    }

    onApply(query.toString())
  }

  return (
    <div className="mb-6">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(v => !v)}
        className="glass flex items-center gap-2 rounded-xl px-5 py-3 font-bold text-violet-500">
        <SlidersHorizontal size={19}/>
        Advanced filters
        {active && <span className="text-xs"> - Active</span>}
      </button>

      {open && (
        <form onSubmit={submit}
          className="glass appear mt-4 rounded-3xl p-6">

          <h3 className="text-xl font-black">
            Find your next experience
          </h3>

          <p className="mt-2 text-sm opacity-60">
            Refine events by location, category, dates and budget.
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {fields.map(([label, key, type]) => (
              <div key={key}>
                <label htmlFor={`filter-${key}`}
                  className="mb-2 block text-sm font-bold">
                  {label}
                </label>

                <input
                  id={`filter-${key}`}
                  type={type}
                  min={type === 'number' ? 0 : undefined}
                  step={type === 'number' ? '0.01' : undefined}
                  value={values[key]}
                  onChange={e => onChange({
                    ...values,
                    [key]: e.target.value
                  })}
                  className="glass w-full rounded-xl p-3 outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>
            ))}
          </div>

          {error && (
            <p role="alert"
              className="mt-4 text-sm text-rose-500">
              {error}
            </p>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            <button type="submit"
              className="flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 font-bold text-white">
              <Search size={18}/> Apply filters
            </button>

            <button type="button"
              onClick={() => {
                setError('')
                onClear()
              }}
              className="glass flex items-center gap-2 rounded-xl px-5 py-3 font-bold">
              <RotateCcw size={18}/> Clear filters
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
