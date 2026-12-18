import { useEffect, useState } from 'react'
import { Edit3, ImagePlus, Plus, Search, Trash2, X } from 'lucide-react'
import { supabase } from '../services/supabase'
import { imageUrl, money } from '../utils/format'
import { Loading, Notice } from '../components/Feedback'

const blank = { name: '', sku: '', description: '', price: '', stock_quantity: '0', category_id: '', image_url: '', is_active: true, is_featured: false }
function storageImagePath(url) {
  if (!url) return null
  const marker = '/storage/v1/object/public/product-images/'
  const start = url.indexOf(marker)
  return start < 0 ? null : decodeURIComponent(url.slice(start + marker.length))
}

export default function ProductsAdmin() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState(blank)
  const [editing, setEditing] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState({ kind: '', text: '' })
  const [file, setFile] = useState(null)
  const [imageBusy, setImageBusy] = useState(false)

  async function load() {
    const [productResult, categoryResult] = await Promise.all([
      supabase.from('products').select('*,category:categories(name)').order('created_at', { ascending: false }),
      supabase.from('categories').select('id,name').order('sort_order'),
    ])
    if (productResult.error || categoryResult.error) setNotice({ kind: 'error', text: productResult.error?.message || categoryResult.error?.message })
    setProducts(productResult.data || [])
    setCategories(categoryResult.data || [])
    setLoading(false)
  }
  useEffect(() => { load() }, [])
  function startEdit(product) {
    setEditing(product.id)
    setForm({ name: product.name, sku: product.sku || '', description: product.description || '', price: String(product.price), stock_quantity: String(product.stock_quantity), category_id: product.category_id || '', image_url: product.image_url || '', is_active: product.is_active, is_featured: product.is_featured })
    setShowForm(true)
  }
  function startNew() { setEditing(null); setForm(blank); setFile(null); setShowForm(true) }
  async function uploadImage() {
    if (!file) return
    setImageBusy(true); setNotice({ kind: '', text: '' })
    const path = `${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '-')}`
    const { error } = await supabase.storage.from('product-images').upload(path, file, { upsert: false })
    setImageBusy(false)
    if (error) { setNotice({ kind: 'error', text: error.message }); return }
    const { data } = supabase.storage.from('product-images').getPublicUrl(path)
    setForm((current) => ({ ...current, image_url: data.publicUrl }))
    setNotice({ kind: 'success', text: 'Image uploaded. Save the product to publish it.' })
  }
  async function save(event) {
    event.preventDefault(); setBusy(true); setNotice({ kind: '', text: '' })
    const previousImage = editing ? products.find((product) => product.id === editing)?.image_url : null
    const payload = { ...form, price: Number(form.price), stock_quantity: Number(form.stock_quantity), category_id: form.category_id || null, sku: form.sku.trim() || null }
    const result = editing
      ? await supabase.from('products').update(payload).eq('id', editing)
      : await supabase.from('products').insert(payload)
    setBusy(false)
    if (result.error) { setNotice({ kind: 'error', text: result.error.message }); return }
    let successMessage = editing ? 'Product updated.' : 'Product created.'
    let cleanupError = null
    const oldImagePath = previousImage && previousImage !== form.image_url ? storageImagePath(previousImage) : null
    if (oldImagePath) {
      const cleanupResult = await supabase.storage.from('product-images').remove([oldImagePath])
      cleanupError = cleanupResult.error
      if (cleanupError) successMessage += ` The previous image could not be removed: ${cleanupError.message}`
    }
    setNotice({ kind: cleanupError ? 'error' : 'success', text: successMessage })
    setShowForm(false); setEditing(null); setForm(blank); setFile(null); await load()
  }
  async function remove(product) {
    if (!window.confirm(`Delete “${product.name}”? Existing order history will keep its snapshot.`)) return
    const { error } = await supabase.from('products').delete().eq('id', product.id)
    if (error) setNotice({ kind: 'error', text: error.message })
    else {
      const paths = [...new Set([product.image_url, ...(product.image_urls || [])].map(storageImagePath).filter(Boolean))]
      const { error: cleanupError } = paths.length ? await supabase.storage.from('product-images').remove(paths) : { error: null }
      setNotice(cleanupError
        ? { kind: 'error', text: `Product deleted, but its storage image could not be removed: ${cleanupError.message}` }
        : { kind: 'success', text: 'Product deleted.' })
      await load()
    }
  }
  const filtered = products.filter((product) => `${product.name} ${product.sku || ''}`.toLowerCase().includes(search.toLowerCase()))
  if (loading) return <Loading />
  return <div><div className="admin-page-heading"><div><span className="eyebrow">Your catalog</span><h1>Products</h1><p>Create and maintain your product listings.</p></div><button className="button button-dark" onClick={startNew}><Plus size={16} /> Add product</button></div>
    {notice.text && <Notice kind={notice.kind}>{notice.text}</Notice>}
    {showForm && <div className="admin-panel editor-panel"><div className="panel-heading"><div><span className="eyebrow">{editing ? 'Edit listing' : 'New listing'}</span><h2>{editing ? 'Update product' : 'Add a product'}</h2></div><button className="icon-button" onClick={() => setShowForm(false)} aria-label="Close"><X size={18} /></button></div><form onSubmit={save}><div className="form-grid">
      <label className="form-field span-two">Product name<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label><label className="form-field">SKU / product code<input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} /></label><label className="form-field">Category<select required value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}><option value="">Choose category</option>{categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}</select></label><label className="form-field">Price (₹)<input required type="number" min="0.01" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></label><label className="form-field">Available stock<input required type="number" min="0" step="1" value={form.stock_quantity} onChange={(e) => setForm({ ...form, stock_quantity: e.target.value })} /></label><label className="form-field span-two">Description<textarea rows="3" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label><div className="form-field span-two"><span>Product image</span><div className="upload-row"><input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} /><button type="button" className="button button-outline" disabled={!file || imageBusy} onClick={uploadImage}><ImagePlus size={16} /> {imageBusy ? 'Uploading…' : 'Upload to Storage'}</button></div>{form.image_url && <div className="image-preview"><img src={form.image_url} alt="Product preview" /><span>Image attached</span></div>}</div><label className="toggle-field"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /> Available in store</label><label className="toggle-field"><input type="checkbox" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} /> Featured product</label>
    </div><div className="editor-actions"><button type="button" className="button button-outline" onClick={() => setShowForm(false)}>Cancel</button><button className="button button-dark" disabled={busy}>{busy ? 'Saving…' : 'Save product'}</button></div></form></div>}
    <section className="admin-panel"><div className="table-toolbar"><div><h2>All products <span className="small-count">{filtered.length}</span></h2></div><label className="table-search"><Search size={16} /><input placeholder="Search products or SKU" value={search} onChange={(e) => setSearch(e.target.value)} /></label></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>PRODUCT</th><th>SKU</th><th>CATEGORY</th><th>PRICE</th><th>STOCK</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>{filtered.map((product) => <tr key={product.id}><td><div className="table-product">{imageUrl(product) ? <img src={imageUrl(product)} alt="" /> : <span className="table-product-placeholder">N</span>}<b>{product.name}</b></div></td><td>{product.sku || '—'}</td><td>{product.category?.name || '—'}</td><td>{money(product.price)}</td><td>{product.stock_quantity}</td><td><span className={`status-pill ${product.is_active ? 'status-delivered' : 'status-cancelled'}`}>{product.is_active ? 'Active' : 'Hidden'}</span></td><td><div className="row-actions"><button onClick={() => startEdit(product)} aria-label="Edit"><Edit3 size={15} /></button><button onClick={() => remove(product)} aria-label="Delete"><Trash2 size={15} /></button></div></td></tr>)}{filtered.length === 0 && <tr><td colSpan="7">No products match your search.</td></tr>}</tbody></table></div></section>
  </div>
}
