import { useState, useEffect } from 'react'
import { User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Check session expiry
    const sessionExpiry = localStorage.getItem('sessionExpiry')
    if (sessionExpiry && Date.now() > parseInt(sessionExpiry)) {
      // Session expired, sign out
      supabase.auth.signOut()
      localStorage.removeItem('sessionExpiry')
      return
    }
    
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      setLoading(false)  
      
      // Set session expiry for 24 hours if user is logged in
      if (session?.user) {
        localStorage.setItem('sessionExpiry', (Date.now() + 24 * 60 * 60 * 1000).toString())
      }
    })

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null)
        setLoading(false)
        
        // Set session expiry for 24 hours if user is logged in
        if (session?.user) {
          localStorage.setItem('sessionExpiry', (Date.now() + 24 * 60 * 60 * 1000).toString())
        } else {
          localStorage.removeItem('sessionExpiry')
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
    
    // Set session expiry for 24 hours on successful sign in
    if (!error && data.user) {
      localStorage.setItem('sessionExpiry', (Date.now() + 24 * 60 * 60 * 1000).toString())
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
    
    // Set session expiry for 24 hours on successful sign up
    if (!error && data.user) {
      localStorage.setItem('sessionExpiry', (Date.now() + 24 * 60 * 60 * 1000).toString())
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
    const { error } = await supabase.auth.signOut()
    localStorage.removeItem('sessionExpiry')
    return { error }
  }

  return {
    user,
    loading,
    signIn,
    signUp,
    signOut,
  }
}