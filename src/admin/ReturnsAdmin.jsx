import { useEffect, useMemo, useState } from 'react'
import { RotateCcw, Search } from 'lucide-react'
import { supabase } from '../services/supabase'
import { date, money } from '../utils/format'
import { Loading, Notice } from '../components/Feedback'

const returnStatuses = ['requested', 'approved', 'rejected', 'refunded']

function nextStatuses(status) {
  if (status === 'requested') return ['approved', 'rejected']
  if (status === 'approved') return ['refunded']
  return []
}

export default function ReturnsAdmin() {
  const [returns, setReturns] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')
  const [notice, setNotice] = useState({ kind: '', text: '' })

  async function load() {
    try {
      const { data, error } = await supabase.from('return_requests')
        .select('id,order_id,order_item_id,user_id,product_id,quantity,reason,details,status,created_at,order:orders!return_requests_order_id_fkey(order_number,shipping_name,phone),item:order_items!return_requests_order_item_id_fkey(product_name,sku,unit_price)')
        .order('created_at', { ascending: false })
      if (error) throw error
      setReturns(data || [])
    } catch (error) {
      setNotice({ kind: 'error', text: error.message || 'Unable to load return requests.' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  async function updateStatus(request, nextStatus) {
    if (!returnStatuses.includes(nextStatus)) return
    setBusyId(request.id)
    setNotice({ kind: '', text: '' })
    const { error } = await supabase.from('return_requests').update({ status: nextStatus }).eq('id', request.id)
    setBusyId('')
    if (error) {
      setNotice({ kind: 'error', text: error.message })
      return
    }
    setNotice({ kind: 'success', text: `Return for ${request.item?.product_name || 'this item'} marked ${nextStatus}.` })
    await load()
  }

  const filtered = useMemo(() => returns.filter((request) => {
    const searchable = `${request.order?.order_number || ''} ${request.order?.shipping_name || ''} ${request.item?.product_name || ''} ${request.reason}`.toLowerCase()
    return searchable.includes(search.toLowerCase()) && (!statusFilter || request.status === statusFilter)
  }), [returns, search, statusFilter])

  if (loading) return <Loading label="Loading return requests…" />
  return <div className="returns-admin-page">
    <div className="admin-page-heading"><div><span className="eyebrow">Take care of your customers</span><h1>Returns management</h1><p>Review return requests and update their progress.</p></div><div className="return-count"><RotateCcw size={17} /> {returns.filter((item) => item.status === 'requested').length} awaiting review</div></div>
    {notice.text && <Notice kind={notice.kind}>{notice.text}</Notice>}
    <section className="admin-panel"><div className="table-toolbar"><h2>Return requests <span className="small-count">{filtered.length}</span></h2><div className="toolbar-filters"><label className="table-search"><Search size={16} /><input placeholder="Search order, customer or item" value={search} onChange={(event) => setSearch(event.target.value)} /></label><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="">All statuses</option>{returnStatuses.map((status) => <option value={status} key={status}>{status}</option>)}</select></div></div>
      {filtered.length ? <div className="admin-table-wrap"><table className="admin-table returns-table"><thead><tr><th>ORDER / CUSTOMER</th><th>PRODUCT</th><th>REASON & DETAILS</th><th>QTY / VALUE</th><th>REQUESTED</th><th>STATUS</th><th>UPDATE</th></tr></thead><tbody>{filtered.map((request) => <tr key={request.id}><td><b>{request.order?.order_number || '—'}</b><small className="table-subline">{request.order?.shipping_name || 'Customer'} · {request.order?.phone || 'No phone'}</small></td><td><b>{request.item?.product_name || 'Product removed'}</b><small className="table-subline">SKU {request.item?.sku || '—'}</small></td><td><b>{request.reason.replaceAll('_', ' ')}</b><small className="table-subline return-detail-copy">{request.details || 'No additional details'}</small></td><td>{request.quantity} × {money(request.item?.unit_price || 0)}</td><td>{date(request.created_at)}</td><td><span className={`status-pill status-return-${request.status}`}>{request.status}</span></td><td><select aria-label={`Update return ${request.order?.order_number || ''}`} disabled={busyId === request.id || nextStatuses(request.status).length === 0} value={request.status} onChange={(event) => updateStatus(request, event.target.value)}>{returnStatuses.map((status) => <option key={status} value={status} disabled={status !== request.status && !nextStatuses(request.status).includes(status)}>{status}</option>)}</select></td></tr>)}</tbody></table></div> : <div className="empty-state"><span className="empty-icon"><RotateCcw size={18} /></span><h3>No return requests</h3><div className="empty-copy">Customer return requests will appear here.</div></div>}
    </section>
  </div>
}
