import { useState } from 'react'
import { ArrowRight, LockKeyhole } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../services/supabase'
import { useAuth } from '../context/AuthContext'
import { Notice } from '../components/Feedback'
import { getAuthErrorMessage, isEmailDeliveryError } from '../utils/auth'

export default function AuthPage({ signup = false }) {
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [awaitingVerification, setAwaitingVerification] = useState(false)
  const [emailRequestFailed, setEmailRequestFailed] = useState(false)
  const { configured } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const destination = location.state?.from || '/'

  async function resendVerification() {
    setError('')
    setMessage('')
    setEmailRequestFailed(false)
    const email = form.email.trim()
    if (!email) {
      setError('Enter your email address first.')
      return
    }
    if (!configured || !supabase) {
      setError('Email authentication is not configured yet.')
      return
    }
    setBusy(true)
    try {
      const { error: requestError } = await supabase.auth.resend({
        type: 'signup',
        email,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      })
      if (requestError) throw requestError
      setMessage('Supabase accepted the resend request, but this does not confirm delivery. Check spam/junk and Resend email logs before requesting another.')
      setAwaitingVerification(true)
    } catch (requestError) {
      setEmailRequestFailed(true)
      setError(getAuthErrorMessage(requestError, 'Unable to resend the verification email. Please try again later.'))
    } finally {
      setBusy(false)
    }
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    setEmailRequestFailed(false)
    if (!configured) { setError('Supabase is not configured. Add credentials to .env before signing in.'); return }
    setBusy(true)
    try {
      if (signup) {
        const { data, error: requestError } = await supabase.auth.signUp({
          email: form.email.trim(),
          password: form.password,
          options: {
            data: { full_name: form.name.trim() },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        })
        if (requestError) throw requestError
        if (data.session) navigate(destination, { replace: true })
        else {
          setAwaitingVerification(true)
          setMessage('Supabase accepted the signup request. Email delivery is not confirmed; check your inbox and spam/junk folder.')
        }
      } else {
        const { error: requestError } = await supabase.auth.signInWithPassword({ email: form.email.trim(), password: form.password })
        if (requestError) throw requestError
        navigate(destination, { replace: true })
      }
    } catch (requestError) {
      if (signup && isEmailDeliveryError(requestError)) {
        setAwaitingVerification(true)
        setEmailRequestFailed(true)
      }
      setError(getAuthErrorMessage(requestError, 'Unable to complete the request. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  return <div className="auth-page">
    <div className="auth-image"><div><span className="eyebrow">Your next good find</span><h2>A little joy<br />in every order.</h2><p>Thoughtful picks for the things you do every day.</p></div></div>
    <div className="auth-form-wrap">
      <form className="auth-form" onSubmit={submit}>
        <span className="auth-icon"><LockKeyhole size={21} /></span>
        <span className="eyebrow">{signup ? 'Join the good-find club' : 'Welcome back'}</span>
        <h1>{signup ? 'Create your account' : 'Sign in to NexaCart'}</h1>
        <p>{signup ? 'Save your favorites and keep every order close.' : 'Your favorites and orders are right where you left them.'}</p>
        <Notice>{error}</Notice>
        <Notice kind="success">{message}</Notice>
        {awaitingVerification ? <>
          <p>{emailRequestFailed
            ? 'Supabase did not confirm sending the verification email. Do not submit the registration form again. Check your inbox and spam folder, then check whether the account exists in Supabase Authentication → Users. Fix email sending or wait for the limit to reset before using Resend.'
            : <>A verification email was requested for <strong>{form.email.trim()}</strong>, but inbox delivery is not confirmed. Check spam/junk. If it does not arrive, check Resend email logs before trying Resend again.</>}</p>
          <button type="button" className="button button-outline auth-submit" disabled={busy} onClick={resendVerification}>
            {busy ? 'Sending…' : 'Resend verification email'}
          </button>
        </> : <>
          {signup && <label className="form-field">Full name<input required autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>}
          <label className="form-field">Email address<input required type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
          <label className="form-field">Password<input required type="password" minLength="6" autoComplete={signup ? 'new-password' : 'current-password'} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></label>
          {!signup && <div className="auth-inline-actions"><Link to="/forgot-password">Forgot password?</Link><button type="button" className="auth-link-button" disabled={busy || !form.email.trim()} onClick={resendVerification}>Resend verification email</button></div>}
          <button className="button button-dark auth-submit" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'} <ArrowRight size={17} /></button>
        </>}
        <p className="auth-switch">{signup ? 'Already have an account?' : 'New to NexaCart?'} <Link to={signup ? '/login' : '/signup'}>{signup ? 'Sign in' : 'Create an account'}</Link></p>
      </form>
    </div>
  </div>
}
