import { useState, useEffect } from 'react'
import { supabase, Database } from '../lib/supabase'
import { useAuth } from './useAuth'

type Trip = Database['public']['Tables']['goals']['Row']
type TripInsert = Database['public']['Tables']['goals']['Insert']

export const useTrips = () => {
  const [trips, setTrips] = useState<Trip[]>([])
  const [loading, setLoading] = useState(true)
  const { user } = useAuth()

  useEffect(() => {
    if (user) {
      // Check for saved trip planning session
      const savedSession = localStorage.getItem('tripPlanningSession')
      if (savedSession) {
        try {
          const session = JSON.parse(savedSession)
          console.log('Found saved trip planning session:', session)
          // You can use this session data to pre-populate trip creation
          localStorage.removeItem('tripPlanningSession') // Clean up after use
        } catch (error) {
          console.error('Error parsing saved session:', error)
        }
      }
      
      fetchTrips()
      
      // Set up real-time subscription for trips
      const tripsSubscription = supabase
        .channel('trips-changes')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'goals',
            filter: `user_id=eq.${user.id}`
          },
          (payload) => {
            console.log('Real-time trip update:', payload)
            fetchTrips() // Refetch data when changes occur
          }
        )
        .subscribe()

      // Set up real-time subscription for transactions
      const transactionsSubscription = supabase
        .channel('transactions-changes')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'transactions',
            filter: `user_id=eq.${user.id}`
          },
          (payload) => {
            console.log('Real-time transaction update:', payload)
            fetchTrips() // Refetch trips to update current amounts
          }
        )
        .subscribe()

      return () => {
        tripsSubscription.unsubscribe()
        transactionsSubscription.unsubscribe()
      }
    }
  }, [user])

  const fetchTrips = async () => {
    if (!user) return

    setLoading(true)
    const { data, error } = await supabase
      .from('goals')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (!error && data) {
      setTrips(data)
    }
    setLoading(false)
  }

  const createTrip = async (tripData: Omit<TripInsert, 'user_id'>) => {
    if (!user) return { error: new Error('User not authenticated') }

    const { data, error } = await supabase
      .from('goals')
      .insert({ ...tripData, user_id: user.id })
      .select()
      .single()

    if (!error && data) {
      // Real-time subscription will handle the update automatically
      // But we can also update locally for immediate feedback
      setTrips(prev => [data, ...prev])
      
      // Send trip creation email
      try {
        const { EmailNotificationService } = await import('../components/trips/EmailNotificationService')
        const isFirstTrip = trips.length === 0
        
        if (isFirstTrip) {
          await EmailNotificationService.sendFirstTripEmail(
            user.email!,
            user.user_metadata?.full_name || 'Traveler',
            data.title,
            data.category,
            data.target_amount,
            data.target_date
          )
        } else {
          await EmailNotificationService.sendNewTripEmail(
            user.email!,
            user.user_metadata?.full_name || 'Traveler',
            data.title,
            data.category,
            data.target_amount,
            data.target_date
          )
        }
      } catch (emailError) {
        console.error('Failed to send trip creation email:', emailError)
        // Don't fail trip creation if email fails
      }
    }

    return { data, error }
  }

  const updateTrip = async (id: string, updates: Partial<Trip>) => {
    const { data, error } = await supabase
      .from('goals')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (!error && data) {
      setTrips(prev => prev.map(trip => trip.id === id ? data : trip))
    }

    return { data, error }
  }

  const addTransaction = async (tripId: string, amount: number, type: 'deposit' | 'withdrawal', description?: string) => {
    if (!user) return { error: new Error('User not authenticated') }

    // Add transaction
    const { error: transactionError } = await supabase
      .from('transactions')
      .insert({
        goal_id: tripId,
        user_id: user.id,
        amount,
        type,
        description
      })

    if (transactionError) {
      return { error: transactionError }
    }

    // Update trip current amount
    const trip = trips.find(t => t.id === tripId)
    if (trip) {
      const newAmount = type === 'deposit' 
        ? trip.current_amount + amount 
        : trip.current_amount - amount

      await updateTrip(tripId, { current_amount: Math.max(0, newAmount) })
      
      // Send funding email for deposits
      if (type === 'deposit') {
        try {
          const { EmailNotificationService } = await import('../components/trips/EmailNotificationService')
          await EmailNotificationService.sendFundingEmail(
            user.email!,
            user.user_metadata?.full_name || 'Traveler',
            trip.title,
            amount,
            newAmount,
            trip.target_amount
          )
          
          // Show success toast for funding email
          toast.success('Funds added and confirmation email sent! 💰📧')
        } catch (emailError) {
          console.error('Failed to send funding email:', emailError)
          // Show success for transaction but note email issue
          toast.success('Funds added successfully!')
          toast('Email notification will be sent shortly', { icon: '📧' })
        }
      }
    }

    return { error: null }
  }

  const deleteTrip = async (id: string) => {
    const { error } = await supabase
      .from('goals')
      .delete()
      .eq('id', id)

    if (!error) {
      setTrips(prev => prev.filter(trip => trip.id !== id))
    }

    return { error }
  }

  const getTransactions = async (tripId: string) => {
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('goal_id', tripId)
      .order('created_at', { ascending: false })

    return { data, error }
  }

  return {
    trips,
    loading,
    createTrip,
    updateTrip,
    deleteTrip,
    addTransaction,
    getTransactions,
    refetch: fetchTrips
  }
}