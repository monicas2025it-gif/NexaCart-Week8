import { useState } from 'react'
import { BadgePercent, BarChart3, Boxes, ChevronLeft, ChevronRight, LayoutDashboard, LogOut, Menu, Package, RotateCcw, Settings, ShoppingBag, Users, X } from 'lucide-react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { supabase } from '../services/supabase'
import { useAuth } from '../context/AuthContext'

const links = [
  { to: '/admin', label: 'Dashboard Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products Management', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: Boxes },
  { to: '/admin/orders', label: 'Orders Management', icon: ShoppingBag },
  { to: '/admin/returns', label: 'Returns Management', icon: RotateCcw },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { to: '/admin/sales', label: 'Sales and Revenue', icon: BarChart3 },
  { to: '/admin/offers', label: 'Offers and Coupons', icon: BadgePercent },
  { to: '/admin/settings', label: 'Store Settings', icon: Settings },
]

export default function AdminLayout() {
  const [open, setOpen] = useState(false)
  const { profile } = useAuth()
  const navigate = useNavigate()
  async function logout() {
    const { error } = await supabase.auth.signOut()
    if (error) console.error('Unable to sign out:', error.message)
    else navigate('/')
  }
  return <div className="admin-shell">
    <aside className={`admin-sidebar ${open ? 'sidebar-open' : ''}`}><div className="admin-brand"><span className="brand-mark">N</span><span>Nexa<span>Cart</span><small>CONTROL ROOM</small></span><button className="icon-button sidebar-close" onClick={() => setOpen(false)}><X size={18} /></button></div><div className="admin-label">WORKSPACE</div><nav>{links.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)}><Icon size={18} /><span>{label}</span>{label === 'Orders' && <ChevronRight className="nav-chevron" size={15} />}</NavLink>)}</nav><div className="sidebar-bottom"><div className="admin-user"><span>{profile?.full_name?.slice(0, 1) || 'A'}</span><div><b>{profile?.full_name || 'Store admin'}</b><small>Administrator</small></div></div><button onClick={logout}><LogOut size={17} /> Logout</button><NavLink to="/" className="back-store"><ChevronLeft size={17} /> Back to store</NavLink></div></aside>
    <div className="admin-main"><header className="admin-topbar"><button className="icon-button admin-menu-toggle" onClick={() => setOpen(true)}><Menu size={20} /></button><div><span className="admin-breadcrumb">NEXACART / <b>ADMIN CONSOLE</b></span></div><NavLink to="/" className="admin-view-store">View storefront <ChevronRight size={15} /></NavLink></header><main className="admin-content"><Outlet /></main></div>
  </div>
}
