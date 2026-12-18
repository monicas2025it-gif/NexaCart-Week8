import { AlertCircle, CheckCircle2, LoaderCircle } from 'lucide-react'

export function Loading({ label = 'Loading your store…' }) {
  return <div className="loading-state"><LoaderCircle className="spin" size={22} />{label}</div>
}

export function Notice({ children, kind = 'error' }) {
  if (!children) return null
  const Icon = kind === 'success' ? CheckCircle2 : AlertCircle
  return <div className={`notice notice-${kind}`} role="status"><Icon size={18} />{children}</div>
}

export function EmptyState({ title, children, action }) {
  return <div className="empty-state"><span className="empty-icon">✦</span><h3>{title}</h3><div className="empty-copy">{children}</div>{action}</div>
}
