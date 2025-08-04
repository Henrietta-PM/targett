import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Plus, User, Settings, LogOut, Target, TrendingUp, MapPin, Calendar, Users, Crown, ChevronDown, Bell, HelpCircle, DollarSign, Plane, Star } from 'lucide-react'
import { Button } from '../ui/Button'
import { Card, CardContent, CardHeader } from '../ui/Card'
import { TripCard } from '../trips/TripCard'
import { CreateTripModal } from '../trips/CreateTripModal'
import { TripDetailPage } from '../trips/TripDetailPage'
import { SettingsPage } from '../settings/SettingsPage'
import { PricingPage } from '../pages/PricingPage'
import { HelpCenterPage } from '../pages/HelpCenterPage'
import { ExplorePage } from './ExplorePage'
import { AgencyDashboard } from './AgencyDashboard'
import { useAuth } from '../../hooks/useAuth'
import { useTrips } from '../../hooks/useTrips'
import { AnimatedCounter } from '../ui/AnimatedCounter'
import { Database } from '../../lib/supabase'
import toast from 'react-hot-toast'

type Trip = Database['public']['Tables']['goals']['Row']

export const Dashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'overview' | 'explore'>('overview')
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [selectedTripForPage, setSelectedTripForPage] = useState<Trip | null>(null)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [showPricing, setShowPricing] = useState(false)
  const [showHelp, setShowHelp] = useState(false)
  const [currency, setCurrency] = useState('NGN')
  const { user, signOut } = useAuth()
  const { trips, loading } = useTrips()

  // Check if user is an agency
  const isAgency = user?.user_metadata?.account_type === 'agency'

  // If agency, show agency dashboard
  if (isAgency) {
    return <AgencyDashboard />
  }

  // Show trip detail page
  if (selectedTripForPage) {
    return (
      <TripDetailPage
        trip={selectedTripForPage}
        onBack={() => setSelectedTripForPage(null)}
        currency={currency}
      />
    )
  }

  // Show pricing page
  if (showPricing) {
    return <PricingPage onBack={() => setShowPricing(false)} />
  }

  // Show help center
  if (showHelp) {
    return <HelpCenterPage onBack={() => setShowHelp(false)} />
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

  const handleSignOut = async () => {
    try {
      setShowProfileMenu(false)
      await signOut()
      toast.success('Signed out successfully')
    } catch (error) {
      console.error('Sign out error:', error)
      toast.error('Failed to sign out: ' + (error as any)?.message || 'Unknown error')
    }
  }

  const totalSaved = trips.reduce((sum, trip) => sum + trip.current_amount, 0)
  const totalTarget = trips.reduce((sum, trip) => sum + trip.target_amount, 0)
  const activeTrips = trips.filter(trip => trip.status === 'active').length
  const completedTrips = trips.filter(trip => trip.current_amount >= trip.target_amount).length

  const stats = [
    {
      title: 'Total Saved',
      value: totalSaved,
      icon: DollarSign,
      gradient: 'from-green-500 to-emerald-600',
      format: 'currency'
    },
    {
      title: 'Active Trips',
      value: activeTrips,
      icon: Plane,
      gradient: 'from-blue-500 to-indigo-600',
      format: 'number'
    },
    {
      title: 'Completed',
      value: completedTrips,
      icon: Target,
      gradient: 'from-purple-500 to-violet-600',
      format: 'number'
    },
    {
      title: 'Progress',
      value: totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0,
      icon: TrendingUp,
      gradient: 'from-orange-500 to-red-600',
      format: 'percentage'
    }
  ]

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16 lg:h-20">
            <div className="flex items-center gap-4 lg:gap-8">
              <h1 className="text-xl font-bold flex items-center gap-2">
                <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center">
                  <Star className="h-4 w-4 text-white" />
                </div>
                <span className="text-black">Targett</span>
              </h1>
              <div className="hidden lg:block">
                <p className="text-gray-600">Welcome back, {user?.user_metadata?.full_name || 'Traveler'}!</p>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-4">
              <Button
                onClick={() => setShowHelp(true)}
                variant="ghost"
                size="sm"
                className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
              >
                <HelpCircle className="h-4 w-4" />
                <span className="hidden sm:inline">Help</span>
              </Button>
              <Button
                onClick={() => setShowPricing(true)}
                variant="ghost"
                size="sm"
                className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
              >
                <Crown className="h-4 w-4" />
                <span className="hidden sm:inline">Upgrade</span>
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
                      <Settings className="h-4 w-4" />
                      Settings
                    </button>
                    <button
                      onClick={() => {
                        handleSignOut()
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
              onClick={() => setActiveTab('overview')}
              variant={activeTab === 'overview' ? 'primary' : 'ghost'}
              size="sm"
              className={`text-xs sm:text-sm ${activeTab === 'overview' ? 'bg-black hover:bg-gray-800' : ''}`}
            >
              My Trips
            </Button>
            <Button
              onClick={() => setActiveTab('explore')}
              variant={activeTab === 'explore' ? 'primary' : 'ghost'}
              size="sm"
              className={`text-xs sm:text-sm ${activeTab === 'explore' ? 'bg-black hover:bg-gray-800' : ''}`}
            >
              Explore
            </Button>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {activeTab === 'overview' ? (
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
                            {stat.format === 'currency' ? (
                              <AnimatedCounter
                                end={stat.value}
                                prefix={getCurrencySymbol(currency)}
                                className="text-2xl font-bold text-gray-900"
                              />
                            ) : stat.format === 'percentage' ? (
                              <AnimatedCounter
                                end={stat.value}
                                suffix="%"
                                className="text-2xl font-bold text-gray-900"
                              />
                            ) : (
                              <AnimatedCounter
                                end={stat.value}
                                className="text-2xl font-bold text-gray-900"
                              />
                            )}
                          </div>
                        </div>
                        <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                      </CardContent>
                    </Card>
                  </motion.div>
                )
              })}
            </div>

            {/* Trips Section */}
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Your Trips</h2>
              <Button
                onClick={() => setIsCreateModalOpen(true)}
                className="flex items-center gap-2 bg-black hover:bg-gray-800 text-white"
              >
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">+ New Trip</span>
                <span className="sm:hidden">+</span>
              </Button>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="animate-pulse">
                    <div className="bg-gray-200 rounded-xl h-80"></div>
                  </div>
                ))}
              </div>
            ) : trips.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center py-16"
              >
                <div className="w-24 h-24 bg-gradient-to-r from-purple-500 to-violet-600 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Plane className="h-12 w-12 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-4">Ready for Your First Adventure?</h3>
                <p className="text-gray-600 mb-8 max-w-md mx-auto">
                  Start planning your dream trip today. Set your destination, budget, and watch your savings grow!
                </p>
                <Button
                  onClick={() => setIsCreateModalOpen(true)}
                  className="bg-gradient-to-r from-purple-500 to-violet-600 hover:from-purple-600 hover:to-violet-700 text-lg px-8 py-3"
                >
                  Plan Your First Trip
                </Button>
              </motion.div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                {trips.map((trip, index) => (
                  <motion.div
                    key={trip.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: index * 0.1 }}
                  >
                    <TripCard
                      trip={trip}
                      currency={currency}
                      onClick={(trip) => setSelectedTripForPage(trip)}
                      isFullyFunded={trip.current_amount >= trip.target_amount}
                      isCompleted={trip.status === 'completed'}
                    />
                  </motion.div>
                ))}
              </div>
            )}
          </>
        ) : (
          <ExplorePage onBack={() => setActiveTab('overview')} currency={currency} />
        )}
      </main>

      {/* Modals */}
      <CreateTripModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={() => {
          setIsCreateModalOpen(false)
          toast.success('Trip created successfully! 🎉')
        }}
      />


      <SettingsPage
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        currency={currency}
        onCurrencyChange={setCurrency}
      />
    </div>
  )
}