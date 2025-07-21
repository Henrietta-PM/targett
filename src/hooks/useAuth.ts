import { useState, useEffect } from 'react'
import { User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Check session expiry (7 days)
    const sessionExpiry = localStorage.getItem('targett_session_expiry')
    const sessionData = localStorage.getItem('targett_session_data')
    
    if (sessionExpiry && sessionData && Date.now() < parseInt(sessionExpiry)) {
      // Valid session exists, restore user data
      try {
        const userData = JSON.parse(sessionData)
        setUser(userData)
        setLoading(false)
        console.log('Session restored from localStorage')
        return
      } catch (error) {
        console.error('Failed to parse session data:', error)
        localStorage.removeItem('targett_session_expiry')
        localStorage.removeItem('targett_session_data')
      }
    } else if (sessionExpiry && Date.now() > parseInt(sessionExpiry)) {
      // Session expired, clean up
      localStorage.removeItem('targett_session_expiry')
      localStorage.removeItem('targett_session_data')
      supabase.auth.signOut()
    }
    
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      setLoading(false)  
      
      // Set session expiry for 7 days if user is logged in
      if (session?.user) {
        const expiryTime = Date.now() + 7 * 24 * 60 * 60 * 1000 // 7 days
        localStorage.setItem('targett_session_expiry', expiryTime.toString())
        localStorage.setItem('targett_session_data', JSON.stringify(session.user))
      }
    })

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null)
        setLoading(false)
        
        // Set session expiry for 7 days if user is logged in
        if (session?.user) {
          const expiryTime = Date.now() + 7 * 24 * 60 * 60 * 1000 // 7 days
          localStorage.setItem('targett_session_expiry', expiryTime.toString())
          localStorage.setItem('targett_session_data', JSON.stringify(session.user))
        } else {
          localStorage.removeItem('targett_session_expiry')
          localStorage.removeItem('targett_session_data')
        }
      }
    )

    return () => subscription.unsubscribe()
  }, [])

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    
    // Set session expiry for 7 days on successful sign in
    if (!error && data.user) {
      const expiryTime = Date.now() + 7 * 24 * 60 * 60 * 1000 // 7 days
      localStorage.setItem('targett_session_expiry', expiryTime.toString())
      localStorage.setItem('targett_session_data', JSON.stringify(data.user))
    }
    
    return { data, error }
  }

  const signUp = async (email: string, password: string, userData: any) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: userData,
      },
    })
    
    // Set session expiry for 7 days on successful sign up
    if (!error && data.user) {
      const expiryTime = Date.now() + 7 * 24 * 60 * 60 * 1000 // 7 days
      localStorage.setItem('targett_session_expiry', expiryTime.toString())
      localStorage.setItem('targett_session_data', JSON.stringify(data.user))
    }
    
    // Send welcome email for new users
    if (!error && data.user) {
      try {
        const { EmailNotificationService } = await import('../components/trips/EmailNotificationService')
        await EmailNotificationService.sendWelcomeEmail(
          email,
          userData.full_name || 'New User'
        )
      } catch (emailError) {
        console.error('Failed to send welcome email:', emailError)
        // Don't fail signup if email fails
      }
    }
    
    return { data, error }
  }

  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
      
      // Clear all local storage and force redirect
      localStorage.removeItem('targett_session_expiry')
      localStorage.removeItem('targett_session_data')
      
      // Force page reload to ensure clean state
      window.location.reload()
    } catch (error) {
      console.error('Sign out error:', error)
      throw error
    }
  }

  return {
    user,
    loading,
    signIn,
    signUp,
    signOut,
  }
}