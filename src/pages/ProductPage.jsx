import { useEffect, useState } from 'react'
import { ArrowLeft, Heart, Minus, Plus, ShieldCheck, ShoppingBag, Star, Truck } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { supabase } from '../services/supabase'
import { useShop } from '../context/ShopContext'
import { useAuth } from '../context/AuthContext'
import { imageUrl, money } from '../utils/format'
import { EmptyState, Loading, Notice } from '../components/Feedback'
import ProductCard from '../components/ProductCard'
import ProductReviews from '../components/ProductReviews'
import ReviewForm from '../components/ReviewForm'

export default function ProductPage() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const { user } = useAuth()
  const { addToCart, toggleWishlist, isWishlisted } = useShop()
  const [product, setProduct] = useState(null)
  const [related, setRelated] = useState([])
  const [reviews, setReviews] = useState([])
  const [reviewsLoading, setReviewsLoading] = useState(true)
  const [reviewsError, setReviewsError] = useState('')
  const [eligiblePurchases, setEligiblePurchases] = useState([])
  const [hasReviewedProduct, setHasReviewedProduct] = useState(false)
  const [loading, setLoading] = useState(true)
  const [quantity, setQuantity] = useState(1)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      if (!supabase) { setLoading(false); return }
      try {
        const { data, error: requestError } = await supabase.from('products').select('*, category:categories(id,name)').eq('id', id).eq('is_active', true).maybeSingle()
        if (!active) return
        if (requestError) setError(requestError.message)
        setProduct(data)
        if (data?.category_id) {
          const { data: other, error: relatedError } = await supabase.from('products').select('*, category:categories(id,name)').eq('category_id', data.category_id).eq('is_active', true).neq('id', id).limit(4)
          if (relatedError) console.error('Unable to load related products:', relatedError.message)
          if (active) setRelated(other || [])
        }
      } catch (requestError) {
        if (active) setError(requestError.message || 'Unable to load this product.')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [id])

  useEffect(() => {
    let active = true
    async function loadReviews() {
      setReviewsLoading(true)
      setReviewsError('')
      if (!supabase) {
        setReviews([])
        setReviewsLoading(false)
        return
      }
      try {
        const { data, error: requestError } = await supabase.from('product_reviews_public')
          .select('id,product_id,rating,comment,created_at')
          .eq('product_id', id)
          .order('created_at', { ascending: false })
          .limit(50)
        if (requestError) throw requestError
        if (active) setReviews(data || [])
      } catch (requestError) {
        if (active) setReviewsError(requestError.message || 'Unable to load reviews.')
      } finally {
        if (active) setReviewsLoading(false)
      }
    }
    loadReviews()
    return () => { active = false }
  }, [id])

  useEffect(() => {
    let active = true
    async function loadEligiblePurchases() {
      setEligiblePurchases([])
      setHasReviewedProduct(false)
      if (!user || !supabase) return
      const [ordersResult, reviewsResult] = await Promise.all([
        supabase.from('orders').select('order_number,created_at,order_items(id,product_id)')
          .eq('user_id', user.id).neq('status', 'cancelled'),
        supabase.from('product_reviews').select('order_item_id')
          .eq('product_id', id).eq('user_id', user.id),
      ])
      if (!active) return
      const requestError = ordersResult.error || reviewsResult.error
      if (requestError) {
        setReviewsError(requestError.message)
        return
      }
      const reviewedItems = new Set((reviewsResult.data || []).map((review) => review.order_item_id))
      const purchases = (ordersResult.data || []).flatMap((order) => (order.order_items || [])
        .filter((item) => item.product_id === id)
        .map((item) => ({ id: item.id, order_number: order.order_number, created_at: order.created_at })))
      setHasReviewedProduct(purchases.length > 0 && purchases.every((purchase) => reviewedItems.has(purchase.id)))
      setEligiblePurchases(purchases.filter((purchase) => !reviewedItems.has(purchase.id)))
    }
    loadEligiblePurchases().catch((requestError) => {
      if (active) setReviewsError(requestError.message || 'Unable to verify your purchase.')
    })
    return () => { active = false }
  }, [id, user?.id])

  if (loading) return <div className="container"><Loading /></div>
  if (error) return <div className="container"><Notice>{error}</Notice></div>
  if (!product) return <div className="container section-space"><EmptyState title="We couldn't find that item"><Link className="text-link" to="/products">Continue browsing</Link></EmptyState></div>
  const image = imageUrl(product)
  const gallery = product.image_urls?.length ? product.image_urls : image ? [image] : []
  const initialOrderItemId = searchParams.get('reviewOrderItem')

  return <div className="container product-detail-page">
    <Link to="/products" className="back-link"><ArrowLeft size={16} /> Back to everything</Link>
    {message && <Notice kind={message.kind}>{message.text}</Notice>}
    <div className="product-detail-grid">
      <div className="product-gallery">{gallery.length ? gallery.map((url, index) => <div className="gallery-image" key={`${url}-${index}`}><img src={url} alt={`${product.name} ${index + 1}`} /></div>) : <div className="gallery-image image-placeholder">NexaCart</div>}</div>
      <div className="product-detail-info"><span className="eyebrow">{product.category?.name}</span><h1>{product.name}</h1><div className="rating large"><Star size={16} fill="currentColor" /> {Number(product.rating || 0).toFixed(1)} <span>({product.review_count || 0} reviews)</span></div><strong className="detail-price">{money(product.price)}</strong>
        <p className="detail-description">{product.description || 'A thoughtful everyday find, selected to bring a little more ease and delight to your routine.'}</p>
        <p className={`detail-stock ${product.stock_quantity < 1 ? 'out' : ''}`}>{product.stock_quantity > 0 ? `✓ In stock — ${product.stock_quantity} available` : 'Currently out of stock'}</p>
        <div className="detail-quantity"><span>Quantity</span><div><button onClick={() => setQuantity(Math.max(1, quantity - 1))}><Minus size={15} /></button><b>{quantity}</b><button onClick={() => setQuantity(Math.min(product.stock_quantity, quantity + 1))} disabled={quantity >= product.stock_quantity}><Plus size={15} /></button></div></div>
        <div className="detail-actions"><button className="button button-dark" disabled={product.stock_quantity < 1} onClick={async () => { const result = await addToCart(product, quantity); setMessage({ kind: result.error ? 'error' : 'success', text: result.error || 'Added to your cart.' }) }}><ShoppingBag size={17} /> Add to bag</button><button className={`button button-outline ${isWishlisted(product.id) ? 'wish-active' : ''}`} onClick={async () => { const result = await toggleWishlist(product); setMessage({ kind: result.error ? 'error' : 'success', text: result.error || 'Wishlist updated.' }) }}><Heart size={17} /> {isWishlisted(product.id) ? 'Saved' : 'Save'}</button></div>
        <div className="product-perks"><span><Truck size={18} /> Free shipping over ₹1,999</span><span><ShieldCheck size={18} /> Secure checkout with COD</span></div>
      </div>
    </div>
    <div className="product-review-layout">
      <div>
        {user && eligiblePurchases.length > 0
          ? <section className="write-review-panel"><span className="eyebrow">Verified purchase</span><h2>Share your experience</h2><ReviewForm key={`${id}-${initialOrderItemId || 'purchase'}`} productId={id} purchases={eligiblePurchases} initialOrderItemId={initialOrderItemId} onSubmitted={async (_review, orderItemId) => {
            setEligiblePurchases((current) => current.filter((purchase) => purchase.id !== orderItemId))
            setHasReviewedProduct(true)
            const { data, error: refreshError } = await supabase.from('products').select('rating,review_count').eq('id', id).single()
            if (refreshError) console.error('Unable to refresh product rating:', refreshError.message)
            else setProduct((current) => ({ ...current, ...data }))
            const { data: latestReviews, error: listError } = await supabase.from('product_reviews_public').select('id,product_id,rating,comment,created_at').eq('product_id', id).order('created_at', { ascending: false }).limit(50)
            if (listError) setReviewsError(listError.message)
            else setReviews(latestReviews || [])
          }} /></section>
          : user
            ? <div className="purchase-review-note"><ShieldCheck size={18} /><span>{hasReviewedProduct ? 'You have already reviewed every active purchase of this product.' : 'Reviews are available for products in your active orders. Each purchase can be reviewed once.'}</span></div>
            : <div className="purchase-review-note"><ShieldCheck size={18} /><span><Link to="/login" state={{ from: `/product/${id}` }}>Sign in</Link> with the account used for your purchase to leave a verified review.</span></div>}
      </div>
      <div>{reviewsError && <Notice>{reviewsError}</Notice>}<ProductReviews reviews={reviews} loading={reviewsLoading} rating={product.rating} reviewCount={product.review_count} /></div>
    </div>
    {related.length > 0 && <section className="section-space"><div className="section-heading"><div><span className="eyebrow">More to love</span><h2>Related finds</h2></div></div><div className="product-grid">{related.map((item) => <ProductCard key={item.id} product={item} onMessage={setMessage} />)}</div></section>}
  </div>
}
