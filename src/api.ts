import type { events, bookings } from '../server/schema'

export type EventItem = Omit<typeof events.$inferSelect, 'startsAt'> & { startsAt: string }
export type Booking = Omit<typeof bookings.$inferSelect, 'bookedAt'> & { bookedAt: string, event: EventItem }
export type Session = { token: string, user: { name: string, role: 'user' | 'admin' } }

export async function api(path: string, method = 'GET', data?: object) {
  const session: Session | null = JSON.parse(sessionStorage.getItem('session') || 'null')
  const response = await fetch('/api' + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(session && { Authorization: 'Bearer ' + session.token }),
    },
    body: JSON.stringify(data),
  })
  if (response.status === 204) return
  if (response.status === 401 && session) logout()
  const result = await response.json()
  if (!response.ok) throw Object.assign(new Error(result.error), { status: response.status })
  return result
}

export function logout() {
  sessionStorage.removeItem('session')
  location.reload()
}

export const money = (value: number) => '₹' + value.toLocaleString('en-IN', { maximumFractionDigits: 2 })
export const date = (value: string) => new Date(value).toLocaleDateString('en-IN', {
  weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
})
export const time = (value: string) => new Date(value).toLocaleTimeString('en-IN', {
  hour: 'numeric', minute: '2-digit', hour12: true,
})
export const started = (event: EventItem) => Date.parse(event.startsAt) <= Date.now()
export const photo = (event: EventItem) => {
  const images: Record<string, string> = {
    music: 'concert', theatre: 'theatre', sports: 'running', conference: 'conference', comedy: 'comedy', food: 'food',
  }
  return '/events/' + (event.image || images[event.category.toLowerCase()] || 'festival') + '.jpg'
}
