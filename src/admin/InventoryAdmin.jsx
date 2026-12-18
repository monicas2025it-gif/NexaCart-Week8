import { useEffect, useState } from 'react'
import { Edit3, Search } from 'lucide-react'
import { supabase } from '../services/supabase'
import { imageUrl, money } from '../utils/format'
import { Loading, Notice } from '../components/Feedback'

export default function InventoryAdmin() {
  const [products, setProducts] = useState([])
  const [search, setSearch] = useState('')
  const [stockFilter, setStockFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState({ kind: '', text: '' })
  async function load() {
    const { data, error } = await supabase.from('products').select('*,category:categories(name)').order('stock_quantity')
    if (error) setNotice({ kind: 'error', text: error.message })
    setProducts(data || []); setLoading(false)
  }
  useEffect(() => { load() }, [])
  async function changeStock(product) {
    const value = window.prompt(`Set stock quantity for ${product.name}:`, product.stock_quantity)
    if (value === null) return
    const quantity = Number(value)
    if (!Number.isInteger(quantity) || quantity < 0) { setNotice({ kind: 'error', text: 'Stock must be a whole number greater than or equal to zero.' }); return }
    const { error } = await supabase.from('products').update({ stock_quantity: quantity }).eq('id', product.id)
    if (error) setNotice({ kind: 'error', text: error.message })
    else { setNotice({ kind: 'success', text: `Stock updated for ${product.name}.` }); await load() }
  }
  if (loading) return <Loading />
  const filtered = products.filter((product) => {
    const matchSearch = `${product.name} ${product.sku || ''} ${product.category?.name || ''}`.toLowerCase().includes(search.toLowerCase())
    const matchStock = stockFilter === 'low' ? product.stock_quantity > 0 && product.stock_quantity <= 5 : stockFilter === 'out' ? product.stock_quantity === 0 : true
    return matchSearch && matchStock
  })
  return <div><div className="admin-page-heading"><div><span className="eyebrow">Always know what's on hand</span><h1>Inventory</h1><p>Keep an eye on available stock and catch low levels early.</p></div><div className="inventory-counters"><span>{products.filter((item) => item.stock_quantity === 0).length} out of stock</span><span>{products.filter((item) => item.stock_quantity > 0 && item.stock_quantity <= 5).length} low stock</span></div></div>{notice.text && <Notice kind={notice.kind}>{notice.text}</Notice>}
    <section className="admin-panel"><div className="table-toolbar"><h2>Stock overview <span className="small-count">{filtered.length}</span></h2><div className="toolbar-filters"><label className="table-search"><Search size={16} /><input placeholder="Search product, SKU or category" value={search} onChange={(e) => setSearch(e.target.value)} /></label><select value={stockFilter} onChange={(e) => setStockFilter(e.target.value)}><option value="">All stock</option><option value="low">Low stock (1–5)</option><option value="out">Out of stock</option></select></div></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>PRODUCT</th><th>SKU</th><th>CATEGORY</th><th>PRICE</th><th>AVAILABLE</th><th>STOCK STATUS</th><th>ACTION</th></tr></thead><tbody>{filtered.map((product) => <tr key={product.id}><td><div className="table-product">{imageUrl(product) ? <img src={imageUrl(product)} alt="" /> : <span className="table-product-placeholder">N</span>}<b>{product.name}</b></div></td><td>{product.sku || '—'}</td><td>{product.category?.name || '—'}</td><td>{money(product.price)}</td><td><b>{product.stock_quantity}</b></td><td><span className={`stock-status ${product.stock_quantity === 0 ? 'stock-zero' : product.stock_quantity <= 5 ? 'stock-low' : 'stock-ok'}`}><i />{product.stock_quantity === 0 ? 'Out of stock' : product.stock_quantity <= 5 ? 'Low stock' : 'In stock'}</span></td><td><button className="row-action-text" onClick={() => changeStock(product)}><Edit3 size={14} /> Update</button></td></tr>)}</tbody></table></div></section>
  </div>
}
