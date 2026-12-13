import { useEffect, useState } from 'react'
import { ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, Clock3, MapPin, Search, SlidersHorizontal, Ticket, X } from 'lucide-react'
import { api, date, money, photo, started, time, type EventItem } from './api'
import type { Action } from './ActionDialog'

const emptyFilters = { venue: '', from: '', to: '', minPrice: '', maxPrice: '' }
const fields = [
  ['venue', 'Venue', 'text'],
  ['from', 'From', 'date'],
  ['to', 'To', 'date'],
  ['minPrice', 'Min price (₹)', 'number'],
  ['maxPrice', 'Max price (₹)', 'number'],
] as const
type Props = { events: EventItem[], open: (action: Action) => void }

export function Discover({ events, open }: Props) {
  const [slide, setSlide] = useState(0)
  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [filters, setFilters] = useState(emptyFilters)
  const [expanded, setExpanded] = useState(false)
  const [results, setResults] = useState<EventItem[]>([])
  const [error, setError] = useState('')
  const [searching, setSearching] = useState(false)
  const categories = [...new Set(events.map(event => event.category))]
  const featured = events.filter(event => event.seats && !started(event)).slice(0, 3)
  const hero = featured[slide] ?? featured[0]
  const activeFilters = fields.filter(([key]) => filters[key].trim())
  const filtered = Boolean(name.trim() || category || activeFilters.length)
  const { from, to, minPrice, maxPrice } = filters
  let rangeError = ''
  if (from && to && from > to) rangeError = 'Choose an end date on or after the start date.'
  else if (+minPrice < 0 || +maxPrice < 0) rangeError = 'Enter a price of ₹0 or more.'
  else if (maxPrice && +minPrice > +maxPrice) rangeError = 'Maximum price must be at least the minimum price.'
  const visible = filtered ? results : events.filter(event => event.id !== hero?.id)

  useEffect(() => {
    setError('')
    if (!filtered || rangeError) return
    const params = new URLSearchParams()
    for (const [key, value] of Object.entries({ name, category, ...filters })) {
      if (value.trim()) params.set(key, value.trim())
    }
    if (filters.from) params.set('from', new Date(filters.from + 'T00:00').toISOString())
    if (filters.to) params.set('to', new Date(filters.to + 'T23:59:59.999').toISOString())
    let active = true
    setSearching(true)
    const timeout = setTimeout(() => {
      api('/events/search?' + params)
        .then(data => { if (active) setResults(data) })
        .catch(err => { if (active) setError(err.message) })
        .finally(() => { if (active) setSearching(false) })
    }, 200)
    return () => { active = false; clearTimeout(timeout) }
  }, [name, category, filters, filtered, events, rangeError])

  function reset() {
    setName('')
    setCategory('')
    setFilters(emptyFilters)
  }

  const book = (event: EventItem) => open({ type: 'Book tickets', event })

  return <>
    {!filtered && hero && <section className="hero" style={{ backgroundImage: 'url(' + photo(hero) + ')' }}>
      <div className="relative">
        <h1>{hero.name}</h1>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm md:text-base">
          <span className="inline-flex gap-2 items-center"><CalendarDays size={17} />{date(hero.startsAt)} · {time(hero.startsAt)}</span>
          <span className="inline-flex gap-2 items-center"><MapPin size={17} />{hero.venue}</span>
        </div>
        <div className="flex flex-wrap gap-4 items-center mt-7">
          <button className="primary" disabled={started(hero)} onClick={() => book(hero)}><Ticket size={19} />Book tickets</button>
          <strong>{money(hero.price)} <span className="font-normal text-white/90">/ ticket</span></strong>
        </div>
      </div>
      {featured.length > 1 && <div className="slides">
        <span aria-live="polite" className="mr-2 text-sm">Featured {featured.indexOf(hero) + 1} of {featured.length}</span>
        <button aria-label="Previous event" onClick={() => setSlide((slide + featured.length - 1) % featured.length)}><ChevronLeft /></button>
        <button aria-label="Next event" onClick={() => setSlide((slide + 1) % featured.length)}><ChevronRight /></button>
      </div>}
    </section>}
    <div className="flex flex-wrap gap-4 items-center justify-between mb-5">
      <h1 aria-live="polite">{!filtered ? 'Upcoming events' : searching || error || rangeError ? 'Search results' :
        `${results.length} event${results.length === 1 ? '' : 's'} found`}</h1>
      <div className="flex gap-3 max-sm:w-full">
        <div className="flex items-center relative grow">
          <Search size={18} className="absolute left-3 muted" />
          <input type="search" aria-label="Search events" placeholder="Search events" className="pl-10 sm:w-68"
            value={name} onChange={e => setName(e.target.value)} />
        </div>
        <button className="secondary" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          <SlidersHorizontal size={17} />Filters {activeFilters.length || ''}
        </button>
      </div>
    </div>
    {expanded && <section className="filters">
      {fields.map(([key, label, type]) =>
        <label key={key} className={key === 'venue' ? 'max-md:col-span-2' : ''}>{label}
          <input type={type} value={filters[key]} min={type === 'number' ? 0 : undefined}
            onChange={e => setFilters({ ...filters, [key]: e.target.value })} />
        </label>)}
    </section>}
    {!expanded && activeFilters.length > 0 && <div className="flex gap-2 flex-wrap mb-4">
      {activeFilters.map(([key, label]) => <button key={key} className="chip inline-flex items-center gap-2 break-all"
        aria-label={`Remove ${label} ${filters[key]}`} onClick={() => setFilters({ ...filters, [key]: '' })}>
        {label} {filters[key]} <X size={15} />
      </button>)}
    </div>}
    <div className="flex gap-2 flex-wrap mb-6">
      {['', ...categories].map(item => <button className="chip" aria-pressed={category === item} key={item}
        onClick={() => setCategory(item)}>{item || 'All events'}</button>)}
      {filtered && <button className="link inline-flex items-center gap-1 ml-2" onClick={reset}><X size={15} />Clear all</button>}
    </div>
    {rangeError || error ? <p role="alert">{rangeError || error}</p> : filtered && searching ? <p className="muted">Searching…</p> :
      !visible.length ? <p className="empty">{filtered ? 'No events match these filters.' : 'No more upcoming events.'}</p> :
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map(event => <article key={event.id} className="card">
          <div className="relative">
            <img src={photo(event)} className="w-full aspect-[2/1] object-cover" alt="" />
            <time className="date-stamp" dateTime={event.startsAt}>
              <strong>{new Date(event.startsAt).getDate()}</strong>
              {new Date(event.startsAt).toLocaleString('en-IN', { month: 'short' })}
            </time>
          </div>
          <div className="p-5 flex flex-col grow">
            <h2 className="font-bold text-[21px] tracking-tight mb-1">{event.name}</h2>
            <p className="meta"><Clock3 />{date(event.startsAt)} · {time(event.startsAt)}</p>
            <p className="meta mb-5"><MapPin />{event.venue}</p>
            <span className="category">{event.category}</span>
            <div className="mt-auto border-t border-dashed border-gray-200 pt-4 flex flex-wrap gap-2 items-center justify-between">
              <div><strong className="text-xl">{money(event.price)}</strong><p className="muted text-sm">{event.seats} {event.seats === 1 ? 'seat' : 'seats'} left</p></div>
              <button className="primary" disabled={!event.seats || started(event)} onClick={() => book(event)}>
                {started(event) ? 'Started' : event.seats ? <>Book tickets <ArrowUpRight size={16} /></> : 'Sold out'}
              </button>
            </div>
          </div>
        </article>)}
      </div>}
  </>
}
