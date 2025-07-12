import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Plus, Plane, MapPin, Calendar, DollarSign, Target, TrendingUp, User, LogOut, Trash2, Menu, X, ChevronDown } from 'lucide-react'
import { Button } from '../ui/Button'
import { Card, CardContent, CardHeader } from '../ui/Card'
import { TripCard } from '../trips/TripCard'
import { TripDetailModal } from '../trips/TripDetailModal'
import { SettingsPage } from '../settings/SettingsPage'
import { ExplorePage } from './ExplorePage'
import { CreateTripPage } from '../trips/CreateTripPage'
import { useTrips } from '../../hooks/useTrips'
import { useAuth } from '../../hooks/useAuth'
import { Database } from '../../lib/supabase'
import toast from 'react-hot-toast'

type Trip = Database['public']['Tables']['goals']['Row']

export const Dashboard: React.FC = () => {
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [currency, setCurrency] = useState('NGN')
  const [deletingTripId, setDeletingTripId] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState<'dashboard' | 'explore' | 'create-trip'>('dashboard')
  const [currentModalTab, setCurrentModalTab] = useState<'overview' | 'banking'>('overview')
  const [activeTripsTab, setActiveTripsTab] = useState<'active' | 'completed'>('active')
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
  
  const filteredTrips = trips.filter(trip => {
    if (activeTripsTab === 'completed') {
      return trip.current_amount >= trip.target_amount || trip.status === 'completed'
    }
    return trip.current_amount < trip.target_amount && trip.status === 'active'
  })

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

  const handleTripCardClick = (trip: Trip) => {
    setSelectedTrip(trip)
  }

  const handleViewDetails = (trip: Trip) => {
    setSelectedTrip(trip)
    setCurrentModalTab('overview')
  }

  const handleAddFunds = (trip: Trip) => {
    setSelectedTrip(trip)
    setCurrentModalTab('banking')
  }

  const stats = [
    {
      title: 'Total Saved',
      value: formatAmount(totalSaved),
      icon: DollarSign,
      gradient: 'from-emerald-500 to-teal-600',
      bgColor: 'bg-emerald-50',
      textColor: 'text-emerald-600',
      change: 'Ready for adventures'
    },
    {
      title: 'Active Trips',
      value: activeTrips.toString(),
      icon: Plane,
      gradient: 'from-blue-500 to-indigo-600',
      bgColor: 'bg-blue-50',
      textColor: 'text-blue-600',
      change: `${trips.length} total planned`
    },
    {
      title: 'Trips Funded',
      value: completedTrips.toString(),
      icon: Target,
      gradient: 'from-purple-500 to-violet-600',
      bgColor: 'bg-purple-50',
      textColor: 'text-purple-600',
      change: 'Dreams achieved!'
    },
    {
      title: 'Progress',
      value: `${totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0}%`,
      icon: TrendingUp,
      gradient: 'from-orange-500 to-red-600',
      bgColor: 'bg-orange-50',
      textColor: 'text-orange-600',
      change: `${formatAmount(totalTarget - totalSaved)} to go`
    }
  ]

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your trips...</p>
        </div>
      </div>
    )
  }

  if (currentPage === 'create-trip') {
    return (
      <CreateTripPage 
        onBack={() => setCurrentPage('dashboard')}
        currency={currency}
      />
    )
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16 lg:h-20">
            <div className="flex items-center gap-4 lg:gap-8">
              <h1 className="text-xl font-bold flex items-center gap-2">
                <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center">
                  <Plane className="h-4 w-4 text-white" />
                </div>
                <span className="text-black">Targett</span>
              </h1>
              <div className="hidden lg:block">
                <p className="text-gray-600">Welcome back, {user?.user_metadata?.full_name || 'Traveler'}!</p>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-4">
              <Button
                onClick={() => setCurrentPage('create-trip')}
                className="flex items-center gap-2 bg-black hover:bg-gray-800 text-white"
                size="sm"
              >
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">Plan a Trip</span>
                <span className="sm:hidden">Plan</span>
              </Button>
              <div className="relative">
                <Button
                  onClick={() => setShowProfileMenu(!showProfileMenu)}
                  variant="ghost"
                  size="sm"
                  className="flex items-center gap-2 border-gray-300 hover:border-gray-400"
                >
                  <User className="h-4 w-4" />
                  <ChevronDown className="h-3 w-3" />
                </Button>
                
                {showProfileMenu && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
                    <button
                      onClick={() => {
                        setIsSettingsOpen(true)
                        setShowProfileMenu(false)
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                    >
                      <User className="h-4 w-4" />
                      Settings
                    </button>
                    <button
                      onClick={async () => {
                        await signOut()
                        setShowProfileMenu(false)
                        toast.success('Signed out successfully')
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                    >
                      <LogOut className="h-4 w-4" />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Tab Navigation */}
      <div className="bg-white border-b border-gray-200 sticky top-16 lg:top-20 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 sm:gap-4 py-4">
            <Button
              onClick={() => setCurrentPage('dashboard')}
              variant={currentPage === 'dashboard' ? 'primary' : 'ghost'}
              size="sm"
              className={`text-xs sm:text-sm ${currentPage === 'dashboard' ? 'bg-black hover:bg-gray-800' : ''}`}
            >
              My Trips
            </Button>
            <Button
              onClick={() => setCurrentPage('explore')}
              variant={currentPage === 'explore' ? 'primary' : 'ghost'}
              size="sm"
              className={`text-xs sm:text-sm ${currentPage === 'explore' ? 'bg-black hover:bg-gray-800' : ''}`}
            >
              Explore
            </Button>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {currentPage === 'dashboard' ? (
          <>
            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
              {stats.map((stat, index) => {
                const Icon = stat.icon
                return (
                  <motion.div
                    key={stat.title}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: index * 0.1 }}
                  >
                    <Card className="relative overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                      <div className={`absolute inset-0 bg-gradient-to-br ${stat.gradient} opacity-5`} />
                      <CardContent className="p-6">
                        <div className="flex items-center justify-between mb-4">
                          <div className={`p-3 rounded-xl bg-gradient-to-br ${stat.gradient}`}>
                            <Icon className="h-6 w-6 text-white" />
                          </div>
                          <div className="text-right">
                            <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                          </div>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-600 mb-1">{stat.title}</p>
                          <p className="text-xs text-gray-500">{stat.change}</p>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )
              })}
            </div>

            {/* Trip Plans Section */}
            <div className="mb-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Your Trip Plans</h2>
                <Button
                  onClick={() => setCurrentPage('create-trip')}
                  className="flex items-center gap-2 bg-black hover:bg-gray-800 text-white"
                >
                  <Plus className="h-4 w-4" />
                  Create New Goal
                </Button>
              </div>
              
              {/* Trip Tabs */}
              <div className="flex items-center gap-4 mb-6">
                <button
                  onClick={() => setActiveTripsTab('active')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    activeTripsTab === 'active'
                      ? 'bg-black text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  Active Trips ({trips.filter(t => t.current_amount < t.target_amount && t.status === 'active').length})
                </button>
                <button
                  onClick={() => setActiveTripsTab('completed')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    activeTripsTab === 'completed'
                      ? 'bg-black text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  Completed Trips ({trips.filter(t => t.current_amount >= t.target_amount || t.status === 'completed').length})
                </button>
              </div>

              {filteredTrips.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5 }}
                >
                  <Card className="text-center py-16 border-0 shadow-lg bg-gradient-to-br from-white to-blue-50">
                    <CardContent>
                      <div className="w-20 h-20 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full flex items-center justify-center mx-auto mb-6">
                        <Plane className="h-10 w-10 text-white" />
                      </div>
                      <h3 className="text-2xl font-bold text-gray-900 mb-3">
                        {activeTripsTab === 'active' ? 'Ready for Your Next Adventure?' : 'No Completed Trips Yet'}
                      </h3>
                      <p className="text-gray-600 mb-8 max-w-md mx-auto">
                        {activeTripsTab === 'active' 
                          ? 'Start planning your dream trip! Whether it\'s a weekend getaway, European adventure, or tropical paradise - we\'ll help you save for it systematically.'
                          : 'Complete your active trips to see them here. Fully funded trips and checked-off checklists will appear in this section.'
                        }
                      </p>
                      
                      {activeTripsTab === 'active' && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8 max-w-2xl mx-auto">
                        <div className="text-center">
                          <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-violet-600 rounded-xl flex items-center justify-center mx-auto mb-3">
                            <MapPin className="h-6 w-6 text-white" />
                          </div>
                          <h4 className="font-semibold text-gray-900">Choose Destination</h4>
                          <p className="text-sm text-gray-600">Pick where you want to go</p>
                        </div>
                        <div className="text-center">
                          <div className="w-12 h-12 bg-gradient-to-r from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center mx-auto mb-3">
                            <DollarSign className="h-6 w-6 text-white" />
                          </div>
                          <h4 className="font-semibold text-gray-900">Set Budget</h4>
                          <p className="text-sm text-gray-600">Plan your trip costs</p>
                        </div>
                        <div className="text-center">
                          <div className="w-12 h-12 bg-gradient-to-r from-orange-500 to-red-600 rounded-xl flex items-center justify-center mx-auto mb-3">
                            <Calendar className="h-6 w-6 text-white" />
                          </div>
                          <h4 className="font-semibold text-gray-900">Save & Go</h4>
                          <p className="text-sm text-gray-600">Reach your goal and travel</p>
                        </div>
                      </div>
                      )}

                      {activeTripsTab === 'active' && (
                        <Button
                        onClick={() => setCurrentPage('create-trip')}
                        size="lg"
                        className="bg-black hover:bg-gray-800 text-white"
                      >
                        <Plus className="h-5 w-5 mr-2" />
                        Plan Your First Trip
                      </Button>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              ) : (
                <div className="w-full">
                  {/* Desktop Snake Flow */}
                  <div className="hidden lg:block">
                    <div className="relative">
                      {/* SVG Path for Snake Flow */}
                      <svg className="absolute inset-0 w-full pointer-events-none" style={{ zIndex: 0, height: `${Math.ceil(filteredTrips.length / 3) * 400}px` }}>
                        <defs>
                          <linearGradient id="pathGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#8b5cf6" />
                            <stop offset="100%" stopColor="#3b82f6" />
                          </linearGradient>
                        </defs>
                        {filteredTrips.map((_, index) => {
                          const row = Math.floor(index / 3)
                          const col = index % 3
                          const isEvenRow = row % 2 === 0
                          const actualCol = isEvenRow ? col : 2 - col
                          
                          const x = actualCol * 33.33 + 16.665 // Center of each column
                          const y = row * 400 + 200 // Center of each row
                          
                          if (index < filteredTrips.length - 1) {
                            const nextIndex = index + 1
                            const nextRow = Math.floor(nextIndex / 3)
                            const nextCol = nextIndex % 3
                            const nextIsEvenRow = nextRow % 2 === 0
                            const nextActualCol = nextIsEvenRow ? nextCol : 2 - nextCol
                            
                            const nextX = nextActualCol * 33.33 + 16.665
                            const nextY = nextRow * 400 + 200
                            
                            return (
                              <path
                                key={`path-${index}`}
                                d={`M ${x}% ${y}px L ${nextX}% ${nextY}px`}
                                stroke="url(#pathGradient)"
                                strokeWidth="3"
                                strokeDasharray="5,5"
                                fill="none"
                                opacity="0.6"
                              />
                            )
                          }
                          return null
                        })}
                      </svg>
                      
                      {/* Trip Cards Grid */}
                      <div className="grid grid-cols-3 gap-8" style={{ position: 'relative', zIndex: 1 }}>
                        {filteredTrips.map((trip, index) => {
                          const row = Math.floor(index / 3)
                          const col = index % 3
                          const isEvenRow = row % 2 === 0
                          const actualCol = isEvenRow ? col : 2 - col
                          
                          return (
                            <motion.div
                              key={trip.id}
                              className="relative group"
                              style={{ gridColumn: actualCol + 1 }}
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.5, delay: index * 0.1 }}
                            >
                              {/* Journey Pin */}
                              <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 w-8 h-8 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full flex items-center justify-center text-white font-bold text-sm z-20 shadow-lg border-2 border-white">
                                {index + 1}
                              </div>
                              
                              <div className="mt-4">
                                <TripCard
                                  trip={trip}
                                  onViewDetails={handleViewDetails}
                                  onAddFunds={() => handleAddFunds(trip)}
                                  currency={currency}
                                />
                                
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleDeleteTrip(trip.id)
                                  }}
                                  disabled={deletingTripId === trip.id}
                                  className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-red-500 hover:bg-red-600 text-white p-2 rounded-full shadow-lg"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            </motion.div>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                  
                  {/* Mobile/Tablet Vertical Flow */}
                  <div className="lg:hidden">
                    <div className="relative max-w-2xl mx-auto">
                      {/* Journey Path */}
                      <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gradient-to-b from-purple-500 to-blue-500 opacity-30"></div>
                      
                      {/* Trip Cards in Vertical Flow */}
                      <div className="space-y-8">
                    {filteredTrips.map((trip, index) => (
                      <motion.div
                        key={trip.id}
                        className="relative group"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.5, delay: index * 0.1 }}
                      >
                        {/* Location Pin */}
                        <div className="absolute -left-2 top-8 w-6 h-6 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full flex items-center justify-center text-white font-bold text-xs z-20 shadow-lg border-2 border-white">
                          {index + 1}
                        </div>
                        
                        {/* Connecting Line to Next Destination */}
                        {index < trips.length - 1 && (
                          <div className="absolute left-1 top-16 w-4 h-8 flex items-center justify-center z-10">
                            <div className="w-0.5 h-full bg-gradient-to-b from-purple-500 to-blue-500 opacity-50"></div>
                          </div>
                        )}
                        
                        <div className="ml-12">
                          <TripCard
                            trip={trip}
                            onViewDetails={handleViewDetails}
                            onAddFunds={() => handleAddFunds(trip)}
                            currency={currency}
                          />
                          
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleDeleteTrip(trip.id)
                            }}
                            disabled={deletingTripId === trip.id}
                            className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-red-500 hover:bg-red-600 text-white p-2 rounded-full shadow-lg"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          <ExplorePage currency={currency} />
        )}
      </main>

      {selectedTrip && (
        <TripDetailModal
          trip={selectedTrip}
          isOpen={!!selectedTrip}
          onClose={() => setSelectedTrip(null)}
          currency={currency}
          openTab={currentModalTab}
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