import { useEffect, useState } from 'react'
import { Star } from 'lucide-react'
import { supabase } from '../services/supabase'
import { Notice } from './Feedback'

export default function ReviewForm({ productId, purchases, initialOrderItemId, onSubmitted }) {
  const [orderItemId, setOrderItemId] = useState(initialOrderItemId || purchases[0]?.id || '')
  const [rating, setRating] = useState(0)
  const [hoverRating, setHoverRating] = useState(0)
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState({ kind: '', text: '' })

  useEffect(() => {
    if (!purchases.some((purchase) => purchase.id === orderItemId)) {
      setOrderItemId(purchases[0]?.id || '')
    }
  }, [purchases, orderItemId])

  async function submit(event) {
    event.preventDefault()
    if (!rating) {
      setMessage({ kind: 'error', text: 'Choose a star rating before submitting.' })
      return
    }
    setBusy(true)
    setMessage({ kind: '', text: '' })
    try {
      const { data: userResult, error: userError } = await supabase.auth.getUser()
      if (userError) throw userError
      if (!userResult.user) throw new Error('Sign in to submit a review.')
      const { data, error } = await supabase.from('product_reviews').insert({
        product_id: productId,
        user_id: userResult.user.id,
        order_item_id: orderItemId,
        rating,
        comment: comment.trim(),
      }).select('id,product_id,rating,comment,created_at').single()
      if (error) throw error
      await onSubmitted?.(data, orderItemId)
      setComment('')
      setRating(0)
      setMessage({ kind: 'success', text: 'Thanks! Your verified-purchase review is live.' })
    } catch (error) {
      const text = error.code === '23505'
        ? 'You have already reviewed this purchase.'
        : error.message || 'Unable to submit your review.'
      setMessage({ kind: 'error', text })
    } finally {
      setBusy(false)
    }
  }

  return <form className="review-form" onSubmit={submit}>
    {message.text && <Notice kind={message.kind}>{message.text}</Notice>}
    {purchases.length > 1 && <label className="form-field">Purchase to review<select value={orderItemId} onChange={(event) => setOrderItemId(event.target.value)}>{purchases.map((purchase) => <option key={purchase.id} value={purchase.id}>{purchase.order_number} · {new Date(purchase.created_at).toLocaleDateString()}</option>)}</select></label>}
    <fieldset className="rating-input"><legend>Your rating</legend><div>{[1, 2, 3, 4, 5].map((value) => <button key={value} type="button" aria-label={`${value} star${value === 1 ? '' : 's'}`} aria-pressed={rating === value} onMouseEnter={() => setHoverRating(value)} onMouseLeave={() => setHoverRating(0)} onClick={() => setRating(value)}><Star size={23} fill={(hoverRating || rating) >= value ? 'currentColor' : 'none'} /></button>)}</div></fieldset>
    <label className="form-field">Your review<textarea required minLength="2" maxLength="2000" rows="4" placeholder="What did you think of this product?" value={comment} onChange={(event) => setComment(event.target.value)} /></label>
    <button className="button button-dark" disabled={busy}>{busy ? 'Submitting…' : 'Submit review'}</button>
  </form>
}
