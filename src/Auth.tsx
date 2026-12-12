import { useState, type FormEvent } from 'react'
import { ArrowRight, Eye, EyeOff, ShieldCheck, Ticket, UserRound } from 'lucide-react'
import { api, type Session } from './api'

export function Brand() {
  return <div className="brand"><Ticket size={32} strokeWidth={2.4} className="-rotate-12" />Encore</div>
}

export function Auth({ onLogin }: { onLogin: (session: Session) => void }) {
  const [register, setRegister] = useState(false)
  const [visible, setVisible] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(data: object) {
    setError('')
    setBusy(true)
    try {
      const session = await api(register ? '/auth/register' : '/auth/login', 'POST', data)
      sessionStorage.setItem('session', JSON.stringify(session))
      onLogin(session)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    submit(Object.fromEntries(new FormData(e.currentTarget)))
  }

  return <main className="auth">
    <div className="poster">
      <Brand />
      <div className="poster-copy">
        <h1>Your next<br />live experience<br />starts here<span>.</span></h1>
      </div>
    </div>
    <div className="flex items-center justify-center p-6 md:p-12">
      <section className="w-full max-w-[398px]">
        <h2 className="text-[34px] font-bold tracking-tight">{register ? 'Create an account' : 'Welcome back'}</h2>
        <p className="muted mt-1 mb-8">{register ? 'Sign up to book tickets and manage your bookings.' : 'Sign in to discover events and manage your bookings.'}</p>
        <form className="grid gap-5" onSubmit={handleSubmit}>
          {register && <label>Full name<input name="name" autoComplete="name" placeholder="Your name" required maxLength={80} /></label>}
          <label>Email address<input name="email" type="email" autoComplete="email" placeholder="you@example.com" required /></label>
          <label>Password
            <span className="relative block">
              <input name="password" type={visible ? 'text' : 'password'} required minLength={8}
                autoComplete={register ? 'new-password' : 'current-password'} placeholder={register ? 'At least 8 characters' : 'Enter your password'} />
              <button type="button" className="absolute right-3 top-3.5 muted" aria-label={visible ? 'Hide password' : 'Show password'}
                onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={19} /> : <Eye size={19} />}</button>
            </span>
          </label>
          {error && <p role="alert">{error}</p>}
          <button className="primary mt-1" disabled={busy}>{register ? 'Create account' : 'Sign in'} <ArrowRight size={18} /></button>
        </form>
        <p className="mt-5 text-center muted">{register ? 'Already have an account? ' : 'New to Encore? '}
          <button className="link" onClick={() => { setRegister(!register); setError('') }}>{register ? 'Sign in' : 'Create account'}</button>
        </p>
        {!register && import.meta.env.DEV && <>
          <div className="divider">Try a demo account</div>
          <div className="grid grid-cols-2 gap-3">
            <button className="secondary" disabled={busy} onClick={() => submit({ email: 'user@example.com', password: 'encore123' })}><UserRound size={17} />Attendee</button>
            <button className="secondary" disabled={busy} onClick={() => submit({ email: 'admin@example.com', password: 'encore123' })}><ShieldCheck size={18} />Admin</button>
          </div>
        </>}
      </section>
    </div>
  </main>
}
