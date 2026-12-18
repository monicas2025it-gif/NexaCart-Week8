import { useEffect, useMemo, useState } from 'react'
import { SlidersHorizontal, X } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { EmptyState, Loading, Notice } from '../components/Feedback'
import { useProducts } from '../hooks/useProducts'
import { supabase } from '../services/supabase'

export default function ProductsPage() {
  const [params, setParams] = useSearchParams()
  const [categories, setCategories] = useState([])
  const [sort, setSort] = useState(params.get('sort') || 'newest')
  const [pageSize, setPageSize] = useState(12)
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [message, setMessage] = useState('')
  const categoryId = params.get('category') || ''
  const search = params.get('search') || ''
  const { products, loading, error } = useProducts({ categoryId, search, sort, minPrice, maxPrice, limit: pageSize })
  const title = useMemo(() => search ? `Search: “${search}”` : categories.find((category) => category.id === categoryId)?.name || 'All the good things', [search, categoryId, categories])

  useEffect(() => {
    if (!supabase) return
    supabase.from('categories').select('id,name').eq('is_active', true).order('sort_order').then(({ data }) => setCategories(data || []))
  }, [])
  useEffect(() => { setSort(params.get('sort') || 'newest') }, [params])
  useEffect(() => { setPageSize(12) }, [categoryId, search, minPrice, maxPrice, sort])

  return (
    <div className="container catalog-page">
      <div className="catalog-heading"><div><span className="eyebrow">Your next good find</span><h1>{title}</h1><p>{loading ? 'Finding your favorites…' : `${products.length} thoughtfully picked ${products.length === 1 ? 'item' : 'items'}`}</p></div><span className="catalog-count"><SlidersHorizontal size={17} /> Refine your search</span></div>
      <div className="catalog-layout">
        <aside className="filter-panel">
          <div className="filter-heading"><h3>Filters</h3><button onClick={() => { setParams({}); setMinPrice(''); setMaxPrice(''); setSort('newest') }}>Clear all</button></div>
          <label className="field-label">Category</label>
          <select value={categoryId} onChange={(event) => { const next = new URLSearchParams(params); event.target.value ? next.set('category', event.target.value) : next.delete('category'); setParams(next) }}>
            <option value="">All categories</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
          <label className="field-label">Price range (₹)</label>
          <div className="price-fields"><input type="number" min="0" placeholder="Min" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} /><span>—</span><input type="number" min="0" placeholder="Max" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} /></div>
          <label className="field-label">Sort by</label>
          <select value={sort} onChange={(e) => setSort(e.target.value)}><option value="newest">Newest first</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="popular">Most popular</option></select>
          {(search || categoryId) && <button className="clear-filter" onClick={() => setParams({})}><X size={14} /> Remove search filters</button>}
        </aside>
        <div className="catalog-results">
          {message && <Notice kind={message.kind}>{message.text}</Notice>}
          {error && <Notice>{error}</Notice>}
          {loading ? <Loading /> : products.length ? <><div className="product-grid">{products.map((product) => <ProductCard key={product.id} product={product} onMessage={setMessage} />)}</div>{products.length === pageSize && <button className="button button-outline load-more" onClick={() => setPageSize((size) => size + 12)}>Load more products</button>}</> : <EmptyState title="No matches just yet">Try a different search or remove a filter to discover more.</EmptyState>}
        </div>
      </div>
    </div>
  )
}
