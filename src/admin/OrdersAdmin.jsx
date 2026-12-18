import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { supabase } from '../services/supabase'
import { date, money } from '../utils/format'
import { Loading, Notice } from '../components/Feedback'

const statuses = ['processing', 'shipped', 'delivered', 'cancelled']
export default function OrdersAdmin() {
  const [orders, setOrders] = useState([])
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [selected, setSelected] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState({ kind: '', text: '' })
  async function load() {
    const { data, error } = await supabase.from('orders').select('*,order_items(id,product_name,quantity)').order('created_at', { ascending: false })
    if (error) setNotice({ kind: 'error', text: error.message })
    setOrders(data || []); setLoading(false)
  }
  useEffect(() => { load() }, [])
  async function updateStatus(order, next) {
    const { error } = await supabase.from('orders').update({ status: next }).eq('id', order.id)
    if (error) setNotice({ kind: 'error', text: error.message })
    else { setNotice({ kind: 'success', text: `Order ${order.order_number} marked ${next}.` }); await load() }
  }
  if (loading) return <Loading />
  const filtered = orders.filter((order) => `${order.order_number} ${order.shipping_name} ${order.user_id}`.toLowerCase().includes(search.toLowerCase()) && (!status || order.status === status))
  return <div><div className="admin-page-heading"><div><span className="eyebrow">Every order, one place</span><h1>Orders</h1><p>Review purchases and keep customers up to date.</p></div></div>{notice.text && <Notice kind={notice.kind}>{notice.text}</Notice>}
    <section className="admin-panel"><div className="table-toolbar"><h2>All orders <span className="small-count">{filtered.length}</span></h2><div className="toolbar-filters"><label className="table-search"><Search size={16} /><input placeholder="Search order or customer" value={search} onChange={(e) => setSearch(e.target.value)} /></label><select value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{statuses.map((item) => <option key={item}>{item}</option>)}</select></div></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>ORDER</th><th>CUSTOMER</th><th>DATE</th><th>ITEMS</th><th>TOTAL</th><th>STATUS</th><th>UPDATE STATUS</th></tr></thead><tbody>{filtered.map((order) => <tr key={order.id}><td><button className="table-link" onClick={() => setSelected(order)}><b>{order.order_number}</b></button></td><td>{order.shipping_name}</td><td>{date(order.created_at)}</td><td>{order.order_items?.reduce((sum, item) => sum + item.quantity, 0) || 0}</td><td>{money(order.total_amount)}</td><td><span className={`status-pill status-${order.status}`}>{order.status}</span></td><td><select value={order.status} onChange={(e) => updateStatus(order, e.target.value)}>{statuses.map((item) => <option key={item} disabled={(item === 'cancelled' && order.status !== 'processing') || (order.status === 'cancelled' && item !== 'cancelled')}>{item}</option>)}</select></td></tr>)}{filtered.length === 0 && <tr><td colSpan="7">No matching orders.</td></tr>}</tbody></table></div></section>
    {selected && <section className="admin-panel selected-order-panel"><div className="panel-heading"><div><span className="eyebrow">Order details</span><h2>{selected.order_number}</h2></div><button className="table-link" onClick={() => setSelected(null)}>Close</button></div><div className="selected-order-summary"><div><span>Customer</span><b>{selected.shipping_name}</b></div><div><span>Phone</span><b>{selected.phone}</b></div><div><span>Delivery address</span><b>{[selected.address_line, selected.city, selected.state, selected.postal_code].filter(Boolean).join(', ')}</b></div><div><span>Payment</span><b>Cash on Delivery</b></div><div><span>Placed</span><b>{date(selected.created_at)}</b></div></div><h3>Items</h3>{selected.order_items?.map((item) => <div className="customer-order" key={item.id}><span>{item.product_name}<small>SKU {item.sku || '—'} · Qty {item.quantity} · {money(item.unit_price)} each</small></span><b>{money(item.unit_price * item.quantity)}</b></div>)}</section>}
  </div>
}
