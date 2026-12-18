import { useState } from 'react'
import { Heart } from 'lucide-react'
import { Link } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { EmptyState, Notice } from '../components/Feedback'
import { useAuth } from '../context/AuthContext'
import { useShop } from '../context/ShopContext'

export default function WishlistPage() {
  const { user } = useAuth()
  const { wishlist, addToCart, toggleWishlist } = useShop()
  const [message, setMessage] = useState('')
  if (!user) return <div className="container shopping-page"><EmptyState title="Keep your favorite finds close">Sign in to save items to your wishlist and pick them up later.<Link className="button button-dark" to="/login">Sign in to continue</Link></EmptyState></div>
  async function moveAll() {
    for (const item of wishlist) {
      if (item.product?.stock_quantity > 0) {
        const result = await addToCart(item.product)
        if (result.error) { setMessage({ kind: 'error', text: result.error }); return }
      }
    }
    setMessage({ kind: 'success', text: 'Available favorites were added to your bag.' })
  }
  return <div className="container shopping-page"><div className="page-title-block"><span className="eyebrow">The ones you love</span><h1>Your wishlist <span>({wishlist.length})</span></h1></div>
    {message && <Notice kind={message.kind}>{message.text}</Notice>}
    {wishlist.length ? <><div className="wishlist-toolbar"><span>Come back to your favorites whenever you're ready.</span><button className="button button-outline" onClick={moveAll}>Move available items to bag</button></div><div className="product-grid">{wishlist.map((item) => item.product && <div key={item.id} className="wishlist-product"><ProductCard product={item.product} onMessage={setMessage} /><button className="wishlist-remove" onClick={async () => { const result = await toggleWishlist(item.product); setMessage({ kind: result.error ? 'error' : 'success', text: result.error || 'Removed from wishlist.' }) }}><Heart size={15} /> Remove</button></div>)}</div></> : <EmptyState title="Your wishlist is ready for inspiration">Tap the heart on a product to save it here.<Link className="button button-dark" to="/products">Explore products</Link></EmptyState>}
  </div>
}
