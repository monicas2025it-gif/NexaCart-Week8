import { useEffect, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, Boxes, IndianRupee, Package, ShoppingBag, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { supabase } from '../services/supabase'
import { date, money } from '../utils/format'
import { Loading, Notice } from '../components/Feedback'

export default function Dashboard({ analytics = false }) {
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let active = true
    async function load() {
      const results = await Promise.all([
        supabase.rpc('admin_dashboard_summary'),
        supabase.from('orders').select('id,total_amount,status,created_at,order_number').order('created_at', { ascending: false }).limit(6),
        supabase.from('products').select('id,name,sku,stock_quantity,price').eq('is_active', true).lte('stock_quantity', 5).order('stock_quantity').limit(4),
      ])
      const failed = results.find((result) => result.error)
      if (active) {
        setError(failed?.error?.message || '')
        setStats({
          summary: results[0].data || {},
          orders: results[1].data || [],
          lowStock: results[2].data || [],
        })
        setLoading(false)
      }
    }
    load().catch((error) => {
      if (!active) return
      setError(error.message || 'Unable to load the dashboard.')
      setLoading(false)
    })
    return () => { active = false }
  }, [])
  if (loading) return <Loading label="Loading your store overview…" />
  if (error) return <Notice>{error}</Notice>
  const orders = stats?.orders || []
  const lowStock = stats?.lowStock || []
  const summary = stats?.summary || {}
  const sales = Number(summary.total_sales || 0)
  const metrics = [
    { title: 'Total sales', value: money(sales), icon: IndianRupee, foot: 'From non-cancelled orders' },
    { title: 'Total orders', value: Number(summary.total_orders || 0), icon: ShoppingBag, foot: `${orders.filter((o) => o.status === 'processing').length} recent orders processing` },
    { title: 'Customers', value: Number(summary.total_customers || 0), icon: Users, foot: 'Registered customer accounts' },
    { title: 'Total products', value: Number(summary.total_products || 0), icon: Package, foot: `${Number(summary.low_stock_count || 0)} need a stock check` },
  ]
  return <div className="admin-dashboard"><div className="admin-page-heading"><div><span className="eyebrow">A clear view of your shop</span><h1>{analytics ? 'Sales analytics' : 'Good day, admin'} <span>✦</span></h1><p>{analytics ? 'A quick read on orders, sales and inventory.' : 'Here’s what’s happening with NexaCart today.'}</p></div><Link to="/admin/products" className="button button-dark">Manage products <ArrowUpRight size={16} /></Link></div>
    <div className="admin-metric-grid">{metrics.map(({ title, value, icon: Icon, foot }) => <article className="metric-card" key={title}><div className="metric-top"><span>{title}</span><span className="metric-icon"><Icon size={18} /></span></div><strong>{value}</strong><small>{foot}</small></article>)}</div>
    <div className="admin-panel-grid"><section className="admin-panel sales-panel"><div className="panel-heading"><div><span className="eyebrow">Business overview</span><h2>Recent sales</h2></div><span className="chart-period">All time</span></div><div className="sales-total"><strong>{money(sales)}</strong><span><ArrowUpRight size={14} /> Based on placed orders</span></div><div className="mini-chart" aria-label="Recent order totals"><div className="chart-lines"><i /><i /><i /><i /></div>{orders.slice(0, 7).reverse().map((order, index) => <div className="chart-column" key={order.id}><span style={{ height: `${Math.min(96, 16 + (Number(order.total_amount) / Math.max(sales, 1)) * 300)}%` }} /><small>{index + 1}</small></div>)}{orders.length === 0 && <span className="empty-chart">Sales will appear here after the first order.</span>}</div><div className="chart-legend"><span><i /> Order value</span><span>Recent orders</span></div></section>
      <section className="admin-panel inventory-panel"><div className="panel-heading"><div><span className="eyebrow">Stock watch</span><h2>Inventory overview</h2></div><Link to="/admin/inventory" className="text-link">View all <ArrowUpRight size={14} /></Link></div><div className="inventory-summary"><Boxes size={22} /><div><strong>{Number(summary.low_stock_count || 0)}</strong><span>products low on stock</span></div><span className="inventory-alert"><ArrowDownRight size={14} /> Check levels</span></div><div className="low-stock-list">{lowStock.slice(0, 4).map((product) => <div key={product.id}><span><b>{product.name}</b><small>SKU {product.sku || '—'}</small></span><em className={product.stock_quantity === 0 ? 'stock-zero' : ''}>{product.stock_quantity} left</em></div>)}{lowStock.length === 0 && <p className="muted-copy">Everything looks well stocked.</p>}</div></section></div>
    <section className="admin-panel recent-orders-panel"><div className="panel-heading"><div><span className="eyebrow">The latest activity</span><h2>Recent orders</h2></div><Link to="/admin/orders" className="text-link">All orders <ArrowUpRight size={14} /></Link></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>ORDER ID</th><th>DATE</th><th>STATUS</th><th>AMOUNT</th><th></th></tr></thead><tbody>{orders.slice(0, 6).map((order) => <tr key={order.id}><td><b>{order.order_number}</b></td><td>{date(order.created_at)}</td><td><span className={`status-pill status-${order.status}`}>{order.status}</span></td><td>{money(order.total_amount)}</td><td><Link to="/admin/orders" className="table-link">View</Link></td></tr>)}{orders.length === 0 && <tr><td colSpan="5">No orders yet. Once placed, they'll show up here.</td></tr>}</tbody></table></div></section>
  </div>
}
