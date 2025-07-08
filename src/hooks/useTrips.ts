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