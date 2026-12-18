import { Heart, ShoppingBag, Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useShop } from '../context/ShopContext'
import { imageUrl, money } from '../utils/format'

export default function ProductCard({ product, onMessage }) {
  const { addToCart, toggleWishlist, isWishlisted, busy } = useShop()
  const image = imageUrl(product)
  async function add(event) {
    event.preventDefault()
    const result = await addToCart(product)
    onMessage?.({ kind: result.error ? 'error' : 'success', text: result.error || 'Added to your cart.' })
  }
  async function wish(event) {
    event.preventDefault()
    const result = await toggleWishlist(product)
    onMessage?.({ kind: result.error ? 'error' : 'success', text: result.error || (isWishlisted(product.id) ? 'Removed from wishlist.' : 'Saved to wishlist.') })
  }
  return (
    <article className="product-card">
      <Link to={`/product/${product.id}`} className="product-image-wrap">
        {image ? <img src={image} alt={product.name} loading="lazy" /> : <div className="image-placeholder">NexaCart</div>}
        {product.is_featured && <span className="product-badge">Featured</span>}
      </Link>
      <button className={`icon-button wishlist-button ${isWishlisted(product.id) ? 'is-saved' : ''}`} onClick={wish} aria-label="Toggle wishlist">
        <Heart size={18} fill={isWishlisted(product.id) ? 'currentColor' : 'none'} />
      </button>
      <div className="product-info">
        <span className="eyebrow">{product.category?.name || 'NexaCart find'}</span>
        <Link to={`/product/${product.id}`} className="product-title">{product.name}</Link>
        <div className="rating"><Star size={14} fill="currentColor" /> {Number(product.rating || 0).toFixed(1)} <span>({product.review_count || 0})</span></div>
        <div className="product-bottom"><strong>{money(product.price)}</strong><button className="add-icon" onClick={add} disabled={busy || product.stock_quantity < 1} aria-label="Add to cart"><ShoppingBag size={17} /></button></div>
        <span className={`stock-note ${product.stock_quantity < 1 ? 'out' : ''}`}>{product.stock_quantity > 0 ? `${product.stock_quantity} in stock` : 'Out of stock'}</span>
      </div>
    </article>
  )
}
