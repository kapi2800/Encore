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
  const filterCount = Object.values(filters).filter(Boolean).length
  const filtered = Boolean(name.trim() || category || filterCount)
  const visible = filtered ? results : events.filter(event => event.id !== hero?.id)

  useEffect(() => {
    setError('')
    if (!filtered) return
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
  }, [name, category, filters, filtered, events])

  function reset() {
    setName('')
    setCategory('')
    setFilters(emptyFilters)
  }

  const book = (event: EventItem) => open({ type: 'Book tickets', event })

  return <>
    {hero && <section className="hero" style={{ backgroundImage: 'url(' + photo(hero) + ')' }}>
      <div className="relative">
        <span className="featured"><Ticket size={16} />Featured event</span>
        <h1>{hero.name}</h1>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm md:text-base">
          <span className="inline-flex gap-2 items-center"><CalendarDays size={17} />{date(hero.startsAt)} · {time(hero.startsAt)}</span>
          <span className="inline-flex gap-2 items-center"><MapPin size={17} />{hero.venue}</span>
        </div>
        <div className="flex gap-4 items-center mt-7">
          <button className="primary" disabled={started(hero)} onClick={() => book(hero)}>Book tickets <ArrowUpRight size={19} /></button>
          <strong>{money(hero.price)} <span className="font-normal text-white/80">/ ticket</span></strong>
        </div>
      </div>
      {featured.length > 1 && <div className="slides">
        <button aria-label="Previous event" onClick={() => setSlide((slide + featured.length - 1) % featured.length)}><ChevronLeft /></button>
        <button aria-label="Next event" onClick={() => setSlide((slide + 1) % featured.length)}><ChevronRight /></button>
      </div>}
    </section>}
    <div className="flex flex-wrap gap-4 items-center justify-between mb-5">
      <h1>{filtered ? 'Search results' : 'Upcoming events'}</h1>
      <div className="flex gap-3 max-sm:w-full">
        <div className="flex items-center relative grow">
          <Search size={18} className="absolute left-3 muted" />
          <input type="search" aria-label="Search events" placeholder="Search events" className="pl-10 sm:w-68"
            value={name} onChange={e => setName(e.target.value)} />
        </div>
        <button className="secondary" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          <SlidersHorizontal size={17} />Filters {filterCount || ''}
        </button>
      </div>
    </div>
    {expanded && <section className="filters">
      {fields.map(([key, label, type]) =>
        <label key={key}>{label}
          <input type={type} value={filters[key]} min={type === 'number' ? 0 : undefined}
            onChange={e => setFilters({ ...filters, [key]: e.target.value })} />
        </label>)}
    </section>}
    <div className="flex gap-2 flex-wrap mb-6">
      {['', ...categories].map(item => <button className="chip" aria-pressed={category === item} key={item}
        onClick={() => setCategory(item)}>{item || 'All events'}</button>)}
      {filtered && <button className="link inline-flex items-center gap-1 ml-2" onClick={reset}><X size={15} />Clear all</button>}
    </div>
    {error ? <p role="alert">{error}</p> : filtered && searching ? <p className="muted">Searching…</p> :
      !visible.length ? <p className="empty">{filtered ? 'No events match these filters.' : 'No more upcoming events.'}</p> :
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map(event => <article key={event.id} className="card">
          <div className="relative">
            <img src={photo(event)} className="w-full aspect-[2/1] object-cover" alt="" />
            <span className="badge">{event.category}</span>
          </div>
          <div className="p-5 flex flex-col grow">
            <h2 className="font-bold text-[21px] tracking-tight mb-1">{event.name}</h2>
            <p className="meta"><CalendarDays />{date(event.startsAt)} <Clock3 className="ml-1" />{time(event.startsAt)}</p>
            <p className="meta mb-5"><MapPin />{event.venue}</p>
            <div className="mt-auto border-t border-gray-100 pt-4 flex items-center justify-between">
              <div><strong className="text-lg">{money(event.price)}</strong><p className="muted text-sm">{event.seats} seats left</p></div>
              <button className="primary" disabled={!event.seats || started(event)} onClick={() => book(event)}>
                {started(event) ? 'Started' : event.seats ? 'Book tickets' : 'Sold out'}
              </button>
            </div>
          </div>
        </article>)}
      </div>}
  </>
}
