import { useEffect, useState } from 'react'
import { Edit3, Plus, Trash2, X } from 'lucide-react'
import { supabase } from '../services/supabase'
import { Loading, Notice } from '../components/Feedback'

export default function CategoriesAdmin() {
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState({ name: '', description: '', image_url: '' })
  const [editing, setEditing] = useState(null)
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState({ kind: '', text: '' })
  async function load() {
    const { data, error } = await supabase.from('categories').select('*').order('sort_order')
    if (error) setNotice({ kind: 'error', text: error.message })
    setCategories(data || []); setLoading(false)
  }
  useEffect(() => { load() }, [])
  function edit(category) {
    setEditing(category.id); setForm({ name: category.name, description: category.description || '', image_url: category.image_url || '' }); setShow(true)
  }
  async function save(event) {
    event.preventDefault()
    const payload = { ...form, slug: form.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') }
    const result = editing ? await supabase.from('categories').update(payload).eq('id', editing) : await supabase.from('categories').insert(payload)
    if (result.error) setNotice({ kind: 'error', text: result.error.message })
    else { setNotice({ kind: 'success', text: editing ? 'Category updated.' : 'Category created.' }); setShow(false); setEditing(null); setForm({ name: '', description: '', image_url: '' }); await load() }
  }
  async function remove(category) {
    if (!window.confirm(`Delete category “${category.name}”? Products assigned to it must be moved first.`)) return
    const { error } = await supabase.from('categories').delete().eq('id', category.id)
    if (error) setNotice({ kind: 'error', text: error.message })
    else { setNotice({ kind: 'success', text: 'Category deleted.' }); await load() }
  }
  if (loading) return <Loading />
  return <div><div className="admin-page-heading"><div><span className="eyebrow">Organize your storefront</span><h1>Categories</h1><p>Add or update the collections customers can browse.</p></div><button className="button button-dark" onClick={() => { setEditing(null); setForm({ name: '', description: '', image_url: '' }); setShow(true) }}><Plus size={16} /> Add category</button></div>
    {notice.text && <Notice kind={notice.kind}>{notice.text}</Notice>}
    {show && <div className="admin-panel editor-panel"><div className="panel-heading"><div><span className="eyebrow">{editing ? 'Update collection' : 'New collection'}</span><h2>{editing ? 'Edit category' : 'Add a category'}</h2></div><button className="icon-button" onClick={() => setShow(false)}><X size={18} /></button></div><form onSubmit={save}><div className="form-grid"><label className="form-field">Category name<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label><label className="form-field">Cover image URL<input type="url" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} /></label><label className="form-field span-two">Description<textarea rows="3" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label></div><div className="editor-actions"><button type="button" className="button button-outline" onClick={() => setShow(false)}>Cancel</button><button className="button button-dark">{editing ? 'Save changes' : 'Create category'}</button></div></form></div>}
    <section className="category-admin-grid">{categories.map((category) => <article className="category-admin-card" key={category.id}><div className="category-admin-image">{category.image_url ? <img src={category.image_url} alt="" /> : <span>{category.name[0]}</span>}</div><div><h3>{category.name}</h3><p>{category.description || 'A collection for your next great find.'}</p><small>{category.is_active ? 'Visible in store' : 'Hidden'}</small></div><div className="row-actions"><button onClick={() => edit(category)} aria-label="Edit category"><Edit3 size={15} /></button><button onClick={() => remove(category)} aria-label="Delete category"><Trash2 size={15} /></button></div></article>)}</section>
  </div>
}
