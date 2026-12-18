import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { supabase } from '../services/supabase'
import { Notice } from './Feedback'

const reasons = [
  ['damaged', 'Damaged or defective'],
  ['wrong_item', 'Wrong item received'],
  ['not_as_described', 'Not as described'],
  ['changed_mind', 'Changed my mind'],
  ['other', 'Other'],
]

export default function ReturnRequestForm({ order, item, request, onRequested }) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [details, setDetails] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState({ kind: '', text: '' })

  if (request) {
    return <div className="return-status"><span className={`status-pill status-return-${request.status}`}>Return {request.status}</span><small>{request.reason.replaceAll('_', ' ')}</small></div>
  }
  if (order.status !== 'delivered' || !item.product_id) return null

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setMessage({ kind: '', text: '' })
    try {
      const { data: userResult, error: userError } = await supabase.auth.getUser()
      if (userError) throw userError
      if (!userResult.user) throw new Error('Sign in to request a return.')
      const { error } = await supabase.from('return_requests').insert({
        order_id: order.id,
        order_item_id: item.id,
        product_id: item.product_id,
        user_id: userResult.user.id,
        quantity: Number(quantity),
        reason,
        details: details.trim() || null,
        status: 'requested',
      })
      if (error) throw error
      setMessage({ kind: 'success', text: 'Your return request was submitted.' })
      onRequested?.({ status: 'requested', reason })
      setOpen(false)
    } catch (error) {
      setMessage({ kind: 'error', text: error.message || 'Unable to submit your return request.' })
    } finally {
      setBusy(false)
    }
  }

  return <div className="return-action">
    {!open ? <button className="button button-outline return-button" type="button" onClick={() => setOpen(true)}><RotateCcw size={15} /> Return product</button> :
      <form className="return-request-form" onSubmit={submit}>
        <label className="form-field">Return reason<select required value={reason} onChange={(event) => setReason(event.target.value)}><option value="">Choose a reason</option>{reasons.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
        <label className="form-field">Quantity<input type="number" min="1" max={item.quantity} value={quantity} onChange={(event) => setQuantity(event.target.value)} required /></label>
        <label className="form-field return-details-field">Additional details<textarea rows="3" maxLength="1000" placeholder="Tell us a little more (optional)" value={details} onChange={(event) => setDetails(event.target.value)} /></label>
        <div className="return-form-actions"><button className="button button-dark" disabled={busy}>{busy ? 'Submitting…' : 'Submit return request'}</button><button className="button button-outline" type="button" onClick={() => setOpen(false)}>Keep item</button></div>
      </form>}
    {message.text && <Notice kind={message.kind}>{message.text}</Notice>}
  </div>
}
