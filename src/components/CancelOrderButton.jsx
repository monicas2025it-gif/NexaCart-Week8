import { useState } from 'react'
import { XCircle } from 'lucide-react'
import { supabase } from '../services/supabase'
import { Notice } from './Feedback'

export default function CancelOrderButton({ order, onCancelled }) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState({ kind: '', text: '' })

  if (order.status !== 'processing') return null

  async function cancelOrder() {
    const confirmed = window.confirm(`Cancel order ${order.order_number}? This cannot be undone.`)
    if (!confirmed) return
    setBusy(true)
    setMessage({ kind: '', text: '' })
    try {
      const { error } = await supabase.rpc('cancel_order', { p_order_id: order.id })
      if (error) throw error
      setMessage({ kind: 'success', text: 'Your order has been cancelled.' })
      onCancelled?.()
    } catch (error) {
      setMessage({ kind: 'error', text: error.message || 'Unable to cancel this order.' })
    } finally {
      setBusy(false)
    }
  }

  return <div className="order-action">
    <button className="button button-outline cancel-order-button" type="button" disabled={busy} onClick={cancelOrder}>
      <XCircle size={15} /> {busy ? 'Cancelling…' : 'Cancel order'}
    </button>
    {message.text && <Notice kind={message.kind}>{message.text}</Notice>}
  </div>
}
