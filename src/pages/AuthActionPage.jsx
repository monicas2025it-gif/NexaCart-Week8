import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LockKeyhole } from 'lucide-react'
import { Loading, Notice } from '../components/Feedback'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../services/supabase'
import { getAuthErrorMessage } from '../utils/auth'

export default function AuthActionPage({ mode }) {
  const { configured } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [ready, setReady] = useState(mode === 'forgot')
  const [recoverySession, setRecoverySession] = useState(false)
  const [completed, setCompleted] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (mode !== 'callback' && mode !== 'reset') return undefined
    let active = true

    async function checkAuthSession() {
      if (!configured || !supabase) {
        setError('Email authentication is not configured yet.')
        setReady(true)
        return
      }
      try {
        const { data, error: requestError } = await supabase.auth.getSession()
        if (requestError) throw requestError
        if (!active) return
        if (mode === 'callback') {
          if (data.session) navigate('/account', { replace: true })
          else {
            setError('This verification link may have expired. Request a new verification email and try again.')
            setReady(true)
          }
        } else {
          setRecoverySession(Boolean(data.session))
          if (!data.session) setError('This password reset link is invalid or expired. Request a new one to continue.')
          setReady(true)
        }
      } catch (requestError) {
        if (!active) return
        setError(requestError.message || 'Unable to verify this link. Please request a new email and try again.')
        setReady(true)
      }
    }

    checkAuthSession()
    return () => { active = false }
  }, [configured, mode, navigate])

  async function submit(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    if (!configured || !supabase) {
      setError('Email authentication is not configured yet.')
      return
    }
    if (mode === 'reset' && password !== confirmPassword) {
      setError('The passwords do not match.')
      return
    }

    setBusy(true)
    try {
      if (mode === 'forgot') {
        const { error: requestError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/reset-password`,
        })
        if (requestError) throw requestError
        setMessage('If an account exists, Supabase accepted the reset-email request. Delivery is not confirmed; check your inbox and spam/junk folder.')
      } else {
        const { error: requestError } = await supabase.auth.updateUser({ password })
        if (requestError) throw requestError
        setCompleted(true)
        setMessage('Your password has been updated. You can now continue to your account.')
      }
    } catch (requestError) {
      setError(getAuthErrorMessage(requestError, 'The request could not be completed. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  const isCallback = mode === 'callback'
  const isForgot = mode === 'forgot'
  const title = isCallback ? 'Confirming your email' : isForgot ? 'Forgot your password?' : 'Choose a new password'
  const description = isCallback
    ? 'We are checking your verification link.'
    : isForgot
      ? 'Enter the email address used for your NexaCart account.'
      : 'Use at least six characters for your new password.'

  return <div className="auth-page">
    <div className="auth-image"><div><span className="eyebrow">Your next good find</span><h2>A little joy<br />in every order.</h2><p>Thoughtful picks for the things you do every day.</p></div></div>
    <div className="auth-form-wrap">
      <section className="auth-form">
        <span className="auth-icon"><LockKeyhole size={21} /></span>
        <span className="eyebrow">NexaCart account</span>
        <h1>{title}</h1>
        <p>{description}</p>
        <Notice>{error}</Notice>
        <Notice kind="success">{message}</Notice>
        {isCallback && !ready && <Loading label="Checking your email link…" />}
        {isForgot && <form onSubmit={submit}>
          <label className="form-field">Email address<input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <button className="button button-dark auth-submit" disabled={busy}>{busy ? 'Sending…' : 'Send password reset link'}</button>
        </form>}
        {mode === 'reset' && !ready && <Loading label="Checking your password reset link…" />}
        {mode === 'reset' && ready && recoverySession && !completed && <form onSubmit={submit}>
          <label className="form-field">New password<input required type="password" minLength="6" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          <label className="form-field">Confirm new password<input required type="password" minLength="6" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></label>
          <button className="button button-dark auth-submit" disabled={busy}>{busy ? 'Saving…' : 'Update password'}</button>
        </form>}
        {completed && <Link className="button button-dark auth-submit auth-continue" to="/account">Continue to your account</Link>}
        {isCallback && ready && error && <Link className="button button-outline auth-submit auth-continue" to="/login">Back to sign in</Link>}
        {mode === 'reset' && ready && !recoverySession && <Link className="button button-outline auth-submit auth-continue" to="/forgot-password">Request another reset link</Link>}
        {!isCallback && <p className="auth-switch"><Link to="/login">Back to sign in</Link></p>}
      </section>
    </div>
  </div>
}
