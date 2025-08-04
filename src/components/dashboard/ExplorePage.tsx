import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Plus, Search, Filter, MapPin, Calendar, Users, Eye, Plane, ChevronDown, ChevronUp, ArrowLeft } from 'lucide-react'
import { Button } from '../ui/Button'
import { Card, CardContent, CardHeader } from '../ui/Card'
import { CreateTripModal } from '../trips/CreateTripModal'
import { useTrips } from '../../hooks/useTrips'
import { supabase, Database } from '../../lib/supabase'
import toast from 'react-hot-toast'

type PublicTrip = Database['public']['Tables']['goals']['Row'] & {
  profile?: {
    full_name: string
    avatar_url?: string
  }
  member_count?: number
}

interface ExplorePageProps {
  onBack?: () => void
  currency?: string
}

export const ExplorePage: React.FC<ExplorePageProps> = ({ onBack, currency = 'NGN' }) => {
  const [publicTrips, setPublicTrips] = useState<PublicTrip[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'group' | 'agency'>('all')
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)

  // Mock data for demonstration
  const mockTrips: PublicTrip[] = [
    {
      id: '1',
      user_id: 'user1',
      title: 'Tropical Paradise Adventure',
      description: 'Experience the beauty of Bali with pristine beaches, cultural temples, and amazing food',
      target_amount: 2500000,
      current_amount: 1875000,
      goal_type: 'group',
      category: 'Bali, Indonesia',
      target_date: '2024-12-15',
      status: 'active',
      auto_save_amount: null,
      auto_save_frequency: null,
      created_at: '2024-01-01',
      updated_at: '2024-01-01',
      member_count: 8,
      profile: { full_name: 'Sarah Johnson', avatar_url: null }
    },
    {
      id: '2',
      user_id: 'user2',
      title: 'Cherry Blossom Experience',
      description: 'Join us for the magical cherry blossom season in Japan with traditional experiences',
      target_amount: 3200000,
      current_amount: 1920000,
      goal_type: 'group',
      category: 'Tokyo, Japan',
      target_date: '2024-04-10',
      status: 'active',
      auto_save_amount: null,
      auto_save_frequency: null,
      created_at: '2024-01-01',
      updated_at: '2024-01-01',
      member_count: 12,
      profile: { full_name: 'Mike Chen', avatar_url: null }
    },
    {
      id: '3',
      user_id: 'user3',
      title: 'European Culture Tour',
      description: 'Explore the rich history and culture of Paris with guided museum tours and local experiences',
      target_amount: 2800000,
      current_amount: 2520000,
      goal_type: 'agency',
      category: 'Paris, France',
      target_date: '2024-06-20',
      status: 'active',
      auto_save_amount: null,
      auto_save_frequency: null,
      created_at: '2024-01-01',
      updated_at: '2024-01-01',
      member_count: 6,
      profile: { full_name: 'Travel Pro Agency', avatar_url: null }
    }
  ]

  useEffect(() => {
    fetchPublicTrips()
  }, [selectedFilter])

  const fetchPublicTrips = async () => {
    setLoading(true)
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    let filteredTrips = mockTrips
    if (selectedFilter !== 'all') {
      filteredTrips = mockTrips.filter(trip => trip.goal_type === selectedFilter)
    }
    
    setPublicTrips(filteredTrips)
    setLoading(false)
  }

  const handleJoinTrip = async (tripId: string) => {
    try {
      toast.success('Join request sent! The trip owner will review your request.')
    } catch (error) {
      toast.error('Failed to join trip')
    }
  }

  const filteredTrips = publicTrips.filter(trip =>
    trip.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    trip.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (trip.description && trip.description.toLowerCase().includes(searchQuery.toLowerCase()))
  )

  const filters = [
    { id: 'all', label: 'All Trips', count: publicTrips.length },
    { id: 'group', label: 'Group Trips', count: publicTrips.filter(t => t.goal_type === 'group').length },
    { id: 'agency', label: 'Guided Tours', count: publicTrips.filter(t => t.goal_type === 'agency').length }
  ]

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

  return (
    <div className="space-y-6">
      {/* Back to Overview Button */}
      {onBack && (
        <div className="flex items-center mb-4">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Overview
          </button>
        </div>
      )}

      {/* Search and Filter Section */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between mb-6">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Discover Group Adventures</h2>
          <Button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-2 bg-gradient-to-r from-purple-500 to-violet-600 hover:from-purple-600 hover:to-violet-700"
          >
            <Plus className="h-4 w-4" />
            Create New Goal
          </Button>
        </div>

        {/* Search Bar */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm sm:text-base"
            placeholder="Search destinations, activities, or trips..."
          />
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
            <Filter className="h-5 w-5 text-gray-400" />
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          {filters.map((filter) => (
            <button
              key={filter.id}
              onClick={() => setSelectedFilter(filter.id as any)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                selectedFilter === filter.id
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-purple-50 border border-gray-200'
              }`}
            >
              {filter.label} ({filter.count})
            </button>
          ))}
        </div>
      </div>

      {/* Trip Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="animate-pulse">
              <div className="bg-gray-200 rounded-xl h-80"></div>
            </div>
          ))}
        </div>
      ) : filteredTrips.length === 0 ? (
        <div className="text-center py-16">
          <Plane className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No trips found</h3>
          <p className="text-gray-600 mb-6">
            {searchQuery ? 'Try adjusting your search terms' : 'Be the first to create a public trip goal!'}
          </p>
          <Button onClick={() => setIsCreateModalOpen(true)}>
            Create First Trip Goal
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {filteredTrips.map((trip) => (
            <ExploreCard
              key={trip.id}
              trip={trip}
              currency={currency}
              onJoin={() => handleJoinTrip(trip.id)}
              onViewDetails={() => {
                // Handle view details - you can add modal or navigation here
                console.log('View details for trip:', trip.id)
              }}
              formatAmount={formatAmount}
            />
          ))}
        </div>
      )}

      <CreateTripModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        currency={currency}
      />
    </div>
  )
}

interface ExploreCardProps {
  trip: PublicTrip
  currency: string
  onJoin: () => void
  formatAmount: (amount: number) => string
  onViewDetails?: () => void
}

const ExploreCard: React.FC<ExploreCardProps> = ({ trip, currency, onJoin, formatAmount, onViewDetails }) => {
  const [isExpanded, setIsExpanded] = useState(false)
  
  const progress = (trip.current_amount / trip.target_amount) * 100
  const daysLeft = trip.target_date ? Math.max(0, Math.ceil((new Date(trip.target_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))) : null

  const getDestinationImage = (category: string) => {
    const images: { [key: string]: string } = {
      'Bali': 'https://images.pexels.com/photos/2166559/pexels-photo-2166559.jpeg?auto=compress&cs=tinysrgb&w=400',
      'Tokyo': 'https://images.pexels.com/photos/2506923/pexels-photo-2506923.jpeg?auto=compress&cs=tinysrgb&w=400',
      'Paris': 'https://images.pexels.com/photos/338515/pexels-photo-338515.jpeg?auto=compress&cs=tinysrgb&w=400',
      'default': 'https://images.pexels.com/photos/1008155/pexels-photo-1008155.jpeg?auto=compress&cs=tinysrgb&w=400'
    }
    
    const key = Object.keys(images).find(k => category.toLowerCase().includes(k.toLowerCase()))
    return images[key || 'default']
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      onClick={onViewDetails}
      className="cursor-pointer"
    >
      <Card className="overflow-hidden hover:shadow-xl transition-all duration-300">
        {/* Card Header with Image */}
        <div className="relative h-48">
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${getDestinationImage(trip.category)})` }}
          >
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
          </div>
          
          {/* Trip Type Badge */}
          <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm rounded-full px-3 py-1">
            <span className="text-xs font-medium text-purple-600 capitalize">{trip.goal_type}</span>
          </div>
          
          {/* Location */}
          <div className="absolute bottom-3 left-3 text-white">
            <h3 className="font-bold text-lg mb-1">{trip.category}</h3>
            <p className="text-sm opacity-90">{trip.title}</p>
          </div>
        </div>

        {/* Collapsed Content */}
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Users className="h-4 w-4" />
              <span>{trip.member_count} members</span>
            </div>
            {daysLeft !== null && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Calendar className="h-4 w-4" />
                <span>{daysLeft} days left</span>
              </div>
            )}
          </div>

          {/* Progress Bar */}
          <div className="mb-4">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-gray-600">Progress</span>
              <span className="font-semibold text-purple-600">{Math.round(progress)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-gradient-to-r from-purple-500 to-violet-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${Math.min(progress, 100)}%` }}
              />
            </div>
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>{formatAmount(trip.current_amount)}</span>
              <span>{formatAmount(trip.target_amount)}</span>
            </div>
          </div>

          {/* Expand/Collapse Button */}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="w-full flex items-center justify-center gap-2 py-2 text-sm text-purple-600 hover:text-purple-700 font-medium"
          >
            {isExpanded ? 'Show Less' : 'Show More'}
            {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          {/* Expanded Content */}
          <motion.div
            initial={false}
            animate={{ height: isExpanded ? 'auto' : 0, opacity: isExpanded ? 1 : 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden"
          >
            {isExpanded && (
              <div className="pt-4 border-t border-gray-100 space-y-4">
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">About this trip</h4>
                  <p className="text-sm text-gray-600">{trip.description}</p>
                </div>

                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Trip organizer</h4>
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-violet-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                      {trip.profile?.full_name?.charAt(0) || 'U'}
                    </div>
                    <span className="text-sm font-medium text-gray-900">
                      {trip.profile?.full_name || 'Anonymous'}
                    </span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation()
                      onViewDetails?.()
                    }}
                    className="flex-1 flex items-center justify-center gap-2 border-black text-black hover:bg-gray-50"
                  >
                    <Eye className="h-4 w-4" />
                    View Details
                  </Button>
                  <Button
                    onClick={(e) => {
                      e.stopPropagation()
                      onJoin()
                    }}
                    size="sm"
                    className="flex-1 flex items-center justify-center gap-2 bg-black hover:bg-gray-800 text-white"
                  >
                    <Plus className="h-4 w-4" />
                    Join Trip
                  </Button>
                </div>
              </div>
            )}
          </motion.div>
        </CardContent>
      </Card>
    </motion.div>
  )
}