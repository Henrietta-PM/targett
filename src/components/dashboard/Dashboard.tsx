import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Plus, Plane, MapPin, Calendar, DollarSign, Target, TrendingUp, Settings, Trash2, Menu, X } from 'lucide-react'
import { Button } from '../ui/Button'
import { Card, CardContent, CardHeader } from '../ui/Card'
import { TripCard } from '../trips/TripCard'
import { CreateTripModal } from '../trips/CreateTripModal'
import { TripDetailModal } from '../trips/TripDetailModal'
import { SettingsPage } from '../settings/SettingsPage'
import { useTrips } from '../../hooks/useTrips'
import { useAuth } from '../../hooks/useAuth'
import { Database } from '../../lib/supabase'
import toast from 'react-hot-toast'

type Trip = Database['public']['Tables']['goals']['Row']

export const Dashboard: React.FC = () => {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [currency, setCurrency] = useState('NGN')
  const [deletingTripId, setDeletingTripId] = useState<string | null>(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { trips, loading, deleteTrip } = useTrips()
  const { user, signOut } = useAuth()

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

  const totalSaved = trips.reduce((acc, trip) => acc + trip.current_amount, 0)
  const totalTarget = trips.reduce((acc, trip) => acc + trip.target_amount, 0)
  const completedTrips = trips.filter(trip => trip.current_amount >= trip.target_amount).length
  const activeTrips = trips.filter(trip => trip.status === 'active').length

  const handleDeleteTrip = async (tripId: string) => {
    const confirmed = window.confirm('Are you sure you want to delete this trip? This action cannot be undone.')
    if (!confirmed) return

    setDeletingTripId(tripId)
    try {
      const { error } = await deleteTrip(tripId)
      if (error) throw error
      toast.success('Trip deleted successfully')
    } catch (error: any) {
      toast.error('Failed to delete trip: ' + error.message)
    } finally {
      setDeletingTripId(null)
    }
  }

  const stats = [
    {
      title: 'Total Saved',
      value: formatAmount(totalSaved),
      icon: DollarSign,
      color: 'from-purple-500 to-purple-600',
      bgColor: 'bg-purple-50',
      textColor: 'text-purple-600',
      change: 'Ready for adventures'
    },
    {
      title: 'Active Trips',
      value: activeTrips.toString(),
      icon: Plane,
      color: 'from-violet-500 to-violet-600',
      bgColor: 'bg-violet-50',
      textColor: 'text-violet-600',
      change: `${trips.length} total planned`
    },
    {
      title: 'Trips Funded',
      value: completedTrips.toString(),
      icon: Target,
      color: 'from-indigo-500 to-indigo-600',
      bgColor: 'bg-indigo-50',
      textColor: 'text-indigo-600',
      change: 'Dreams achieved!'
    },
    {
      title: 'Progress',
      value: `${totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0}%`,
      icon: TrendingUp,
      color: 'from-fuchsia-500 to-fuchsia-600',
      bgColor: 'bg-fuchsia-50',
      textColor: 'text-fuchsia-600',
      change: `${formatAmount(totalTarget - totalSaved)} to go`
    }
  ]

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-violet-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your trips...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-violet-100">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Mobile Header */}
        <div className="flex items-center justify-between mb-6 lg:hidden">
          <div>
            <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Plane className="h-5 w-5 text-purple-600" />
              Targett
            </h1>
            <p className="text-gray-600 text-sm">Welcome back, {user?.user_metadata?.full_name || 'Traveler'}!</p>
          </div>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg hover:bg-gray-100"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden mb-6 bg-white rounded-lg shadow-lg p-4 space-y-3">
            <Button
              onClick={() => {
                setIsCreateModalOpen(true)
                setMobileMenuOpen(false)
              }}
              className="w-full flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Plan New Trip
            </Button>
            <Button 
              variant="outline" 
              onClick={() => {
                setIsSettingsOpen(true)
                setMobileMenuOpen(false)
              }}
              className="w-full flex items-center gap-2"
            >
              <Settings className="h-4 w-4" />
              Settings
            </Button>
          </div>
        )}

        {/* Desktop Header */}
        <div className="hidden lg:flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Plane className="h-6 w-6 text-purple-600" />
              Targett
            </h1>
            <p className="text-gray-600">Welcome back, {user?.user_metadata?.full_name || 'Traveler'}!</p>
          </div>
          <div className="flex items-center gap-4">
            <Button
              onClick={() => setIsCreateModalOpen(true)}
              className="flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Plan New Trip
            </Button>
            <Button 
              variant="ghost" 
              onClick={() => setIsSettingsOpen(true)}
              className="flex items-center gap-2"
            >
              <Settings className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-8">
          {stats.map((stat, index) => {
            const Icon = stat.icon
            return (
              <motion.div
                key={stat.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
              >
                <Card className="h-full">
                  <CardContent className="p-4 sm:p-6">
                    <div className="flex items-center space-x-4">
                      <div className={`p-2 sm:p-3 rounded-lg ${stat.bgColor}`}>
                        <Icon className={`h-5 w-5 sm:h-6 sm:w-6 ${stat.textColor}`} />
                      </div>
                      <div className="flex-1 space-y-1">
                        <p className="text-xs sm:text-sm font-medium text-gray-600">{stat.title}</p>
                        <p className="text-lg sm:text-2xl font-bold text-gray-900">{stat.value}</p>
                        <p className="text-xs text-gray-500 leading-tight">{stat.change}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )
          })}
        </div>

        {/* Trips Section */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4 sm:mb-6">
            <h2 className="text-lg sm:text-xl font-bold text-gray-900 flex items-center gap-2">
              <MapPin className="h-4 w-4 sm:h-5 sm:w-5 text-purple-600" />
              Your Trip Plans
            </h2>
            {trips.length > 0 && (
              <Button
                variant="outline"
                onClick={() => setIsCreateModalOpen(true)}
                className="flex items-center gap-2 text-xs sm:text-sm px-3 py-2"
                size="sm"
              >
                <Plus className="h-3 w-3 sm:h-4 sm:w-4" />
                <span className="hidden sm:inline">Add Trip</span>
                <span className="sm:hidden">Add</span>
              </Button>
            )}
          </div>

          {trips.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <Card className="text-center py-12 sm:py-16">
                <CardContent>
                  <div className="w-16 h-16 sm:w-24 sm:h-24 bg-gradient-to-r from-purple-500 to-violet-600 rounded-full flex items-center justify-center mx-auto mb-4 sm:mb-6">
                    <Plane className="h-8 w-8 sm:h-12 sm:w-12 text-white" />
                  </div>
                  <h3 className="text-xl sm:text-2xl font-semibold text-gray-900 mb-2 sm:mb-3">
                    Ready for Your Next Adventure?
                  </h3>
                  <p className="text-gray-600 mb-6 sm:mb-8 max-w-md mx-auto text-sm sm:text-base">
                    Start planning your dream trip! Whether it's a weekend getaway, 
                    European adventure, or tropical paradise - we'll help you save for it systematically.
                  </p>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 mb-6 sm:mb-8 max-w-2xl mx-auto">
                    <div className="text-center">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-2 sm:mb-3">
                        <MapPin className="h-5 w-5 sm:h-6 sm:w-6 text-purple-600" />
                      </div>
                      <h4 className="font-medium text-gray-900 text-sm sm:text-base">Choose Destination</h4>
                      <p className="text-xs sm:text-sm text-gray-600">Pick where you want to go</p>
                    </div>
                    <div className="text-center">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 bg-violet-100 rounded-lg flex items-center justify-center mx-auto mb-2 sm:mb-3">
                        <DollarSign className="h-5 w-5 sm:h-6 sm:w-6 text-violet-600" />
                      </div>
                      <h4 className="font-medium text-gray-900 text-sm sm:text-base">Set Budget</h4>
                      <p className="text-xs sm:text-sm text-gray-600">Plan your trip costs</p>
                    </div>
                    <div className="text-center">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 bg-indigo-100 rounded-lg flex items-center justify-center mx-auto mb-2 sm:mb-3">
                        <Calendar className="h-5 w-5 sm:h-6 sm:w-6 text-indigo-600" />
                      </div>
                      <h4 className="font-medium text-gray-900 text-sm sm:text-base">Save & Go</h4>
                      <p className="text-xs sm:text-sm text-gray-600">Reach your goal and travel</p>
                    </div>
                  </div>

                  <Button
                    onClick={() => setIsCreateModalOpen(true)}
                    size="lg"
                    className="flex items-center gap-2"
                  >
                    <Plus className="h-4 w-4 sm:h-5 sm:w-5" />
                    Plan Your First Trip
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          ) : (
            <div className="relative lg:pl-8">
              {/* Journey Line - Desktop Only */}
              <div className="absolute left-6 top-0 bottom-0 w-1 bg-gradient-to-b from-purple-500 via-violet-500 to-purple-500 opacity-30 hidden lg:block rounded-full"></div>
              
              {/* Trip Cards */}
              <div className="space-y-6 lg:space-y-8">
                {trips.map((trip, index) => (
                  <motion.div 
                    key={trip.id} 
                    className="relative group"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.5, delay: index * 0.1 }}
                  >
                    {/* Journey Pin - Desktop Only */}
                    <div className="absolute -left-8 top-1/2 transform -translate-y-1/2 w-6 h-6 bg-gradient-to-r from-purple-500 to-violet-600 rounded-full border-4 border-white shadow-lg z-10 hidden lg:flex items-center justify-center">
                      <MapPin className="h-3 w-3 text-white" />
                    </div>
                    
                    {/* Trip Number Badge - Mobile */}
                    <div className="absolute top-4 left-4 w-8 h-8 bg-gradient-to-r from-purple-500 to-violet-600 rounded-full flex items-center justify-center text-white font-bold text-sm z-10 lg:hidden">
                      {index + 1}
                    </div>
                    
                    <div className="lg:ml-8">
                      <TripCard
                        trip={trip}
                        onClick={() => setSelectedTrip(trip)}
                        currency={currency}
                      />
                    </div>
                    
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDeleteTrip(trip.id)
                      }}
                      disabled={deletingTripId === trip.id}
                      className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-red-500 hover:bg-red-600 text-white p-2 rounded-full"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </motion.div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      <CreateTripModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        currency={currency}
      />

      {selectedTrip && (
        <TripDetailModal
          trip={selectedTrip}
          isOpen={!!selectedTrip}
          onClose={() => setSelectedTrip(null)}
          currency={currency}
        />
      )}

      <SettingsPage
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        currency={currency}
        onCurrencyChange={setCurrency}
      />
    </div>
  )
}