import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Minus, Plus, X } from 'lucide-react'
import { maxPrice, maxSeats } from '../limits'
import { api, date, money, time, type Booking, type EventItem } from './api'

export type Action =
  | { type: 'Create event', event?: never }
  | { type: 'Book tickets' | 'Edit event' | 'Add seats' | 'Delete event', event: EventItem }
  | { type: 'Cancel booking', booking: Booking, event: EventItem }

type Props = { action: Action, close: () => void, done: (message: string) => void }

function localDate(value: string) {
  const start = new Date(value)
  return new Date(start.getTime() - start.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export function ActionDialog({ action, close, done }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const { type, event } = action
  const [tickets, setTickets] = useState(1)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const editing = type === 'Create event' || type === 'Edit event'

  useEffect(() => { dialog.current?.showModal() }, [])

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const values = Object.fromEntries(new FormData(e.currentTarget))
    const path = '/events/' + event?.id
    setBusy(true)
    try {
      switch (type) {
        case 'Book tickets':
          await api(path + '/book', 'POST', { tickets, expectedPrice: event.price })
          return done('Booking confirmed')
        case 'Cancel booking':
          await api('/bookings/' + action.booking.id + '/cancel', 'POST')
          return done('Booking cancelled')
        case 'Delete event':
          await api(path, 'DELETE')
          return done('Event deleted')
        case 'Add seats':
          await api(path + '/add-seats', 'POST', { seats: Number(values.seats) })
          return done('Seats added')
        default:
          await api(event ? path : '/events', event ? 'PUT' : 'POST', {
            ...values, startsAt: new Date(String(values.startsAt)).toISOString(),
            price: Number(values.price), seats: event ? undefined : Number(values.seats),
          })
          done(event ? 'Event updated' : 'Event created')
      }
    } catch (err) {
      if (type === 'Book tickets' && err instanceof Error && 'status' in err && (err.status === 409 || err.status === 404)) {
        return done(err.message)
      }
      setError((err as Error).message)
      setBusy(false)
    }
  }

  return <dialog ref={dialog} aria-labelledby="title" onCancel={e => busy ? e.preventDefault() : close()}>
    <form onSubmit={submit} className="grid gap-5">
      <div className="flex items-center justify-between">
        <h2 id="title" className="text-2xl font-bold">{type}</h2>
        <button type="button" disabled={busy} aria-label="Close" onClick={close}><X size={21} /></button>
      </div>
      {event && !editing && <div>
        <h3 className="text-lg font-bold">{event.name}</h3>
        <p className="muted">{date(event.startsAt)} · {time(event.startsAt)}</p>
        <p className="muted">{event.venue}</p>
      </div>}
      {editing && <>
        <label>Event name<input name="name" required defaultValue={event?.name} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label>Event code<input name="code" required defaultValue={event?.code} /></label>
          <label>Category<input name="category" required defaultValue={event?.category} /></label>
        </div>
        <label>Venue<input name="venue" required defaultValue={event?.venue} /></label>
        <label>Date and time<input name="startsAt" type="datetime-local" required min={localDate(new Date().toISOString())}
          defaultValue={event && localDate(event.startsAt)} /></label>
        <label>Ticket price (₹)<input name="price" type="number" min="0" max={maxPrice} step="0.01" required defaultValue={event?.price} /></label>
      </>}
      {(type === 'Create event' || type === 'Add seats') &&
        <label>{event ? 'Seats to add' : 'Available seats'}<input name="seats" type="number" min={event ? 1 : 0} max={maxSeats} required /></label>}
      {type === 'Book tickets' && <>
        <div className="flex flex-wrap gap-3 items-center justify-between">
          <div><strong>{money(event.price)} per ticket</strong><p className="muted">{event.seats} seats left</p></div>
          <fieldset disabled={busy} className="flex items-center gap-3">
            <legend className="sr-only">Number of tickets</legend>
            <button className="secondary" type="button" aria-label="Remove ticket" disabled={tickets <= 1} onClick={() => setTickets(tickets - 1)}><Minus size={16} /></button>
            <strong>{tickets}</strong>
            <button className="secondary" type="button" aria-label="Add ticket" disabled={tickets >= event.seats} onClick={() => setTickets(tickets + 1)}><Plus size={16} /></button>
          </fieldset>
        </div>
        <div aria-live="polite" className="rounded-xl bg-violet-50 p-4">
          <div className="flex justify-between text-lg font-bold">
            Total <span>{money(Math.round(event.price * 100) * tickets / 100)}</span>
          </div>
          <p className="text-sm mt-1">{tickets} {tickets === 1 ? 'ticket' : 'tickets'} × {money(event.price)}</p>
        </div>
        <p className="muted text-sm">You can cancel in My bookings until the event starts.</p>
      </>}
      {type === 'Cancel booking' && <p>Cancel this booking and release {action.booking.tickets === 1 ? 'your seat' : 'all ' + action.booking.tickets + ' seats'}?</p>}
      {type === 'Delete event' && <p>Permanently delete this event?</p>}
      {error && <p role="alert">{error}</p>}
      {type === 'Delete event' || type === 'Cancel booking' ?
        <div className="grid gap-3 sm:grid-cols-2">
          <button type="button" className="secondary" disabled={busy} onClick={close}>
            {type === 'Cancel booking' ? 'Keep booking' : 'Keep event'}
          </button>
          <button className="primary danger" disabled={busy}>{busy ? 'Working…' : type}</button>
        </div> :
        <button disabled={busy} className="primary">
          {busy ? 'Saving…' : type === 'Book tickets' ? 'Confirm booking' : type}
        </button>}
    </form>
  </dialog>
}
