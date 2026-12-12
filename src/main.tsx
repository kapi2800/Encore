import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { CalendarDays, CheckCircle2, ChevronDown, Compass, LogOut, MapPin, Pencil, Plus, Settings2, Ticket, Trash2 } from 'lucide-react'
import { Auth, Brand } from './Auth'
import { Discover } from './Discover'
import { ActionDialog, type Action } from './ActionDialog'
import { api, date, logout, money, photo, started, time, type Booking, type EventItem, type Session } from './api'
import '@fontsource-variable/dm-sans'
import './style.css'

function App() {
  const [session, setSession] = useState<Session | null>(() => JSON.parse(sessionStorage.getItem('session') || 'null'))
  const [page, setPage] = useState('Discover')
  const [events, setEvents] = useState<EventItem[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [action, setAction] = useState<Action>()
  const [revision, refresh] = useState(0)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!session) return
    let active = true
    setError('')
    const mine = page === 'My bookings'
    api(mine ? '/bookings/me' : '/events')
      .then(data => {
        if (!active) return
        if (mine) setBookings(data)
        else setEvents(data)
      })
      .catch(err => { if (active) setError(err.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [session, page, revision])

  useEffect(() => {
    if (!notice) return
    const timeout = setTimeout(() => setNotice(''), 3500)
    return () => clearTimeout(timeout)
  }, [notice])

  useEffect(() => {
    const upcoming = page === 'My bookings' ? bookings.map(booking => booking.event) : events
    const next = Math.min(...upcoming.map(event => Date.parse(event.startsAt)).filter(start => start > Date.now()))
    if (!Number.isFinite(next)) return
    const timer = setTimeout(() => refresh(value => value + 1), Math.min(next - Date.now() + 100, 2147483647))
    return () => clearTimeout(timer)
  }, [bookings, events, page])

  function navigate(next: string) {
    if (page === next) return
    setLoading(true)
    setPage(next)
  }

  if (!session) return <Auth onLogin={setSession} />
  const { user } = session
  const links = [
    { title: 'Discover', icon: Compass },
    { title: 'My bookings', icon: Ticket },
    ...(user.role === 'admin' ? [{ title: 'Manage events', icon: Settings2 }] : []),
  ]

  return <>
    <header>
      <div className="wrap bar">
        <button onClick={() => navigate('Discover')}><Brand /></button>
        <nav>
          {links.map(({ title, icon: Icon }) =>
            <button key={title} aria-current={page === title ? 'page' : undefined} onClick={() => navigate(title)}>
              <Icon size={18} />{title}
            </button>)}
        </nav>
        <details className="relative">
          <summary className="flex items-center gap-2 cursor-pointer font-semibold">
            <span className="avatar">{user.name.slice(0, 1).toUpperCase()}</span>
            <span className="hidden sm:block max-w-32 truncate">{user.name.split(' ')[0]}</span>
            <ChevronDown size={16} />
          </summary>
          <button className="secondary absolute right-0 mt-3 w-32 z-10 shadow-lg" onClick={logout}><LogOut size={17} />Sign out</button>
        </details>
      </div>
    </header>
    <main className="wrap py-7 sm:py-9">
      {error ? <p role="alert">{error}</p> : loading ? <p className="muted">Loading…</p> :
        page === 'Discover' ? <Discover events={events} open={setAction} /> :
        <section>
          <div className="flex items-center justify-between gap-2 mb-6">
            <h1>{page}</h1>
            {page === 'Manage events' && <button className="primary" onClick={() => setAction({ type: 'Create event' })}><Plus size={18} />Add event</button>}
          </div>
          {page === 'My bookings' ? <>
            {!bookings.length && <p className="empty">You have no bookings yet. <button className="link" onClick={() => navigate('Discover')}>Discover events</button></p>}
            {bookings.map(booking => <div className="row" key={booking.id}>
              <EventInfo event={booking.event} />
              <div>
                <strong>{booking.tickets} ticket{booking.tickets !== 1 && 's'} · {money(booking.total)}</strong>
                <p className="muted text-sm">Booked {date(booking.bookedAt)}</p>
              </div>
              <span className={'status ' + booking.status}>{booking.status}</span>
              {booking.status === 'confirmed' && !started(booking.event) &&
                <button className="secondary" onClick={() => setAction({ type: 'Cancel booking', event: booking.event, booking })}>Cancel</button>}
            </div>)}
          </> : <>
            {!events.length && <p className="empty">No upcoming events</p>}
            {events.map(event => <div className="row" key={event.id}>
              <EventInfo event={event} />
              <div><strong>{money(event.price)}</strong><p className="muted">{event.seats} seats left</p></div>
              <div className="flex gap-2">
                <button className="secondary" onClick={() => setAction({ type: 'Add seats', event })}><Plus size={16} />Add seats</button>
                <button className="secondary" aria-label={'Edit ' + event.name} onClick={() => setAction({ type: 'Edit event', event })}><Pencil size={17} /></button>
                <button className="secondary text-red-600" aria-label={'Delete ' + event.name} onClick={() => setAction({ type: 'Delete event', event })}><Trash2 size={17} /></button>
              </div>
            </div>)}
          </>}
        </section>}
    </main>
    {action && <ActionDialog action={action} close={() => setAction(undefined)} done={message => {
      setAction(undefined)
      setNotice(message)
      refresh(value => value + 1)
    }} />}
    {notice && <div className="toast" role="status"><CheckCircle2 size={20} />{notice}</div>}
  </>
}

function EventInfo({ event }: { event: EventItem }) {
  return <div className="flex items-center gap-4 flex-1 max-md:w-full max-md:flex-none">
    <img className="w-24 h-24 rounded-xl object-cover" src={photo(event)} alt="" />
    <div>
      <h2 className="font-bold text-lg">{event.name}</h2>
      <p className="meta"><CalendarDays />{date(event.startsAt)} · {time(event.startsAt)}</p>
      <p className="meta"><MapPin />{event.venue}</p>
    </div>
  </div>
}

createRoot(document.getElementById('root')!).render(<App />)
