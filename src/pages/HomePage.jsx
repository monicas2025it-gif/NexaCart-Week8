import { useEffect, useState } from 'react'
import { ArrowRight, ArrowUpRight, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { EmptyState, Loading, Notice } from '../components/Feedback'
import { supabase } from '../services/supabase'
import { useProducts } from '../hooks/useProducts'

const categoryColors = ['#e5e9f5', '#f5e8e2', '#e9efe5', '#f6eddb', '#e8e4f2', '#dcebea', '#f3e3ed']

export default function HomePage() {
  const { products, loading, error } = useProducts({ limit: 8, sort: 'popular' })
  const { products: newArrivals, loading: arrivalsLoading } = useProducts({ limit: 4, sort: 'newest' })
  const { products: recommendations, loading: recommendationsLoading } = useProducts({ limit: 4, featured: true })
  const [categories, setCategories] = useState([])
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!supabase) return
    supabase.from('categories').select('*').eq('is_active', true).order('sort_order').then(({ data, error: err }) => {
      if (err) console.error('Unable to load categories:', err.message)
      setCategories(data || [])
    })
  }, [])

  return (
    <div>
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="hero-kicker"><Sparkles size={15} /> A little something for every day</span>
            <h1>Find your next<br /><em>favorite thing.</em></h1>
            <p>From clever everyday essentials to small indulgences, meet the finds you didn't know you were looking for.</p>
            <Link to="/products" className="button button-dark">Explore the collection <ArrowRight size={17} /></Link>
            <div className="hero-proof"><span>Curated with care</span><i /> <span>Made for real life</span><i /> <span>Always a good find</span></div>
          </div>
          <div className="hero-art">
            <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
            <div className="hero-art-card"><img src="https://images.unsplash.com/photo-1490312278390-ab64016e0aa9?auto=format&fit=crop&w=800&q=85" alt="Curated home and lifestyle essentials" /></div>
            <div className="hero-floating-note"><span>THE EVERYDAY EDIT</span><strong>Good things<br />live here.</strong><Link to="/products">Shop the edit <ArrowUpRight size={14} /></Link></div>
            <div className="hero-number">01<span> / 07</span></div>
          </div>
        </div>
      </section>
      <section className="container category-section section-space">
        <div className="section-heading"><div><span className="eyebrow">A world of good finds</span><h2>Shop by category</h2></div><Link to="/products" className="text-link">Explore all <ArrowRight size={16} /></Link></div>
        <div className="category-grid">
          {categories.map((category, index) => (
            <Link to={`/products?category=${category.id}`} className="category-tile" key={category.id} style={{ backgroundColor: categoryColors[index % categoryColors.length] }}>
              {category.image_url ? <img src={category.image_url} alt="" /> : <span className="category-letter">{category.name?.slice(0, 1)}</span>}
              <span className="category-label">{category.name}<ArrowUpRight size={15} /></span>
            </Link>
          ))}
          {categories.length === 0 && !supabase && <div className="muted-copy">Connect Supabase to load your live categories.</div>}
        </div>
      </section>
      <section className="featured-band">
        <div className="container featured-inner"><div><span className="eyebrow">A little something extra</span><h2>Good finds.<br />Free delivery.</h2><p>Enjoy free shipping when your bag reaches ₹1,999. No code, just good things on their way.</p><Link to="/products" className="button button-light">Find your favorites <ArrowRight size={16} /></Link></div><img src="https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?auto=format&fit=crop&w=1000&q=85" alt="Warm light across a thoughtfully styled home" /></div>
      </section>
      <section className="container section-space">
        <div className="section-heading"><div><span className="eyebrow">Picked for you</span><h2>Trending right now</h2><p>The good stuff everyone's talking about.</p></div><Link to="/products?sort=popular" className="text-link">View the edit <ArrowRight size={16} /></Link></div>
        {message && <Notice kind={message.kind}>{message.text}</Notice>}
        {error && <Notice>{error}</Notice>}
        {loading ? <Loading /> : products.length ? <div className="product-grid">{products.map((product) => <ProductCard key={product.id} product={product} onMessage={setMessage} />)}</div> : <EmptyState title="Your next favorite is waiting">Products added in your NexaCart catalog will appear here.</EmptyState>}
      </section>
      <section className="container section-space home-secondary-section"><div className="section-heading"><div><span className="eyebrow">The ones customers come back for</span><h2>Best sellers</h2></div><Link to="/products?sort=popular" className="text-link">Shop best sellers <ArrowRight size={16} /></Link></div>{loading ? <Loading /> : products.length ? <div className="product-grid">{products.slice(0, 4).map((product) => <ProductCard key={`best-${product.id}`} product={product} onMessage={setMessage} />)}</div> : <p className="muted-copy">Best sellers will appear as customers discover the catalog.</p>}</section>
      <section className="container section-space home-secondary-section"><div className="section-heading"><div><span className="eyebrow">Fresh from the shelves</span><h2>New arrivals</h2></div><Link to="/products?sort=newest" className="text-link">See what's new <ArrowRight size={16} /></Link></div>{arrivalsLoading ? <Loading /> : newArrivals.length ? <div className="product-grid">{newArrivals.map((product) => <ProductCard key={product.id} product={product} onMessage={setMessage} />)}</div> : <p className="muted-copy">New products added to your store will show up here.</p>}</section>
      <section className="container section-space home-secondary-section"><div className="section-heading"><div><span className="eyebrow">A few things we think you'll love</span><h2>Recommended for you</h2></div><Link to="/products" className="text-link">Explore everything <ArrowRight size={16} /></Link></div>{recommendationsLoading ? <Loading /> : recommendations.length ? <div className="product-grid">{recommendations.map((product) => <ProductCard key={product.id} product={product} onMessage={setMessage} />)}</div> : <p className="muted-copy">We’ll have suggestions for you as the catalog grows.</p>}</section>
      <section className="newsletter-section"><div className="container newsletter-inner"><div><span className="eyebrow">The NexaCart note</span><h2>A good find, every<br />day of the week.</h2><p>Discover new arrivals, thoughtful picks and little reasons to smile.</p></div><Link to="/products?sort=newest" className="button button-dark">Explore new arrivals <ArrowRight size={16} /></Link></div></section>
    </div>
  )
}
