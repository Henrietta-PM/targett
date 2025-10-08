import React, { useState, useEffect } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Plus, Plane, MapPin, Calendar, DollarSign, Target, TrendingUp, User, LogOut, Trash2, Menu, X, ChevronDown } from 'lucide-react'
import { Button } from '../ui/Button'
import { Card, CardContent, CardHeader } from '../ui/Card'
import { TripCard } from '../trips/TripCard'
import { TripDetailModal } from '../trips/TripDetailModal'
import { SettingsPage } from '../settings/SettingsPage'
import { SettingsPageFull } from '../settings/SettingsPageFull'
import { TripDetailPage } from '../trips/TripDetailPage'
import { ExplorePage } from './ExplorePage'
import { AgencyDashboard } from './AgencyDashboard'
import { CreateTripPage } from '../trips/CreateTripPage'
import { useTrips } from '../../hooks/useTrips'
import { useAuth } from '../../hooks/useAuth'
import { Database } from '../../lib/supabase'
import toast from 'react-hot-toast'

type Trip = Database['public']['Tables']['goals']['Row']

export const Dashboard: React.FC = () => {
  const { user, signOut } = useAuth()
  const { trips, loading, deleteTrip } = useTrips()
  const { tripId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [currency, setCurrency] = useState('NGN')
  const [deletingTripId, setDeletingTripId] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState<'dashboard' | 'explore' | 'create-trip'>('dashboard')
  const [currentModalTab, setCurrentModalTab] = useState<'overview' | 'banking'>('overview')
  const [activeTripsTab, setActiveTripsTab] = useState<'active' | 'completed'>('active')
  const [tripFilter, setTripFilter] = useState<'all' | 'action-needed'>('all')
  const [isMobile, setIsMobile] = useState(false)
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null)

  useEffect(() => {
    // Check if mobile
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 1024)
    }
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => {
      window.removeEventListener('resize', checkMobile)
    }
  }, [])

  // Handle URL-based navigation
  useEffect(() => {
    if (tripId && trips.length > 0) {
      const trip = trips.find(t => t.id === tripId)
      if (trip) {
        setSelectedTripId(tripId)
      } else {
        // Trip not found, redirect to dashboard
        navigate('/dashboard', { replace: true })
      }
    } else if (location.pathname === '/settings') {
      setIsSettingsOpen(true)
    } else if (location.pathname === '/explore') {
      setCurrentPage('explore')
    } else {
      setCurrentPage('dashboard')
      setSelectedTripId(null)
      setIsSettingsOpen(false)
    }
  }, [tripId, trips, location.pathname, navigate])
  // Show agency dashboard for agency users - after all hooks are called
  if (user?.user_metadata?.user_type === 'agency') {
    return <AgencyDashboard />
  }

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
  const actionNeededTrips = trips.filter(trip => 
    trip.current_amount >= trip.target_amount && trip.status === 'active'
  ).length
  
  let filteredTrips = trips.filter(trip => {
    if (activeTripsTab === 'completed') {
      // Check if all checklist items are completed AND target date has passed
      const targetDatePassed = trip.target_date ? new Date(trip.target_date) < new Date() : false
      return trip.status === 'completed' || (trip.current_amount >= trip.target_amount && targetDatePassed)
    }
    return trip.status === 'active'
  })
  
  // Apply action needed filter
  if (tripFilter === 'action-needed') {
    filteredTrips = filteredTrips.filter(trip => trip.current_amount >= trip.target_amount)
  }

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
    navigate(`/trip/${trip.id}`)
  }

  const handleAddFunds = (trip: Trip) => {
    navigate(`/trip/${trip.id}`)
  }
  
  const handleCrossChecklist = (trip: Trip) => {
    navigate(`/trip/${trip.id}`)
  }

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

  // Show trip detail page if a trip is selected
  if (selectedTripId) {
    const selectedTrip = trips.find(t => t.id === selectedTripId)
    if (selectedTrip) {
      return (
        <TripDetailPage
          trip={selectedTrip}
          onBack={() => navigate('/dashboard')}
          currency={currency}
        />
      )
    }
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
                className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white"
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
                        navigate('/settings')
                        setShowProfileMenu(false)
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                    >
                      <User className="h-4 w-4" />
                      Settings
                    </button>
                    <button
                      onClick={async () => {
                        try {
                          setShowProfileMenu(false)
                          await signOut()
                          toast.success('Signed out successfully')
                        } catch (error) {
                          console.error('Sign out error:', error)
                          toast.error('Failed to sign out')
                        }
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

            {/* Trip Plans Section - Removed fixed height */}
            <div>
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
                <div className="flex flex-wrap gap-2 sm:gap-4">
                  <button
                    onClick={() => setActiveTripsTab('active')}
                    className={`px-3 sm:px-4 py-2 rounded-lg font-medium transition-colors text-sm ${
                      activeTripsTab === 'active'
                        ? 'bg-black text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    Active ({trips.filter(t => t.status === 'active').length})
                  </button>
                  <button
                    onClick={() => setActiveTripsTab('completed')}
                    className={`px-3 sm:px-4 py-2 rounded-lg font-medium transition-colors text-sm ${
                      activeTripsTab === 'completed'
                        ? 'bg-black text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    Completed ({trips.filter(t => {
                      const targetDatePassed = t.target_date ? new Date(t.target_date) < new Date() : false
                      return t.status === 'completed' || (t.current_amount >= t.target_amount && targetDatePassed)
                    }).length})
                  </button>
                  
                  {activeTripsTab === 'active' && actionNeededTrips > 0 && (
                    <button
                      onClick={() => setTripFilter(tripFilter === 'action-needed' ? 'all' : 'action-needed')}
                      className={`px-3 sm:px-4 py-2 rounded-lg font-medium transition-colors text-sm ${
                        tripFilter === 'action-needed'
                          ? 'bg-orange-500 text-white'
                          : 'bg-orange-100 text-orange-600 hover:bg-orange-200'
                      }`}
                    >
                      Action Needed ({actionNeededTrips})
                    </button>
                  )}
                </div>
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
                <div className="w-full relative">
                  {/* Desktop Snake Flow - 3 cards per row */}
                  {!isMobile ? (
                    <div className="relative">
                      {/* SVG Path for Snake Flow */}
                      {filteredTrips.length > 1 && (
                        <svg className="absolute inset-0 w-full h-full pointer-events-none z-0" style={{ height: `${Math.ceil(filteredTrips.length / 3) * 400}px` }}>
                          <defs>
                            <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                              <polygon points="0 0, 10 3.5, 0 7" fill="#9333ea" />
                            </marker>
                          </defs>
                          {filteredTrips.map((_, index) => {
                            if (index === filteredTrips.length - 1) return null
                            
                            const currentRow = Math.floor(index / 3)
                            const currentCol = index % 3
                            const nextRow = Math.floor((index + 1) / 3)
                            const nextCol = (index + 1) % 3
                            
                            // Calculate positions
                            const cardWidth = 300
                            const cardHeight = 350
                            const gap = 24
                            
                            let startX, startY, endX, endY
                            
                            if (currentRow === nextRow) {
                              // Same row - horizontal connection
                              startX = (currentCol + 1) * cardWidth + currentCol * gap + cardWidth / 2
                              startY = currentRow * cardHeight + currentRow * gap + cardHeight / 2
                              endX = nextCol * cardWidth + nextCol * gap + cardWidth / 2
                              endY = nextRow * cardHeight + nextRow * gap + cardHeight / 2
                            } else {
                              // Different row - vertical connection
                              startX = currentCol * cardWidth + currentCol * gap + cardWidth / 2
                              startY = (currentRow + 1) * cardHeight + currentRow * gap
                              endX = nextCol * cardWidth + nextCol * gap + cardWidth / 2
                              endY = nextRow * cardHeight + nextRow * gap
                            }
                            
                            return (
                              <g key={index}>
                                <path
                                  d={`M ${startX} ${startY} L ${endX} ${endY}`}
                                  stroke="#9333ea"
                                  strokeWidth="3"
                                  strokeDasharray="5,5"
                                  fill="none"
                                  markerEnd="url(#arrowhead)"
                                  className="animate-pulse"
                                />
                                <circle cx={endX} cy={endY} r="8" fill="#9333ea" />
                                <text x={endX} y={endY + 4} textAnchor="middle" fill="white" fontSize="10" fontWeight="bold">
                                  {index + 2}
                                </text>
                              </g>
                            )
                          })}
                        </svg>
                      )}
                      
                      {/* Trip Cards in Snake Pattern */}
                      <div className="grid grid-cols-3 gap-6 relative z-10">
                        {filteredTrips.map((trip, index) => {
                          const isFullyFunded = trip.current_amount >= trip.target_amount
                          
                          return (
                            <motion.div
                              key={trip.id}
                              className="relative group col-span-1"
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.5, delay: index * 0.1 }}
                            >
                              {/* Journey Badge for Mobile */}
                              <div className="absolute -top-3 -left-3 w-8 h-8 bg-gradient-to-r from-purple-500 to-violet-600 rounded-full flex items-center justify-center text-white font-bold text-sm z-20 shadow-lg">
                                {index + 1}
                              </div>
                              
                              {/* Journey Badge */}
                              <div className="absolute -top-3 -left-3 w-8 h-8 bg-gradient-to-r from-purple-500 to-violet-600 rounded-full flex items-center justify-center text-white font-bold text-sm z-20 shadow-lg">
                                {index + 1}
                              </div>
                              
                              {isFullyFunded && activeTripsTab === 'active' && (
                                <div className="absolute -top-2 -right-2 bg-orange-500 text-white text-xs px-2 py-1 rounded-full z-20 shadow-lg">
                                  Action Needed
                                </div>
                              )}
                              
                              <div>
                                <TripCard
                                  trip={trip}
                                  onViewDetails={handleViewDetails}
                                  onAddFunds={isFullyFunded ? () => handleCrossChecklist(trip) : () => handleAddFunds(trip)}
                                  currency={currency}
                                  isFullyFunded={isFullyFunded}
                                  isCompleted={activeTripsTab === 'completed'}
                                  duration={getDurationFromTrip(trip)}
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
                  ) : (
                    /* Mobile/Tablet Vertical Flow */
                    <div className="space-y-6">
                      {filteredTrips.map((trip, index) => {
                        const isFullyFunded = trip.current_amount >= trip.target_amount
                        
                        return (
                          <motion.div
                            key={trip.id}
                            className="relative group"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: index * 0.1 }}
                          >
                            {isFullyFunded && activeTripsTab === 'active' && (
                              <div className="absolute -top-2 -right-2 bg-orange-500 text-white text-xs px-2 py-1 rounded-full z-20 shadow-lg">
                                Action Needed
                              </div>
                            )}
                            
                            <TripCard
                              trip={trip}
                              onViewDetails={handleViewDetails}
                              onAddFunds={isFullyFunded ? () => handleCrossChecklist(trip) : () => handleAddFunds(trip)}
                              currency={currency}
                              isFullyFunded={isFullyFunded}
                              isCompleted={activeTripsTab === 'completed'}
                              duration={getDurationFromTrip(trip)}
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
                          </motion.div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        ) : (
          <ExplorePage currency={currency} />
        )}
      </main>


      {isSettingsOpen && (
        <SettingsPageFull
          onBack={() => navigate('/dashboard')}
          currency={currency}
          onCurrencyChange={setCurrency}
        />
      )}
    </div>
  )
}