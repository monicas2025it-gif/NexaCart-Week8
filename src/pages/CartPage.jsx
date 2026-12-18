import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useShop } from '../context/ShopContext'
import { EmptyState, Notice } from '../components/Feedback'
import { imageUrl, money } from '../utils/format'
import { useState } from 'react'

export default function CartPage() {
  const { cart, cartTotal, shippingThreshold, setQuantity, removeFromCart } = useShop()
  const [error, setError] = useState('')
  async function change(action) {
    const result = await action()
    setError(result?.error || '')
  }
  return <div className="container shopping-page">
    <div className="page-title-block"><span className="eyebrow">Saved for your day</span><h1>Your shopping bag <span>({cart.reduce((sum, item) => sum + item.quantity, 0)})</span></h1></div>
    <Notice>{error}</Notice>
    {!cart.length ? <EmptyState title="Your bag is taking a breather"><ShoppingBag size={21} /><p>Find something that feels just right.</p><Link className="button button-dark" to="/products">Browse the collection <ArrowRight size={16} /></Link></EmptyState> :
      <div className="cart-layout"><div className="cart-items">{cart.map((item) => {
        const product = item.product
        if (!product) return null
        return <article className="cart-item" key={item.id}><Link to={`/product/${product.id}`} className="cart-image">{imageUrl(product) ? <img src={imageUrl(product)} alt={product.name} /> : <span>NexaCart</span>}</Link><div className="cart-item-info"><span className="eyebrow">{product.category?.name}</span><Link to={`/product/${product.id}`}><h3>{product.name}</h3></Link><span className={`stock-note ${product.stock_quantity < item.quantity ? 'out' : ''}`}>{product.stock_quantity < item.quantity ? 'Stock changed — adjust quantity' : 'In stock'}</span><div className="cart-item-controls"><div className="quantity-control"><button aria-label="Decrease quantity" onClick={() => change(() => setQuantity(item, item.quantity - 1))}><Minus size={14} /></button><b>{item.quantity}</b><button aria-label="Increase quantity" disabled={item.quantity >= product.stock_quantity} onClick={() => change(() => setQuantity(item, item.quantity + 1))}><Plus size={14} /></button></div><button className="remove-button" onClick={() => change(() => removeFromCart(item.id))}><Trash2 size={15} /> Remove</button></div></div><strong className="cart-line-price">{money(product.price * item.quantity)}</strong></article>
      })}</div><aside className="summary-card"><h2>Order summary</h2><div className="summary-row"><span>Subtotal</span><span>{money(cartTotal)}</span></div><div className="summary-row"><span>Shipping</span><span>{cartTotal >= shippingThreshold ? 'Free' : 'Calculated at checkout'}</span></div><div className="summary-row"><span>Payment</span><span>Cash on Delivery</span></div><div className="summary-total"><span>Total</span><strong>{money(cartTotal)}</strong></div><Link className="button button-dark full-button" to="/checkout">Continue to checkout <ArrowRight size={16} /></Link><Link className="continue-shopping" to="/products">Continue shopping</Link></aside></div>}
  </div>
}
