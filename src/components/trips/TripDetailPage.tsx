import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, Plane, MapPin, Calendar, DollarSign, Clock, Camera, ExternalLink, CreditCard, Users, CheckCircle, Trash2 } from 'lucide-react'
import { Button } from '../ui/Button'
import { Card, CardContent, CardHeader } from '../ui/Card'
import { ProgressRing } from '../ui/ProgressRing'
import { TripChecklist } from './TripChecklist'
import { KudaBankIntegration } from './KudaBankIntegration'
import { GroupTripManager } from './GroupTripManager'
import { TripItineraryManager } from './TripItineraryManager'
import { EmailNotificationService } from './EmailNotificationService'
import { useTrips } from '../../hooks/useTrips'
import { useAuth } from '../../hooks/useAuth'
import { Database } from '../../lib/supabase'
import { format, differenceInDays } from 'date-fns'
import toast from 'react-hot-toast'

type Trip = Database['public']['Tables']['goals']['Row']

interface TripDetailPageProps {
  trip: Trip
  onBack: () => void
  currency?: string
}

export const TripDetailPage: React.FC<TripDetailPageProps> = ({ trip, onBack, currency = 'NGN' }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'checklist' | 'banking' | 'group' | 'activities'>('overview')
  const [emailSent, setEmailSent] = useState(false)
  const [toastShown, setToastShown] = useState(false)
  const { addTransaction, updateTrip, deleteTrip } = useTrips()
  const { user } = useAuth()

  const getCurrencySymbol = (curr: string) => {
    const symbols: { [key: string]: string } = {
      'NGN': '₦',
      'USD': '$',
      'EUR': '€',
      'GBP': '£',
      'CAD': 'C$',
      'AUD': 'A$',
      'JPY': '¥',
      'CNY': '¥'
    }
    return symbols[curr] || '₦'
  }

  const formatAmount = (amount: number) => {
    const symbol = getCurrencySymbol(currency)
    return `${symbol}${amount.toLocaleString()}`
  }

  const progress = (trip.current_amount / trip.target_amount) * 100
  const isCompleted = progress >= 100
  const remaining = trip.target_amount - trip.current_amount

  useEffect(() => {
    // Check if trip is completed and show toast/send email
    if (isCompleted && user && !toastShown) {
      toast.success('🎉 Trip fully funded! Check your email for next steps.')
      setToastShown(true)
      
      // Check if email was already sent for this trip
      const emailAlreadySent = localStorage.getItem(`email-sent-${trip.id}`) === 'true'
      if (!emailAlreadySent) {
        sendCompletionEmail()
      }
    }
  }, [isCompleted, user, toastShown])

  const sendCompletionEmail = async () => {
    if (!user?.email) return

    try {
      const result = await EmailNotificationService.sendTripCompletionEmail({
        userEmail: user.email,
        userName: user.user_metadata?.full_name || 'Traveler',
        tripTitle: trip.title,
        destination: trip.category,
        targetAmount: trip.target_amount,
        travelDate: trip.target_date
      })

      if (result.success) {
        setEmailSent(true)
        localStorage.setItem(`email-sent-${trip.id}`, 'true')
        console.log('Trip completion email sent successfully')
      } else if (result.rateLimited) {
        console.log('Email rate limited, will be sent later')
        setEmailSent(true)
        localStorage.setItem(`email-sent-${trip.id}`, 'true')
      } else {
        console.error('Failed to send completion email:', result.error)
      }
    } catch (error) {
      console.error('Failed to send completion email:', error)
    }
  }

  const getDaysUntilTrip = () => {
    if (!trip.target_date) return null
    const days = differenceInDays(new Date(trip.target_date), new Date())
    return days > 0 ? days : 0
  }

  const daysUntilTrip = getDaysUntilTrip()

  const getDurationFromTrip = (trip: Trip): number | undefined => {
    // Try to extract duration from description
    if (trip.description) {
      const durationMatch = trip.description.match(/(\d+)\s*days?/i)
      if (durationMatch) {
        return parseInt(durationMatch[1])
      }
    }
    
    // Calculate from target date if available
    if (trip.target_date) {
      const today = new Date()
      const targetDate = new Date(trip.target_date)
      const diffTime = targetDate.getTime() - today.getTime()
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
      
      // Assume a typical trip duration based on time until travel
      if (diffDays > 0 && diffDays < 365) {
        return Math.min(14, Math.max(3, Math.floor(diffDays / 30) + 3)) // 3-14 days based on planning time
      }
    }
    
    return undefined
  }

  const handleDeleteTrip = async () => {
    const confirmed = window.confirm('Are you sure you want to delete this trip? This action cannot be undone.')
    if (!confirmed) return

    try {
      const { error } = await deleteTrip(trip.id)
      if (error) throw error
      toast.success('Trip deleted successfully')
      onBack()
    } catch (error: any) {
      toast.error('Failed to delete trip: ' + error.message)
    }
  }

  const handleChecklistItemComplete = async (itemId: string, cost: number) => {
    try {
      const newAmount = trip.current_amount + cost
      await updateTrip(trip.id, { current_amount: Math.max(0, newAmount) })
      
      // Add transaction record
      await addTransaction(
        trip.id,
        Math.abs(cost),
        cost > 0 ? 'withdrawal' : 'deposit',
        `Checklist item: ${itemId}`
      )
    } catch (error: any) {
      toast.error('Failed to update trip budget')
    }
  }

  const handleKudaBalanceUpdate = (balance: number) => {
    console.log('Kuda balance updated:', balance)
  }

  const handleKudaTransaction = async (amount: number, type: 'credit' | 'debit', description: string) => {
    if (type === 'credit') {
      toast.success(`${formatAmount(amount)} received in Kuda account`)
    } else {
      try {
        await addTransaction(trip.id, amount, 'deposit', `Kuda transfer: ${description}`)
        const result = await EmailNotificationService.sendTripCompletionEmail({
          userEmail: user.email!,
          userName: user.user_metadata?.full_name || 'Traveler',
          tripTitle: trip.title,
          destination: trip.category,
          targetAmount: trip.target_amount,
          travelDate: trip.target_date
        })
        if (result.success) {
          toast.success('Completion email sent!')
        }
      } catch (error) {
        console.warn('Email service unavailable:', error)
      }
    }
  }

  const getBookingLinks = () => {
    const destination = trip.category.toLowerCase()
    const departureDate = trip.target_date || new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    const returnDate = new Date(new Date(departureDate).getTime() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    
    return {
      flights: `https://www.google.com/flights?f=0&gl=NG&hl=en&curr=NGN&departure=${departureDate}&return=${returnDate}&destination=${encodeURIComponent(destination)}`,
      hotels: `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(destination)}&checkin=${departureDate}&checkout=${returnDate}`,
      activities: `https://www.viator.com/searchResults/all?text=${encodeURIComponent(destination)}`
    }
  }

  const bookingLinks = getBookingLinks()

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Plane },
    { id: 'checklist', label: 'Checklist', icon: CheckCircle },
    { id: 'activities', label: 'Itinerary & Activities', icon: Calendar },
    { id: 'banking', label: 'Banking', icon: CreditCard },
    ...(trip.goal_type !== 'solo' ? [{ id: 'group', label: 'Group', icon: Users }] : [])
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-4 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Dashboard
          </button>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDeleteTrip}
              className="text-red-600 hover:text-red-700 hover:bg-red-50 p-2"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Trip Header */}
        <div className="mb-6 sm:mb-8">
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3 mb-2">
            <Plane className="h-8 w-8 text-purple-600" />
            {trip.title}
          </h1>
          {trip.description && (
            <p className="text-gray-600 text-lg">{trip.description}</p>
          )}
          
          {/* Trip Duration Display */}
          {getDurationFromTrip(trip) && (
            <div className="mt-3">
              <div className="inline-flex items-center gap-2 bg-purple-100 text-purple-700 px-3 py-1 rounded-full text-sm font-medium">
                <Clock className="h-4 w-4" />
                <span>{getDurationFromTrip(trip)} day{getDurationFromTrip(trip) !== 1 ? 's' : ''}</span>
              </div>
            </div>
          )}
        </div>

        {/* Tab Navigation */}
        <div className="bg-white border-b border-gray-200 rounded-t-xl">
          <div className="px-6">
            <nav className="flex space-x-8 overflow-x-auto">
              {tabs.map((tab) => {
                const Icon = tab.icon
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 whitespace-nowrap ${
                      activeTab === tab.id
                        ? 'border-purple-500 text-purple-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {tab.label}
                  </button>
                )
              })}
            </nav>
          </div>
        </div>

        {/* Tab Content */}
        <div className="bg-white rounded-b-xl shadow-lg p-6">
          {activeTab === 'overview' && (
            <>
              {/* Progress Section */}
              <div className="text-center mb-8">
                <ProgressRing
                  progress={Math.min(progress, 100)}
                  size={120}
                  strokeWidth={8}
                  color={isCompleted ? '#9333ea' : '#a855f7'}
                >
                  <div className="text-center">
                    <div className="text-3xl font-bold text-gray-900">
                      {Math.round(progress)}%
                    </div>
                    <div className="text-sm text-gray-500">Funded</div>
                  </div>
                </ProgressRing>

                <div className="mt-6 grid grid-cols-3 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold text-purple-600">
                      {formatAmount(trip.current_amount)}
                    </div>
                    <div className="text-sm text-gray-500">Saved</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-gray-900">
                      {formatAmount(trip.target_amount)}
                    </div>
                    <div className="text-sm text-gray-500">Budget</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-violet-600">
                      {formatAmount(remaining)}
                    </div>
                    <div className="text-sm text-gray-500">Remaining</div>
                  </div>
                </div>
              </div>

              {/* Trip Info Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <MapPin className="h-5 w-5 text-gray-400" />
                    <div>
                      <div className="text-sm text-gray-500">Destination</div>
                      <div className="font-medium">{trip.category}</div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <Plane className="h-5 w-5 text-gray-400" />
                    <div>
                      <div className="text-sm text-gray-500">Trip Type</div>
                      <div className="font-medium capitalize">{trip.goal_type} Trip</div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  {trip.target_date && (
                    <div className="flex items-center gap-3">
                      <Calendar className="h-5 w-5 text-gray-400" />
                      <div>
                        <div className="text-sm text-gray-500">Travel Date</div>
                        <div className="font-medium">
                          {format(new Date(trip.target_date), 'MMM d, yyyy')}
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {daysUntilTrip !== null && (
                    <div className="flex items-center gap-3">
                      <Clock className="h-5 w-5 text-gray-400" />
                      <div>
                        <div className="text-sm text-gray-500">Days Until Trip</div>
                        <div className="font-medium">
                          {daysUntilTrip === 0 ? 'Today!' : `${daysUntilTrip} days`}
                        </div>
                      </div>
                    </div>
                  )}

                  {trip.auto_save_amount && (
                    <div className="flex items-center gap-3">
                      <DollarSign className="h-5 w-5 text-gray-400" />
                      <div>
                        <div className="text-sm text-gray-500">Auto Save</div>
                        <div className="font-medium">
                          {formatAmount(trip.auto_save_amount)}/{trip.auto_save_frequency}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Booking Section for Completed Trips */}
              {isCompleted && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-gradient-to-r from-purple-500 to-violet-600 text-white p-6 rounded-xl"
                >
                  <div className="text-center mb-6">
                    <div className="text-4xl mb-2">🎉</div>
                    <h3 className="text-xl font-bold mb-2">Trip Fully Funded!</h3>
                    <p className="text-base">Your {trip.category} adventure is ready to book. Time to make it happen!</p>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <a
                      href={bookingLinks.flights}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-white/20 backdrop-blur-sm rounded-lg p-3 text-center hover:bg-white/30 transition-colors"
                    >
                      <Plane className="h-6 w-6 mx-auto mb-2" />
                      <div className="text-sm font-medium">Book Flights</div>
                      <ExternalLink className="h-3 w-3 mx-auto mt-1" />
                    </a>
                    <a
                      href={bookingLinks.hotels}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-white/20 backdrop-blur-sm rounded-lg p-3 text-center hover:bg-white/30 transition-colors"
                    >
                      <MapPin className="h-6 w-6 mx-auto mb-2" />
                      <div className="text-sm font-medium">Book Hotels</div>
                      <ExternalLink className="h-3 w-3 mx-auto mt-1" />
                    </a>
                    <a
                      href={bookingLinks.activities}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-white/20 backdrop-blur-sm rounded-lg p-3 text-center hover:bg-white/30 transition-colors"
                    >
                      <Camera className="h-6 w-6 mx-auto mb-2" />
                      <div className="text-sm font-medium">Activities</div>
                      <ExternalLink className="h-3 w-3 mx-auto mt-1" />
                    </a>
                  </div>
                </motion.div>
              )}
            </>
          )}

          {activeTab === 'checklist' && (
            <TripChecklist 
              trip={trip} 
              onItemComplete={handleChecklistItemComplete}
              currency={currency}
            />
          )}

          {activeTab === 'activities' && (
            <TripItineraryManager 
              trip={trip}
              currency={currency}
            />
          )}

          {activeTab === 'banking' && (
            <KudaBankIntegration
              onBalanceUpdate={handleKudaBalanceUpdate}
              onTransaction={handleKudaTransaction}
              currency={currency}
              showAddFunds={false}
            />
          )}

          {activeTab === 'group' && trip.goal_type !== 'solo' && (
            <GroupTripManager
              tripId={trip.id}
              tripTitle={trip.title}
              targetAmount={trip.target_amount}
              currentAmount={trip.current_amount}
              isOwner={trip.user_id === user?.id}
              currency={currency}
              onMemberUpdate={() => {
                window.location.reload()
              }}
            />
          )}
        </div>
      </main>
    </div>
  )
}