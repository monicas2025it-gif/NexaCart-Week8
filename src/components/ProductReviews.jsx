import { Star } from 'lucide-react'
import { date } from '../utils/format'
import { EmptyState, Loading } from './Feedback'

function Stars({ value }) {
  const score = Math.round(Number(value) || 0)
  return <span className="review-stars" aria-label={`${Number(value || 0).toFixed(1)} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((star) => <Star key={star} size={15} fill={star <= score ? 'currentColor' : 'none'} />)}
  </span>
}

export default function ProductReviews({ reviews, loading, rating, reviewCount }) {
  return <section className="product-reviews-section" id="customer-reviews">
    <div className="section-heading"><div><span className="eyebrow">Real customer feedback</span><h2>Reviews & ratings</h2></div></div>
    <div className="review-summary"><strong>{Number(rating || 0).toFixed(1)}</strong><div><Stars value={rating} /><span>{reviewCount || 0} customer review{Number(reviewCount) === 1 ? '' : 's'}</span></div></div>
    {loading ? <Loading label="Loading reviews…" /> : reviews.length ? <div className="review-list">{reviews.map((review) => <article className="review-card" key={review.id}><div className="review-card-heading"><Stars value={review.rating} /><time>{date(review.created_at)}</time></div><p>{review.comment}</p><span className="verified-purchase">Verified purchase</span></article>)}</div> : <EmptyState title="No customer reviews yet">Be the first verified customer to share your experience.</EmptyState>}
  </section>
}
