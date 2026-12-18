import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { supabase } from '../services/supabase'
import { date, money } from '../utils/format'
import { Loading, Notice } from '../components/Feedback'

export default function CustomersAdmin() {
  const [customers, setCustomers] = useState([])
  const [orders, setOrders] = useState([])
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    Promise.all([
      supabase.from('profiles').select('*').eq('role', 'customer').order('created_at', { ascending: false }),
      supabase.from('orders').select('id,user_id,order_number,status,total_amount,created_at').order('created_at', { ascending: false }),
    ]).then(([customerResult, orderResult]) => {
      setError(customerResult.error?.message || orderResult.error?.message || '')
      setCustomers(customerResult.data || []); setOrders(orderResult.data || []); setLoading(false)
    })
  }, [])
  if (loading) return <Loading />
  const filtered = customers.filter((customer) => `${customer.full_name || ''} ${customer.email || ''} ${customer.id}`.toLowerCase().includes(search.toLowerCase()))
  const customerOrders = selected ? orders.filter((order) => order.user_id === selected.id) : []
  return <div><div className="admin-page-heading"><div><span className="eyebrow">People who make this possible</span><h1>Customers</h1><p>View customer profiles and order histories.</p></div></div>{error && <Notice>{error}</Notice>}
    <div className="admin-panel-grid customers-layout"><section className="admin-panel"><div className="table-toolbar"><h2>Customers <span className="small-count">{filtered.length}</span></h2><label className="table-search"><Search size={16} /><input placeholder="Search customer" value={search} onChange={(e) => setSearch(e.target.value)} /></label></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>CUSTOMER</th><th>JOINED</th><th>ORDERS</th><th></th></tr></thead><tbody>{filtered.map((customer) => <tr key={customer.id}><td><b>{customer.full_name || 'Customer'}</b><small className="table-subline">{customer.email || customer.id.slice(0, 8)}</small></td><td>{date(customer.created_at)}</td><td>{orders.filter((order) => order.user_id === customer.id).length}</td><td><button className="table-link" onClick={() => setSelected(customer)}>Details</button></td></tr>)}</tbody></table></div></section>
    <section className="admin-panel customer-detail">{selected ? <><div className="panel-heading"><div><span className="eyebrow">Customer profile</span><h2>{selected.full_name || 'Customer'}</h2></div><button className="table-link" onClick={() => setSelected(null)}>Close</button></div><p>{selected.email || selected.id}</p><div className="detail-pair"><span>Phone</span><b>{selected.phone || 'Not provided'}</b></div><div className="detail-pair"><span>Address</span><b>{[selected.address_line, selected.city, selected.state, selected.postal_code].filter(Boolean).join(', ') || 'Not provided'}</b></div><h3>Order history</h3>{customerOrders.length ? customerOrders.map((order) => <div className="customer-order" key={order.id}><span>{order.order_number}<small>{date(order.created_at)} · {order.status}</small></span><b>{money(order.total_amount)}</b></div>) : <p className="muted-copy">No orders placed yet.</p>}</> : <div className="customer-select-hint"><span className="empty-icon">✦</span><h3>Choose a customer</h3><p>Customer details and order history will appear here.</p></div>}</section></div>
  </div>
}
