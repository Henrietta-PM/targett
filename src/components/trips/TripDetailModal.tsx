import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Plus, Minus, MapPin, Calendar, Plane, DollarSign, Clock, Camera, ExternalLink, CreditCard, Users, CheckCircle, Trash2 } from 'lucide-react'
import { Button } from '../ui/Button'
import { Card, CardContent, CardHeader } from '../ui/Card'
import { ProgressRing } from '../ui/ProgressRing'
import { TripChecklist } from './TripChecklist'
import { KudaBankIntegration } from './KudaBankIntegration'
import { GroupTripManager } from './GroupTripManager'
import { TripItinerary } from './TripItinerary'
import { EmailNotificationService } from './EmailNotificationService'
import { useTrips } from '../../hooks/useTrips'
import { useAuth } from '../../hooks/useAuth'
import { Database } from '../../lib/supabase'
import { format, differenceInDays } from 'date-fns'
import toast from 'react-hot-toast'

type Trip = Database['public']['Tables']['goals']['Row']

interface TripDetailModalProps {
  trip: Trip
  isOpen: boolean
  onClose: () => void
  currency?: string
  openTab?: 'overview' | 'checklist' | 'banking' | 'group' | 'activities'
}

export const TripDetailModal: React.FC<TripDetailModalProps> = ({ trip, isOpen, onClose, currency = 'NGN', openTab }) => {
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<'overview' | 'checklist' | 'banking' | 'group' | 'activities'>(openTab || 'overview')
  const [emailSent, setEmailSent] = useState(false)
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
    // Send completion email when trip is fully funded
    if (isCompleted && !emailSent && user && isOpen) {
      sendCompletionEmail()
    }
  }, [isCompleted, emailSent, user, isOpen])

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
        toast.success('🎉 Trip completion email sent! Check your inbox for next steps.')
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

  const handleTransaction = async (type: 'deposit' | 'withdrawal') => {
    if (!amount || parseFloat(amount) <= 0) {
      toast.error('Please enter a valid amount')
      return
    }

    setLoading(true)
    try {
      const { error } = await addTransaction(
        trip.id,
        parseFloat(amount),
        type,
        description || undefined
      )

      if (error) throw error

      toast.success(
        type === 'deposit' 
          ? `Added ${formatAmount(parseFloat(amount))} to your trip fund! ✈️` 
          : `Withdrew ${formatAmount(parseFloat(amount))} from your trip fund`
      )
      setAmount('')
      setDescription('')
    } catch (error: any) {
      toast.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteTrip = async () => {
    const confirmed = window.confirm('Are you sure you want to delete this trip? This action cannot be undone.')
    if (!confirmed) return

    try {
      const { error } = await deleteTrip(trip.id)
      if (error) throw error
      toast.success('Trip deleted successfully')
      onClose()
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
    // Handle Kuda balance updates
    console.log('Kuda balance updated:', balance)
  }

  const handleKudaTransaction = async (amount: number, type: 'credit' | 'debit', description: string) => {
    if (type === 'credit') {
      // Money added to Kuda account - could trigger auto-save
      toast.success(`${formatAmount(amount)} received in Kuda account`)
    } else {
      // Money debited from Kuda account - add to trip fund
      try {
        await addTransaction(trip.id, amount, 'deposit', `Kuda transfer: ${description}`)
        toast.success(`${formatAmount(amount)} transferred to trip fund from Kuda`)
      } catch (error: any) {
        toast.error('Failed to transfer to trip fund')
      }
    }
  }

  const quickAmounts = [10000, 25000, 50000, 100000]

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
    { id: 'itinerary', label: 'Itinerary', icon: Calendar },
    { id: 'activities', label: 'Activities', icon: Camera },
    { id: 'banking', label: 'Banking', icon: CreditCard },
    ...(trip.goal_type !== 'solo' ? [{ id: 'group', label: 'Group', icon: Users }] : [])
  ]

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="w-full max-w-6xl max-h-[90vh] flex flex-col bg-white rounded-xl shadow-xl"
          >
              <CardHeader className="flex-shrink-0 bg-white rounded-t-xl border-b border-gray-200 sticky top-0 z-10">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h2 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-2">
                      <Plane className="h-5 w-5 sm:h-6 sm:w-6 text-purple-600" />
                      {trip.title}
                    </h2>
                    {trip.description && (
                      <p className="text-gray-600 mt-2 text-sm sm:text-base">{trip.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleDeleteTrip}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50 p-2"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                    <button
                      onClick={onClose}
                      className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      <X className="h-4 w-4 sm:h-5 sm:w-5" />
                    </button>
                  </div>
                </div>

                {/* Tab Navigation */}
                <div className="mt-4 sm:mt-6 border-b border-gray-200">
                  <nav className="flex space-x-4 sm:space-x-8 overflow-x-auto">
                    {tabs.map((tab) => {
                      const Icon = tab.icon
                      return (
                        <button
                          key={tab.id}
                          onClick={() => setActiveTab(tab.id as any)}
                          className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center gap-2 whitespace-nowrap ${
                            activeTab === tab.id
                              ? 'border-purple-500 text-purple-600'
                              : 'border-transparent text-gray-500 hover:text-gray-700'
                          }`}
                        >
                          <Icon className="h-3 w-3 sm:h-4 sm:w-4" />
                          {tab.label}
                        </button>
                      )
                    })}
                  </nav>
                </div>
              </CardHeader>

              <CardContent className="flex-1 overflow-y-auto space-y-6 sm:space-y-8 p-6">
                {activeTab === 'overview' && (
                  <>
                    {/* Progress Section */}
                    <div className="text-center">
                      <ProgressRing
                        progress={Math.min(progress, 100)}
                        size={120}
                        strokeWidth={8}
                        color={isCompleted ? '#9333ea' : '#a855f7'}
                      >
                        <div className="text-center">
                          <div className="text-2xl sm:text-3xl font-bold text-gray-900">
                            {Math.round(progress)}%
                          </div>
                          <div className="text-xs sm:text-sm text-gray-500">Funded</div>
                        </div>
                      </ProgressRing>

                      <div className="mt-4 sm:mt-6 grid grid-cols-3 gap-3 sm:gap-4 text-center">
                        <div>
                          <div className="text-lg sm:text-2xl font-bold text-purple-600">
                            {formatAmount(trip.current_amount)}
                          </div>
                          <div className="text-xs sm:text-sm text-gray-500">Saved</div>
                        </div>
                        <div>
                          <div className="text-lg sm:text-2xl font-bold text-gray-900">
                            {formatAmount(trip.target_amount)}
                          </div>
                          <div className="text-xs sm:text-sm text-gray-500">Budget</div>
                        </div>
                        <div>
                          <div className="text-lg sm:text-2xl font-bold text-violet-600">
                            {formatAmount(remaining)}
                          </div>
                          <div className="text-xs sm:text-sm text-gray-500">Remaining</div>
                        </div>
                      </div>
                    </div>

                    {/* Trip Info Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                      <div className="space-y-3 sm:space-y-4">
                        <div className="flex items-center gap-3">
                          <MapPin className="h-4 w-4 sm:h-5 sm:w-5 text-gray-400" />
                          <div>
                            <div className="text-xs sm:text-sm text-gray-500">Destination</div>
                            <div className="font-medium text-sm sm:text-base">{trip.category}</div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-3">
                          <Plane className="h-4 w-4 sm:h-5 sm:w-5 text-gray-400" />
                          <div>
                            <div className="text-xs sm:text-sm text-gray-500">Trip Type</div>
                            <div className="font-medium capitalize text-sm sm:text-base">{trip.goal_type} Trip</div>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-3 sm:space-y-4">
                        {trip.target_date && (
                          <div className="flex items-center gap-3">
                            <Calendar className="h-4 w-4 sm:h-5 sm:w-5 text-gray-400" />
                            <div>
                              <div className="text-xs sm:text-sm text-gray-500">Travel Date</div>
                              <div className="font-medium text-sm sm:text-base">
                                {format(new Date(trip.target_date), 'MMM d, yyyy')}
                              </div>
                            </div>
                          </div>
                        )}
                        
                        {daysUntilTrip !== null && (
                          <div className="flex items-center gap-3">
                            <Clock className="h-4 w-4 sm:h-5 sm:w-5 text-gray-400" />
                            <div>
                              <div className="text-xs sm:text-sm text-gray-500">Days Until Trip</div>
                              <div className="font-medium text-sm sm:text-base">
                                {daysUntilTrip === 0 ? 'Today!' : `${daysUntilTrip} days`}
                              </div>
                            </div>
                          </div>
                        )}

                        {trip.auto_save_amount && (
                          <div className="flex items-center gap-3">
                            <DollarSign className="h-4 w-4 sm:h-5 sm:w-5 text-gray-400" />
                            <div>
                              <div className="text-xs sm:text-sm text-gray-500">Auto Save</div>
                              <div className="font-medium text-sm sm:text-base">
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
                        className="bg-gradient-to-r from-purple-500 to-violet-600 text-white p-4 sm:p-6 rounded-xl"
                      >
                        <div className="text-center mb-4 sm:mb-6">
                          <div className="text-3xl sm:text-4xl mb-2">🎉</div>
                          <h3 className="text-lg sm:text-xl font-bold mb-2">Trip Fully Funded!</h3>
                          <p className="text-sm sm:text-base">Your {trip.category} adventure is ready to book. Time to make it happen!</p>
                        </div>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                          <a
                            href={bookingLinks.flights}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="bg-white/20 backdrop-blur-sm rounded-lg p-2 sm:p-3 text-center hover:bg-white/30 transition-colors"
                          >
                            <Plane className="h-4 w-4 sm:h-6 sm:w-6 mx-auto mb-1 sm:mb-2" />
                            <div className="text-xs sm:text-sm font-medium">Book Flights</div>
                            <ExternalLink className="h-2 w-2 sm:h-3 sm:w-3 mx-auto mt-1" />
                          </a>
                          <a
                            href={bookingLinks.hotels}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="bg-white/20 backdrop-blur-sm rounded-lg p-2 sm:p-3 text-center hover:bg-white/30 transition-colors"
                          >
                            <MapPin className="h-4 w-4 sm:h-6 sm:w-6 mx-auto mb-1 sm:mb-2" />
                            <div className="text-xs sm:text-sm font-medium">Book Hotels</div>
                            <ExternalLink className="h-2 w-2 sm:h-3 sm:w-3 mx-auto mt-1" />
                          </a>
                          <a
                            href={bookingLinks.activities}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="bg-white/20 backdrop-blur-sm rounded-lg p-2 sm:p-3 text-center hover:bg-white/30 transition-colors"
                          >
                            <Camera className="h-4 w-4 sm:h-6 sm:w-6 mx-auto mb-1 sm:mb-2" />
                            <div className="text-xs sm:text-sm font-medium">Activities</div>
                            <ExternalLink className="h-2 w-2 sm:h-3 sm:w-3 mx-auto mt-1" />
                          </a>
                        </div>
                      </motion.div>
                    )}

                    {/* Manual Transaction Form */}
                    {!isCompleted && (
                      <div className="bg-gray-50 p-4 sm:p-6 rounded-xl">
                        <h3 className="text-base sm:text-lg font-semibold mb-4 flex items-center gap-2">
                          <DollarSign className="h-4 w-4 sm:h-5 sm:w-5 text-purple-600" />
                          Add Funds to Trip
                        </h3>
                        
                        {/* Account Details for Transfer */}
                        <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                          <h4 className="font-medium text-blue-900 mb-3 text-sm">Transfer to this account to add funds:</h4>
                          <div className="text-xs text-blue-800 space-y-2">
                            <div className="flex justify-between items-center">
                              <span>Account Number:</span>
                              <span 
                                className="font-mono select-all cursor-pointer bg-white px-2 py-1 rounded border"
                                onClick={() => {
                                  navigator.clipboard.writeText('1234567890')
                                  toast.success('Account number copied!')
                                }}
                              >
                                1234567890
                              </span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span>Account Name:</span>
                              <span 
                                className="select-all cursor-pointer bg-white px-2 py-1 rounded border"
                                onClick={() => {
                                  navigator.clipboard.writeText('Targett Savings')
                                  toast.success('Account name copied!')
                                }}
                              >
                                Targett Savings
                              </span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span>Bank:</span>
                              <span className="bg-white px-2 py-1 rounded border">Kuda Microfinance Bank</span>
                            </div>
                          </div>
                          <p className="text-xs text-blue-600 mt-2">Click on account details to copy • Transfers reflect within 5 minutes</p>
                        </div>

                        {/* Quick Amount Buttons */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
                          {quickAmounts.map((quickAmount) => (
                            <button
                              key={quickAmount}
                              onClick={() => setAmount(quickAmount.toString())}
                              className="py-2 px-2 sm:px-3 text-xs sm:text-sm border border-gray-300 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition-colors"
                            >
                              {formatAmount(quickAmount)}
                            </button>
                          ))}
                        </div>

                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Amount
                            </label>
                            <div className="relative">
                              <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                              <input
                                type="number"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm sm:text-base"
                                placeholder="Enter amount"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Note (optional)
                            </label>
                            <input
                              type="text"
                              value={description}
                              onChange={(e) => setDescription(e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm sm:text-base"
                              placeholder="e.g., Bonus money, Side hustle earnings"
                            />
                          </div>

                          <div className="flex gap-3">
                            <Button
                              onClick={() => handleTransaction('deposit')}
                              className="flex-1 flex items-center justify-center gap-2 text-sm bg-black hover:bg-gray-800"
                              isLoading={loading}
                              disabled={!amount}
                            >
                              <Plus className="h-3 w-3 sm:h-4 sm:w-4" />
                              Add to Fund
                            </Button>
                          </div>

                          {/* Progress Indicator */}
                          {amount && (
                            <div className="mt-4 p-3 bg-purple-50 rounded-lg">
                              <p className="text-purple-800 text-xs sm:text-sm">
                                Adding {formatAmount(parseFloat(amount))} will bring you to{' '}
                                <strong>{formatAmount(trip.current_amount + parseFloat(amount))}</strong>
                                {' '}({Math.round(((trip.current_amount + parseFloat(amount)) / trip.target_amount) * 100)}% of your goal)
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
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

                {activeTab === 'itinerary' && (
                  <TripItinerary 
                    trip={trip} 
                    currency={currency}
                    onActivitySelect={(activity, cost) => {
                      // Add selected activity cost to trip budget
                      toast.success(`Added ${formatAmount(cost)} for ${activity} to your budget`)
                    }}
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
                      // Refresh trip data when members change
                      window.location.reload()
                    }}
                  />
                )}

                {activeTab === 'activities' && (
                  <div className="space-y-6">
                    <Card>
                      <CardHeader>
                        <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                          <Camera className="h-5 w-5 text-purple-600" />
                          Popular Activities in {trip.category}
                        </h3>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {getPopularActivities(trip.category).map((activity, index) => (
                            <div key={index} className="border border-gray-200 rounded-lg hover:border-purple-300 transition-colors overflow-hidden">
                              <div 
                                className="h-32 bg-cover bg-center"
                                style={{ backgroundImage: `url(${activity.image})` }}
                              >
                                <div className="h-full bg-black/40 flex items-end p-3">
                                  <h4 className="font-medium text-white">{activity.name}</h4>
                                </div>
                              </div>
                              <div className="p-4">
                                <p className="text-sm text-gray-600 mb-3">{activity.description}</p>
                                <div className="flex justify-between items-center">
                                  <span className="text-sm font-semibold text-purple-600">{formatAmount(activity.price)}</span>
                                  <a
                                    href={activity.bookingUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-xs text-blue-600 hover:text-blue-700 flex items-center gap-1"
                                  >
                                    Book Now <ExternalLink className="h-3 w-3" />
                                  </a>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}
              </CardContent>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )

  function getPopularActivities(destination: string): Array<{name: string, description: string, price: number, bookingUrl: string, image: string}> {
    const activities: { [key: string]: Array<{name: string, description: string, price: number, bookingUrl: string, image: string}> } = {
      'London': [
        { name: 'London Eye', description: 'Iconic observation wheel with city views', price: 35000, bookingUrl: 'https://www.londoneye.com/', image: 'https://images.pexels.com/photos/460672/pexels-photo-460672.jpeg?auto=compress&cs=tinysrgb&w=400' },
        { name: 'Tower of London', description: 'Historic castle and Crown Jewels', price: 40000, bookingUrl: 'https://www.hrp.org.uk/tower-of-london/', image: 'https://images.pexels.com/photos/726484/pexels-photo-726484.jpeg?auto=compress&cs=tinysrgb&w=400' },
        { name: 'West End Show', description: 'World-class theater productions', price: 60000, bookingUrl: 'https://www.officiallondontheatre.com/', image: 'https://images.pexels.com/photos/109669/pexels-photo-109669.jpeg?auto=compress&cs=tinysrgb&w=400' },
        { name: 'Thames River Cruise', description: 'Scenic boat tour along the Thames', price: 25000, bookingUrl: 'https://www.thamesclippers.com/', image: 'https://images.pexels.com/photos/672532/pexels-photo-672532.jpeg?auto=compress&cs=tinysrgb&w=400' }
      ],
      'Paris': [
        { name: 'Eiffel Tower', description: 'Iconic iron tower with panoramic views', price: 30000, bookingUrl: 'https://www.toureiffel.paris/', image: 'https://images.pexels.com/photos/338515/pexels-photo-338515.jpeg?auto=compress&cs=tinysrgb&w=400' },
        { name: 'Louvre Museum', description: 'World\'s largest art museum', price: 20000, bookingUrl: 'https://www.louvre.fr/', image: 'https://images.pexels.com/photos/2675266/pexels-photo-2675266.jpeg?auto=compress&cs=tinysrgb&w=400' },
        { name: 'Seine River Cruise', description: 'Romantic boat tour through Paris', price: 18000, bookingUrl: 'https://www.bateaux-parisiens.com/', image: 'https://images.pexels.com/photos/1530259/pexels-photo-1530259.jpeg?auto=compress&cs=tinysrgb&w=400' },
        { name: 'Versailles Palace', description: 'Opulent royal palace and gardens', price: 35000, bookingUrl: 'https://www.chateauversailles.fr/', image: 'https://images.pexels.com/photos/2363/france-landmark-lights-night.jpg?auto=compress&cs=tinysrgb&w=400' }
      ],
      'Dubai': [
        { name: 'Burj Khalifa', description: 'World\'s tallest building observation deck', price: 45000, bookingUrl: 'https://www.burjkhalifa.ae/', image: 'https://images.pexels.com/photos/1470502/pexels-photo-1470502.jpeg?auto=compress&cs=tinysrgb&w=400' },
        { name: 'Desert Safari', description: 'Thrilling dune bashing and camel rides', price: 55000, bookingUrl: 'https://www.viator.com/', image: 'https://images.pexels.com/photos/3889855/pexels-photo-3889855.jpeg?auto=compress&cs=tinysrgb&w=400' },
        { name: 'Dubai Mall Aquarium', description: 'Massive underwater tunnel aquarium', price: 25000, bookingUrl: 'https://www.thedubaiaquarium.com/', image: 'https://images.pexels.com/photos/3889742/pexels-photo-3889742.jpeg?auto=compress&cs=tinysrgb&w=400' },
        { name: 'Dhow Cruise', description: 'Traditional boat dinner cruise', price: 40000, bookingUrl: 'https://www.viator.com/', image: 'https://images.pexels.com/photos/3889855/pexels-photo-3889855.jpeg?auto=compress&cs=tinysrgb&w=400' }
      ],
      'default': [
        { name: 'City Walking Tour', description: 'Guided exploration of local highlights', price: 15000, bookingUrl: 'https://www.viator.com/', image: 'https://images.pexels.com/photos/1008155/pexels-photo-1008155.jpeg?auto=compress&cs=tinysrgb&w=400' },
        { name: 'Local Food Tour', description: 'Taste authentic regional cuisine', price: 25000, bookingUrl: 'https://www.viator.com/', image: 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=400' },
        { name: 'Cultural Museum Visit', description: 'Learn about local history and culture', price: 12000, bookingUrl: 'https://www.viator.com/', image: 'https://images.pexels.com/photos/1004584/pexels-photo-1004584.jpeg?auto=compress&cs=tinysrgb&w=400' },
        { name: 'Scenic Viewpoint', description: 'Best panoramic views of the city', price: 8000, bookingUrl: 'https://www.viator.com/', image: 'https://images.pexels.com/photos/1008155/pexels-photo-1008155.jpeg?auto=compress&cs=tinysrgb&w=400' }
      ]
    }

    const destKey = Object.keys(activities).find(key => 
      destination.toLowerCase().includes(key.toLowerCase())
    )
    
    return activities[destKey || 'default']
  }
}