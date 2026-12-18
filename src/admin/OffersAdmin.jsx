import { useEffect, useMemo, useState } from 'react'
import { BadgePercent, Edit3, Plus, Search, Trash2, X } from 'lucide-react'
import { supabase } from '../services/supabase'
import { date, money } from '../utils/format'
import { Loading, Notice } from '../components/Feedback'

const emptyCoupon = {
  code: '',
  description: '',
  discount_type: 'percentage',
  discount_value: '',
  min_order_amount: '0',
  max_discount_amount: '',
  usage_limit: '',
  expires_at: '',
  is_active: true,
}

function localDateTime(value) {
  if (!value) return ''
  const local = new Date(value)
  local.setMinutes(local.getMinutes() - local.getTimezoneOffset())
  return local.toISOString().slice(0, 16)
}

export default function OffersAdmin() {
  const [coupons, setCoupons] = useState([])
  const [form, setForm] = useState(emptyCoupon)
  const [editing, setEditing] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState({ kind: '', text: '' })

  async function load() {
    try {
      const { data, error } = await supabase.from('coupons').select('*').order('created_at', { ascending: false })
      if (error) setNotice({ kind: 'error', text: error.message })
      setCoupons(data || [])
    } catch (error) {
      setNotice({ kind: 'error', text: error.message || 'Unable to load coupons.' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  function startCreate() {
    setEditing(null)
    setForm(emptyCoupon)
    setShowForm(true)
  }

  function startEdit(coupon) {
    setEditing(coupon.id)
    setForm({
      code: coupon.code,
      description: coupon.description || '',
      discount_type: coupon.discount_type,
      discount_value: String(coupon.discount_value),
      min_order_amount: String(coupon.min_order_amount),
      max_discount_amount: coupon.max_discount_amount == null ? '' : String(coupon.max_discount_amount),
      usage_limit: coupon.usage_limit == null ? '' : String(coupon.usage_limit),
      expires_at: localDateTime(coupon.expires_at),
      is_active: coupon.is_active,
    })
    setShowForm(true)
  }

  async function save(event) {
    event.preventDefault()
    setSaving(true)
    setNotice({ kind: '', text: '' })
    const payload = {
      code: form.code.trim().toUpperCase(),
      description: form.description.trim() || null,
      discount_type: form.discount_type,
      discount_value: Number(form.discount_value),
      min_order_amount: Number(form.min_order_amount || 0),
      max_discount_amount: form.max_discount_amount === '' ? null : Number(form.max_discount_amount),
      usage_limit: form.usage_limit === '' ? null : Number(form.usage_limit),
      expires_at: form.expires_at ? new Date(form.expires_at).toISOString() : null,
      is_active: form.is_active,
    }
    const result = editing
      ? await supabase.from('coupons').update(payload).eq('id', editing)
      : await supabase.from('coupons').insert(payload)
    setSaving(false)
    if (result.error) {
      setNotice({ kind: 'error', text: result.error.message })
      return
    }
    setNotice({ kind: 'success', text: editing ? 'Coupon updated.' : 'Coupon created.' })
    setShowForm(false)
    setEditing(null)
    await load()
  }

  async function remove(coupon) {
    if (!window.confirm(`Delete coupon ${coupon.code}?`)) return
    const { error } = await supabase.from('coupons').delete().eq('id', coupon.id)
    if (error) setNotice({ kind: 'error', text: error.message })
    else {
      setNotice({ kind: 'success', text: `${coupon.code} deleted.` })
      await load()
    }
  }

  const filtered = useMemo(() => coupons.filter((coupon) =>
    `${coupon.code} ${coupon.description || ''}`.toLowerCase().includes(search.toLowerCase())), [coupons, search])

  if (loading) return <Loading label="Loading offers and coupons…" />
  return <div className="offers-admin-page">
    <div className="admin-page-heading"><div><span className="eyebrow">A little extra for your customers</span><h1>Offers and coupons</h1><p>Create and manage promotional codes for your store.</p></div><button className="button button-dark" onClick={startCreate}><Plus size={16} /> Create coupon</button></div>
    {notice.text && <Notice kind={notice.kind}>{notice.text}</Notice>}
    {showForm && <form className="admin-panel editor-panel" onSubmit={save}>
      <div className="panel-heading"><div><span className="eyebrow">{editing ? 'Edit promotion' : 'New promotion'}</span><h2>{editing ? `Update ${form.code}` : 'Create a coupon'}</h2></div><button type="button" className="icon-button" aria-label="Close editor" onClick={() => setShowForm(false)}><X size={18} /></button></div>
      <div className="form-grid">
        <label className="form-field">Coupon code<input required minLength="3" maxLength="30" pattern="[A-Za-z0-9_-]+" value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })} /></label>
        <label className="form-field">Offer type<select value={form.discount_type} onChange={(event) => setForm({ ...form, discount_type: event.target.value })}><option value="percentage">Percentage discount</option><option value="fixed">Fixed amount off</option></select></label>
        <label className="form-field">{form.discount_type === 'percentage' ? 'Discount (%)' : 'Discount (₹)'}<input required type="number" min="0.01" step="0.01" max={form.discount_type === 'percentage' ? '100' : undefined} value={form.discount_value} onChange={(event) => setForm({ ...form, discount_value: event.target.value })} /></label>
        <label className="form-field">Minimum order amount (₹)<input type="number" min="0" step="0.01" value={form.min_order_amount} onChange={(event) => setForm({ ...form, min_order_amount: event.target.value })} /></label>
        <label className="form-field">Maximum discount (₹)<input type="number" min="0.01" step="0.01" value={form.max_discount_amount} onChange={(event) => setForm({ ...form, max_discount_amount: event.target.value })} /></label>
        <label className="form-field">Redemption limit<input type="number" min="1" step="1" value={form.usage_limit} onChange={(event) => setForm({ ...form, usage_limit: event.target.value })} placeholder="Unlimited" /></label>
        <label className="form-field">Expires at<input type="datetime-local" value={form.expires_at} onChange={(event) => setForm({ ...form, expires_at: event.target.value })} /></label>
        <label className="form-field span-two">Description<input maxLength="240" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
        <label className="toggle-field"><input type="checkbox" checked={form.is_active} onChange={(event) => setForm({ ...form, is_active: event.target.checked })} /> Coupon is active</label>
      </div>
      <div className="editor-actions"><button type="button" className="button button-outline" onClick={() => setShowForm(false)}>Cancel</button><button className="button button-dark" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save coupon' : 'Create coupon'}</button></div>
    </form>}
    <section className="admin-panel"><div className="table-toolbar"><h2>All coupons <span className="small-count">{filtered.length}</span></h2><label className="table-search"><Search size={16} /><input placeholder="Search code or description" value={search} onChange={(event) => setSearch(event.target.value)} /></label></div>
      {filtered.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>CODE</th><th>OFFER</th><th>MIN. ORDER</th><th>REDEMPTIONS</th><th>EXPIRES</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>{filtered.map((coupon) => <tr key={coupon.id}><td><b className="coupon-code"><BadgePercent size={14} /> {coupon.code}</b><small className="table-subline">{coupon.description || '—'}</small></td><td>{coupon.discount_type === 'percentage' ? `${coupon.discount_value}% off` : `${money(coupon.discount_value)} off`}{coupon.max_discount_amount ? ` · up to ${money(coupon.max_discount_amount)}` : ''}</td><td>{money(coupon.min_order_amount)}</td><td>{coupon.usage_count}{coupon.usage_limit == null ? ' · ∞' : ` / ${coupon.usage_limit}`}</td><td>{coupon.expires_at ? date(coupon.expires_at) : 'No expiry'}</td><td><span className={`status-pill ${coupon.is_active ? 'status-delivered' : 'status-cancelled'}`}>{coupon.is_active ? 'Active' : 'Inactive'}</span></td><td><div className="row-actions"><button aria-label={`Edit ${coupon.code}`} onClick={() => startEdit(coupon)}><Edit3 size={15} /></button><button aria-label={`Delete ${coupon.code}`} onClick={() => remove(coupon)}><Trash2 size={15} /></button></div></td></tr>)}</tbody></table></div> : <div className="empty-state"><span className="empty-icon"><BadgePercent size={18} /></span><h3>No coupons created yet</h3><div className="empty-copy">Create a promotion code to start managing your offers.</div></div>}
    </section>
  </div>
}
