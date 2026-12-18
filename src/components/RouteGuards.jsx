import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Loading, Notice } from './Feedback'

export function RequireAuth({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <Loading />
  return user ? children : <Navigate to="/login" replace state={{ from: location.pathname }} />
}

export function RequireAdmin({ children }) {
  const { user, profile, profileError, profileLoading, refreshProfile, loading } = useAuth()
  const location = useLocation()
  if (loading) return <Loading />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (profileLoading) return <Loading label="Verifying administrator access…" />
  if (profileError) return <div className="container section-space"><Notice>We couldn't verify your administrator role: {profileError}</Notice><button className="button button-outline" onClick={refreshProfile}>Try again</button></div>
  return profile?.role === 'admin' ? children : <Navigate to="/" replace />
}
