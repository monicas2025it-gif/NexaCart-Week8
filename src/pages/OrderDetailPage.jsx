import { useEffect, useState } from 'react'
import { ArrowLeft, Check, Package, Star, Truck } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../services/supabase'
import { date, money } from '../utils/format'
import { EmptyState, Loading, Notice } from '../components/Feedback'
import CancelOrderButton from '../components/CancelOrderButton'
import ReturnRequestForm from '../components/ReturnRequestForm'

const statuses = ['processing', 'shipped', 'delivered']
export default function OrderDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const [order, setOrder] = useState(null)
  const [returns, setReturns] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  useEffect(() => {
    let active = true
    Promise.all([
      supabase.from('orders').select('*, order_items(*)').eq('id', id).eq('user_id', user.id).maybeSingle(),
      supabase.from('return_requests').select('id,order_item_id,reason,status').eq('order_id', id).eq('user_id', user.id),
    ]).then(([orderResult, returnResult]) => {
      if (!active) return
      setOrder(orderResult.data)
      setReturns(returnResult.data || [])
      setError(orderResult.error?.message || returnResult.error?.message || '')
      setLoading(false)
    }).catch((requestError) => {
      if (!active) return
      setError(requestError.message || 'Unable to load order details.')
      setLoading(false)
    })
    return () => { active = false }
  }, [id, user.id])
  if (loading) return <div className="container"><Loading /></div>
  if (error) return <div className="container"><Notice>{error}</Notice></div>
  if (!order) return <div className="container shopping-page"><EmptyState title="Order not found">This order may have been removed or doesn't belong to your account.<Link className="text-link" to="/orders">Back to your orders</Link></EmptyState></div>
  const cancelled = order.status === 'cancelled'
  return <div className="container shopping-page order-detail-page"><Link to="/orders" className="back-link"><ArrowLeft size={16} /> All orders</Link><div className="page-title-block order-detail-heading"><div><span className="eyebrow">Order {order.order_number}</span><h1>{order.status === 'delivered' ? 'Your order is delivered' : cancelled ? 'This order was cancelled' : 'Your order is on its way'}</h1><p>Placed on {date(order.created_at)} · Cash on Delivery</p></div><CancelOrderButton order={order} onCancelled={() => { setOrder((current) => ({ ...current, status: 'cancelled' })); setNotice('Your order has been cancelled.') }} /></div>
    {notice && <Notice kind="success">{notice}</Notice>}
    {cancelled ? <Notice>This order is cancelled. Please contact support if you have questions.</Notice> : <div className="tracking-steps">{statuses.map((status, index) => { const current = statuses.indexOf(order.status); return <div className={`tracking-step ${current >= index ? 'complete' : ''}`} key={status}><span>{current >= index ? <Check size={15} /> : index === 1 ? <Truck size={15} /> : <Package size={15} />}</span><b>{status[0].toUpperCase() + status.slice(1)}</b></div> })}</div>}
    <div className="order-detail-layout"><section className="order-lines"><h2>Items in your order</h2>{order.order_items?.map((item) => <div className="order-detail-item" key={item.id}><div className="order-line"><div><strong>{item.product_name}</strong><span>Quantity: {item.quantity} · {money(item.unit_price)} each</span></div><b>{money(item.unit_price * item.quantity)}</b></div>
      {order.status !== 'cancelled' && <div className="order-item-actions">{item.product_id && <Link className="order-action-link" to={`/product/${item.product_id}?reviewOrderItem=${item.id}`}><Star size={14} /> Review product</Link>}{order.status === 'delivered' && <ReturnRequestForm order={order} item={item} request={returns.find((request) => request.order_item_id === item.id)} onRequested={(request) => setReturns((current) => [...current, { ...request, order_item_id: item.id }])} />}</div>}
    </div>)}</section><aside className="summary-card"><h2>Delivery summary</h2><p>{order.shipping_name}</p><p>{order.address_line}<br />{order.city}, {order.state} {order.postal_code}</p><p>Phone: {order.phone}</p><div className="summary-total"><span>Total</span><strong>{money(order.total_amount)}</strong></div><span className={`status-pill status-${order.status}`}>{order.status}</span></aside></div>
  </div>
}
