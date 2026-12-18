import { useState } from 'react'
import { ArrowRight, LogOut, UserRound } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../services/supabase'
import { useAuth } from '../context/AuthContext'
import { Notice } from '../components/Feedback'

export default function AccountPage() {
  const { user, profile, refreshProfile } = useAuth()
  const [form, setForm] = useState({ full_name: profile?.full_name || '', phone: profile?.phone || '', address_line: profile?.address_line || '', city: profile?.city || '', state: profile?.state || '', postal_code: profile?.postal_code || '' })
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  async function save(event) {
    event.preventDefault(); setBusy(true); setMessage(''); setError('')
    const { error: requestError } = await supabase.from('profiles').update(form).eq('id', user.id)
    setBusy(false)
    if (requestError) setError(requestError.message)
    else { await refreshProfile(); setMessage('Your profile has been updated.') }
  }
  async function logout() {
    const { error: requestError } = await supabase.auth.signOut()
    if (requestError) setError(requestError.message)
    else navigate('/')
  }
  return <div className="container shopping-page account-page"><div className="account-heading"><div className="account-avatar"><UserRound size={25} /></div><div><span className="eyebrow">Your NexaCart</span><h1>Hello, {profile?.full_name?.split(' ')[0] || 'there'}</h1><p>{user.email}</p></div><button className="button button-outline" onClick={logout}><LogOut size={16} /> Sign out</button></div>
    <div className="account-links"><Link to="/orders"><span>Track your orders</span><ArrowRight size={17} /></Link><Link to="/wishlist"><span>Saved favorites</span><ArrowRight size={17} /></Link>{profile?.role === 'admin' && <Link to="/admin"><span>Open admin dashboard</span><ArrowRight size={17} /></Link>}</div>
    <form className="account-form-card" onSubmit={save}><div className="section-heading"><div><span className="eyebrow">Your details</span><h2>Profile & delivery address</h2></div></div><Notice>{error}</Notice><Notice kind="success">{message}</Notice><div className="form-grid">
      <label className="form-field">Full name<input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></label><label className="form-field">Email address<input disabled value={user.email || ''} /></label><label className="form-field">Phone<input value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label><label className="form-field">PIN code<input maxLength="6" value={form.postal_code || ''} onChange={(e) => setForm({ ...form, postal_code: e.target.value })} /></label><label className="form-field span-two">Address<input value={form.address_line || ''} onChange={(e) => setForm({ ...form, address_line: e.target.value })} /></label><label className="form-field">City<input value={form.city || ''} onChange={(e) => setForm({ ...form, city: e.target.value })} /></label><label className="form-field">State<input value={form.state || ''} onChange={(e) => setForm({ ...form, state: e.target.value })} /></label>
    </div><button className="button button-dark" disabled={busy}>{busy ? 'Saving…' : 'Save changes'} <ArrowRight size={16} /></button></form>
  </div>
}
