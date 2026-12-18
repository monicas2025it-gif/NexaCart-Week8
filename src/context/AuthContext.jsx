import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { isSupabaseConfigured, supabase } from '../services/supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [profileError, setProfileError] = useState('')
  const [profileLoading, setProfileLoading] = useState(false)
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const profileRequest = useRef(0)

  async function loadProfile(userId) {
    const requestId = ++profileRequest.current
    if (!supabase || !userId) {
      setProfile(null)
      setProfileError('')
      setProfileLoading(false)
      return
    }
    setProfileLoading(true)
    setProfileError('')
    try {
      const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
      if (error) throw error
      if (requestId === profileRequest.current) setProfile(data || null)
    } catch (error) {
      if (requestId === profileRequest.current) {
        console.error('Unable to load profile:', error.message)
        setProfile(null)
        setProfileError(error.message || 'Unable to verify your account role.')
      }
    } finally {
      if (requestId === profileRequest.current) setProfileLoading(false)
    }
  }

  useEffect(() => {
    if (!supabase) {
      setLoading(false)
      return undefined
    }
    let active = true
    supabase.auth.getSession().then(async ({ data, error }) => {
      if (!active) return
      if (error) console.error('Unable to restore session:', error.message)
      setSession(data.session)
      await loadProfile(data.session?.user?.id)
      if (active) setLoading(false)
    }).catch((error) => {
      if (!active) return
      console.error('Unable to restore session:', error.message)
      setLoading(false)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      if (nextSession?.user?.id) {
        setProfile(null)
        setProfileLoading(true)
        setTimeout(() => loadProfile(nextSession.user.id), 0)
      } else {
        profileRequest.current += 1
        setProfile(null)
        setProfileError('')
        setProfileLoading(false)
      }
    })
    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  const refreshProfile = () => loadProfile(session?.user?.id)
  return (
    <AuthContext.Provider value={{
      session,
      user: session?.user || null,
      profile,
      profileError,
      profileLoading,
      loading,
      refreshProfile,
      configured: isSupabaseConfigured,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
