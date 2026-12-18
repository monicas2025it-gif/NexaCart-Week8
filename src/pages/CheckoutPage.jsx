import { useState } from 'react'
import { ArrowLeft, ArrowRight, ShieldCheck } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useShop } from '../context/ShopContext'
import { supabase } from '../services/supabase'
import { friendlyError, money } from '../utils/format'
import { Notice } from '../components/Feedback'

const initialForm = { full_name: '', phone: '', address_line: '', city: '', state: '', postal_code: '' }

export default function CheckoutPage() {
  const { user, profile, refreshProfile } = useAuth()
  const { cart, cartTotal, shippingThreshold, reload } = useShop()
  const [form, setForm] = useState({ ...initialForm, full_name: profile?.full_name || '', phone: profile?.phone || '', address_line: profile?.address_line || '', city: profile?.city || '', state: profile?.state || '', postal_code: profile?.postal_code || '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  async function placeOrder(event) {
    event.preventDefault()
    setError('')
    if (!cart.length) { setError('Your cart is empty. Add a product before checkout.'); return }
    setBusy(true)
    try {
      const { error: profileError } = await supabase.from('profiles').update({
        full_name: form.full_name, phone: form.phone, address_line: form.address_line,
        city: form.city, state: form.state, postal_code: form.postal_code,
      }).eq('id', user.id)
      if (profileError) throw profileError
      await refreshProfile()
      const { data, error: orderError } = await supabase.rpc('place_order', {
        p_shipping_name: form.full_name,
        p_phone: form.phone,
        p_address_line: form.address_line,
        p_city: form.city,
        p_state: form.state,
        p_postal_code: form.postal_code,
      })
      if (orderError) throw orderError
      reload()
      navigate(`/orders/${data}`, { replace: true, state: { confirmed: true } })
    } catch (requestError) {
      setError(friendlyError(requestError))
    } finally {
      setBusy(false)
    }
  }

  if (!cart.length) return <div className="container shopping-page"><div className="empty-state"><h3>Your bag is empty</h3><p>Add something you love, then come back to checkout.</p><Link className="button button-dark" to="/products">Browse products</Link></div></div>

  return <div className="container checkout-page"><Link to="/cart" className="back-link"><ArrowLeft size={16} /> Return to bag</Link><div className="page-title-block"><span className="eyebrow">Almost yours</span><h1>Delivery details</h1></div>
    <Notice>{error}</Notice>
    <form className="checkout-layout" onSubmit={placeOrder}><div className="checkout-form-card"><h2>Where should we send it?</h2><p className="muted-copy">Your order will be delivered to this address.</p><div className="form-grid">
      <label className="form-field span-two">Full name<input required minLength="2" autoComplete="name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></label>
      <label className="form-field">Email address<input type="email" value={user?.email || ''} disabled /></label>
      <label className="form-field">Phone number<input required pattern="[0-9+() -]{7,20}" autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
      <label className="form-field span-two">Delivery address<input required autoComplete="street-address" value={form.address_line} onChange={(e) => setForm({ ...form, address_line: e.target.value })} /></label>
      <label className="form-field">City<input required autoComplete="address-level2" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></label>
      <label className="form-field">State<input required autoComplete="address-level1" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} /></label>
      <label className="form-field">PIN code<input required pattern="[0-9]{6}" maxLength="6" autoComplete="postal-code" value={form.postal_code} onChange={(e) => setForm({ ...form, postal_code: e.target.value })} /></label>
    </div><div className="payment-choice"><span className="payment-radio" /><div><strong>Cash on Delivery</strong><small>Pay when your order arrives. No online payment is collected.</small></div><span className="cod-label">COD</span></div></div>
    <aside className="summary-card checkout-summary"><h2>Your order</h2>{cart.map((item) => <div className="checkout-line" key={item.id}><span>{item.product?.name} <b>× {item.quantity}</b></span><strong>{money((item.product?.price || 0) * item.quantity)}</strong></div>)}<div className="summary-row"><span>Shipping</span><span>{cartTotal >= shippingThreshold ? 'Free' : '₹99'}</span></div><div className="summary-total"><span>Total</span><strong>{money(cartTotal + (cartTotal >= shippingThreshold ? 0 : 99))}</strong></div><button className="button button-dark full-button" disabled={busy}>{busy ? 'Placing order…' : 'Place COD order'} <ArrowRight size={16} /></button><p className="secure-note"><ShieldCheck size={15} /> Your order and stock are confirmed securely.</p><p className="secure-note">By placing your order, you agree to our delivery terms.</p></aside></form>
  </div>
}
