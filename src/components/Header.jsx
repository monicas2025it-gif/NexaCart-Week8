import { useEffect, useState } from 'react'
import { Heart, Search, ShoppingBag, UserRound, Menu, X, ChevronDown } from 'lucide-react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useShop } from '../context/ShopContext'
import { supabase } from '../services/supabase'

export default function Header() {
  const { user, profile } = useAuth()
  const { itemCount, wishlist } = useShop()
  const [categories, setCategories] = useState([])
  const [search, setSearch] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    if (!supabase) return
    supabase.from('categories').select('id,name,slug').eq('is_active', true).order('sort_order')
      .then(({ data, error }) => {
        if (error) console.error('Unable to load categories:', error.message)
        setCategories(data || [])
      })
  }, [])

  function submitSearch(event) {
    event.preventDefault()
    navigate(`/products?search=${encodeURIComponent(search)}`)
    setMenuOpen(false)
  }

  return (
    <>
      <div className="announcement">Thoughtful finds, delivered to your door <span>✦</span> Free shipping on orders over ₹1,999</div>
      <header className="site-header">
        <div className="header-main container">
          <button className="icon-button mobile-menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Open menu">{menuOpen ? <X /> : <Menu />}</button>
          <Link to="/" className="brand"><span className="brand-mark">N</span><span>Nexa<span>Cart</span><small>FIND YOUR NEXT FAVORITE</small></span></Link>
          <form className="search-form" onSubmit={submitSearch}>
            <Search size={18} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products, brands and more" aria-label="Search products" />
            <button type="submit">Search</button>
          </form>
          <div className="header-actions">
            <Link to={user ? '/account' : '/login'} className="header-action"><UserRound size={20} /><span>{user ? profile?.full_name?.split(' ')[0] || 'Account' : 'Sign in'}<small>{user ? 'Your account' : 'Account'}</small></span></Link>
            <Link to="/wishlist" className="header-icon-link" aria-label="Wishlist"><Heart size={21} /><b>{wishlist.length}</b></Link>
            <Link to="/cart" className="header-icon-link cart-icon" aria-label="Shopping cart"><ShoppingBag size={21} /><b>{itemCount}</b></Link>
          </div>
        </div>
        <nav className={`category-nav ${menuOpen ? 'nav-open' : ''}`}>
          <div className="container nav-content">
            <NavLink to="/products" className="all-products-link">Shop all <ChevronDown size={14} /></NavLink>
            {categories.map((category) => <NavLink key={category.id} to={`/products?category=${category.id}`}>{category.name}</NavLink>)}
            <NavLink to="/products?sort=popular" className="nav-trending">Trending now</NavLink>
          </div>
        </nav>
      </header>
    </>
  )
}
