import { useEffect, useState } from 'react'
import { Save, Store } from 'lucide-react'
import { supabase } from '../services/supabase'
import { Loading, Notice } from '../components/Feedback'

const initialSettings = {
  id: 1,
  store_name: 'NexaCart',
  support_email: '',
  support_phone: '',
  free_shipping_threshold: '1999',
}

export default function StoreSettingsAdmin() {
  const [settings, setSettings] = useState(initialSettings)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState({ kind: '', text: '' })

  useEffect(() => {
    let active = true
    supabase.from('store_settings').select('*').eq('id', 1).maybeSingle()
      .then(({ data, error }) => {
        if (!active) return
        if (error) setNotice({ kind: 'error', text: error.message })
        if (data) setSettings({ ...data, free_shipping_threshold: String(data.free_shipping_threshold) })
        setLoading(false)
      })
      .catch((error) => {
        if (!active) return
        setNotice({ kind: 'error', text: error.message || 'Unable to load store settings.' })
        setLoading(false)
      })
    return () => { active = false }
  }, [])

  async function save(event) {
    event.preventDefault()
    setSaving(true)
    setNotice({ kind: '', text: '' })
    const payload = {
      ...settings,
      id: 1,
      store_name: settings.store_name.trim(),
      support_email: settings.support_email.trim() || null,
      support_phone: settings.support_phone.trim() || null,
      free_shipping_threshold: Number(settings.free_shipping_threshold),
    }
    let error
    try {
      const result = await supabase.from('store_settings').upsert(payload, { onConflict: 'id' })
      error = result.error
    } catch (requestError) {
      error = requestError
    }
    setSaving(false)
    setNotice(error
      ? { kind: 'error', text: error.message }
      : { kind: 'success', text: 'Store settings saved.' })
  }

  if (loading) return <Loading label="Loading store settings…" />
  return <div className="store-settings-page">
    <div className="admin-page-heading"><div><span className="eyebrow">Make the storefront yours</span><h1>Store settings</h1><p>Update your store details and customer support information.</p></div></div>
    {notice.text && <Notice kind={notice.kind}>{notice.text}</Notice>}
    <form className="admin-panel settings-form" onSubmit={save}>
      <div className="settings-title"><span><Store size={20} /></span><div><h2>Store profile</h2><p>These details are managed in your Supabase store settings.</p></div></div>
      <div className="form-grid">
        <label className="form-field">Store name<input required maxLength="80" value={settings.store_name} onChange={(event) => setSettings({ ...settings, store_name: event.target.value })} /></label>
        <label className="form-field">Support email<input type="email" value={settings.support_email || ''} onChange={(event) => setSettings({ ...settings, support_email: event.target.value })} /></label>
        <label className="form-field">Support phone<input type="tel" value={settings.support_phone || ''} onChange={(event) => setSettings({ ...settings, support_phone: event.target.value })} /></label>
        <label className="form-field">Free shipping threshold (₹)<input type="number" min="0" step="1" required value={settings.free_shipping_threshold} onChange={(event) => setSettings({ ...settings, free_shipping_threshold: event.target.value })} /></label>
      </div>
      <button className="button button-dark" disabled={saving}><Save size={16} /> {saving ? 'Saving…' : 'Save settings'}</button>
    </form>
  </div>
}
