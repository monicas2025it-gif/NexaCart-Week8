import { useEffect, useState } from 'react'
import { ArrowUpRight, PackageCheck, Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../services/supabase'
import { date, money } from '../utils/format'
import { EmptyState, Loading, Notice } from '../components/Feedback'
import CancelOrderButton from '../components/CancelOrderButton'

export default function OrdersPage() {
  const { user } = useAuth()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  useEffect(() => {
    let active = true
    supabase.from('orders').select('id,order_number,status,total_amount,created_at,order_items(id,product_id,quantity,product_name)').eq('user_id', user.id).order('created_at', { ascending: false })
      .then(({ data, error: requestError }) => { if (!active) return; setOrders(data || []); setError(requestError?.message || ''); setLoading(false) })
    return () => { active = false }
  }, [user.id])
  return <div className="container shopping-page"><div className="page-title-block"><span className="eyebrow">Your NexaCart journey</span><h1>My orders</h1><p>Keep an eye on every order, from here to your doorstep.</p></div>
    {notice && <Notice kind="success">{notice}</Notice>}
    {loading ? <Loading /> : error ? <Notice>{error}</Notice> : orders.length ? <div className="orders-list">{orders.map((order) => <article className="order-card" key={order.id}>
      <div className="order-card-top"><div><span className="eyebrow">Order {order.order_number}</span><h3>{date(order.created_at)}</h3></div><span className={`status-pill status-${order.status}`}>{order.status}</span></div>
      <div className="order-card-bottom"><span><PackageCheck size={17} /> {order.order_items?.length || 0} item(s) · {order.order_items?.map((item) => item.product_name).slice(0, 2).join(', ')}</span><strong>{money(order.total_amount)}</strong></div>
      {order.status !== 'cancelled' && <div className="order-product-actions">{order.order_items?.filter((item) => item.product_id).map((item) => <Link className="order-action-link" to={`/product/${item.product_id}?reviewOrderItem=${item.id}`} key={item.id}><Star size={14} /> Review {item.product_name}</Link>)}</div>}
      <div className="order-card-actions"><Link className="order-details-link" to={`/orders/${order.id}`}>Order details <ArrowUpRight size={15} /></Link><CancelOrderButton order={order} onCancelled={() => { setOrders((current) => current.map((item) => item.id === order.id ? { ...item, status: 'cancelled' } : item)); setNotice(`Order ${order.order_number} cancelled.`) }} /></div>
    </article>)}</div> : <EmptyState title="No orders yet">Your next good find is just around the corner.<Link className="button button-dark" to="/products">Start exploring</Link></EmptyState>}
  </div>
}
