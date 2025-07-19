import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Plus, Users, MapPin, Calendar, DollarSign, Target, TrendingUp, User, LogOut, Crown, Star, Eye, Settings, ChevronDown } from 'lucide-react'
import { Button } from '../ui/Button'
import { Card, CardContent, CardHeader } from '../ui/Card'
import { useAuth } from '../../hooks/useAuth'
import { SettingsPage } from '../settings/SettingsPage'
import toast from 'react-hot-toast'

export const AgencyDashboard: React.FC = () => {
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [currency, setCurrency] = useState('NGN')
  const [activeTab, setActiveTab] = useState<'tours' | 'bookings' | 'analytics'>('tours')
  const [isCreatingTour, setIsCreatingTour] = useState(false)
  const { user, signOut } = useAuth()

  // Mock data for agency dashboard
  const agencyStats = [
    {
      title: 'Active Tours',
      value: '12',
      icon: MapPin,
      gradient: 'from-blue-500 to-indigo-600',
      change: '+2 this month'
    },
    {
      title: 'Total Bookings',
      value: '156',
      icon: Users,
      gradient: 'from-green-500 to-emerald-600',
      change: '+23 this week'
    },
    {
      title: 'Revenue',
      value: '₦2.4M',
      icon: DollarSign,
      gradient: 'from-purple-500 to-violet-600',
      change: '+15% vs last month'
    },
    {
      title: 'Avg Rating',
      value: '4.8',
      icon: Star,
      gradient: 'from-orange-500 to-red-600',
      change: '98% satisfaction'
    }
  ]

  const mockTours = [
    {
      id: '1',
      title: 'Ultimate Safari Adventure',
      destination: 'Kenya',
      duration: '7 days',
      price: 2500000,
      bookings: 8,
      maxCapacity: 12,
      status: 'active',
      rating: 4.8,
      image: 'https://images.pexels.com/photos/631317/pexels-photo-631317.jpeg?auto=compress&cs=tinysrgb&w=400'
    },
    {
      id: '2',
      title: 'European Grand Tour',
      destination: 'Europe',
      duration: '14 days',
      price: 4500000,
      bookings: 6,
      maxCapacity: 8,
      status: 'active',
      rating: 4.9,
      image: 'https://images.pexels.com/photos/338515/pexels-photo-338515.jpeg?auto=compress&cs=tinysrgb&w=400'
    },
    {
      id: '3',
      title: 'Cultural Morocco Experience',
      destination: 'Morocco',
      duration: '10 days',
      price: 1800000,
      bookings: 10,
      maxCapacity: 10,
      status: 'full',
      rating: 4.6,
      image: 'https://images.pexels.com/photos/739407/pexels-photo-739407.jpeg?auto=compress&cs=tinysrgb&w=400'
    }
  ]

  const formatAmount = (amount: number) => {
    return `₦${amount.toLocaleString()}`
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

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16 lg:h-20">
            <div className="flex items-center gap-4 lg:gap-8">
              <h1 className="text-xl font-bold flex items-center gap-2">
                <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center">
                  <Crown className="h-4 w-4 text-white" />
                </div>
                <span className="text-black">Targett Agency</span>
              </h1>
              <div className="hidden lg:block">
                <p className="text-gray-600">Welcome back, {user?.user_metadata?.full_name || user?.user_metadata?.agency_name || 'Agency'}!</p>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-4">
              <Button
               onClick={() => setIsCreatingTour(true)}
                className="flex items-center gap-2 bg-black hover:bg-gray-800 text-white"
             >
               <Plus className="h-4 w-4" />
               Create New Tour
             </Button>
                <span className="hidden sm:inline">Create Tour</span>
                <span className="sm:hidden">Create</span>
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
              onClick={() => setActiveTab('tours')}
              variant={activeTab === 'tours' ? 'primary' : 'ghost'}
              size="sm"
              className={`text-xs sm:text-sm ${activeTab === 'tours' ? 'bg-black hover:bg-gray-800' : ''}`}
            >
              My Tours
            </Button>
            <Button
              onClick={() => setActiveTab('bookings')}
              variant={activeTab === 'bookings' ? 'primary' : 'ghost'}
              size="sm"
              className={`text-xs sm:text-sm ${activeTab === 'bookings' ? 'bg-black hover:bg-gray-800' : ''}`}
            >
              Bookings
            </Button>
            <Button
              onClick={() => setActiveTab('analytics')}
              variant={activeTab === 'analytics' ? 'primary' : 'ghost'}
              size="sm"
              className={`text-xs sm:text-sm ${activeTab === 'analytics' ? 'bg-black hover:bg-gray-800' : ''}`}
            >
              Analytics
            </Button>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
          {agencyStats.map((stat, index) => {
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

        {/* Tours Section */}
        {activeTab === 'tours' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Your Tour Packages</h2>
              <Button className="flex items-center gap-2 bg-black hover:bg-gray-800 text-white">
                onClick={() => setIsCreatingTour(true)}
                <Plus className="h-4 w-4" />
                Create New Tour
              </Button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {mockTours.map((tour, index) => (
                <motion.div
                  key={tour.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                >
                  <Card className="overflow-hidden hover:shadow-lg transition-shadow">
                    <div className="relative h-48">
                      <img
                        src={tour.image}
                        alt={tour.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm rounded-full px-3 py-1">
                        <span className={`text-xs font-medium ${
                          tour.status === 'full' ? 'text-red-600' : 'text-green-600'
                        }`}>
                          {tour.status === 'full' ? 'Fully Booked' : 'Available'}
                        </span>
                      </div>
                      <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm rounded-lg px-2 py-1">
                        <div className="flex items-center gap-1">
                          <Star className="h-3 w-3 text-yellow-500 fill-current" />
                          <span className="text-xs font-medium">{tour.rating}</span>
                        </div>
                      </div>
                    </div>
                    
                    <CardContent className="p-4">
                      <h3 className="font-semibold text-gray-900 mb-2">{tour.title}</h3>
                      
                      <div className="space-y-2 text-sm text-gray-600 mb-4">
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4" />
                          <span>{tour.destination}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4" />
                          <span>{tour.duration}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Users className="h-4 w-4" />
                          <span>{tour.bookings}/{tour.maxCapacity} booked</span>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div className="text-lg font-bold text-purple-600">
                          {formatAmount(tour.price)}
                        </div>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" className="flex items-center gap-1">
                            <Eye className="h-3 w-3" />
                            View
                          </Button>
                          <Button size="sm" className="bg-black hover:bg-gray-800">
                            Edit
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* Bookings Section */}
        {activeTab === 'bookings' && (
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-6">Recent Bookings</h2>
            <Card>
              <CardContent className="p-6">
                <div className="text-center py-8">
                  <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Booking Management</h3>
                  <p className="text-gray-600">
                    View and manage all tour bookings from your customers.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Analytics Section */}
        {activeTab === 'analytics' && (
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-6">Analytics & Reports</h2>
            <Card>
              <CardContent className="p-6">
                <div className="text-center py-8">
                  <TrendingUp className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Performance Analytics</h3>
                  <p className="text-gray-600">
                    Track your tour performance, revenue, and customer satisfaction.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </main>

      {/* Create Tour Modal */}
      {isCreatingTour && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-2xl bg-white rounded-xl shadow-xl"
          >
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900">Create New Tour Package</h2>
                <button
                  onClick={() => setIsCreatingTour(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tour Title
                  </label>
                  <input
                    type="text"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                    placeholder="e.g., Ultimate Safari Adventure"
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Destination
                    </label>
                    <input
                      type="text"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                      placeholder="e.g., Kenya"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Duration (days)
                    </label>
                    <input
                      type="number"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                      placeholder="7"
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Price per Person
                    </label>
                    <input
                      type="number"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                      placeholder="2500000"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Max Group Size
                    </label>
                    <input
                      type="number"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                      placeholder="12"
                    />
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                    rows={4}
                    placeholder="Describe your tour package..."
                  />
                </div>
                
                <div className="flex gap-3 pt-4">
                  <Button
                    variant="outline"
                    onClick={() => setIsCreatingTour(false)}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={() => {
                      toast.success('Tour package created successfully!')
                      setIsCreatingTour(false)
                    }}
                    className="flex-1 bg-black hover:bg-gray-800 text-white"
                  >
                    Create Tour
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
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