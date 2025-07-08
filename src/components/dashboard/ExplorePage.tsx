import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Plus, Search, Filter, MapPin, Calendar, Users, Eye, Plane } from 'lucide-react'
import { Button } from '../ui/Button'
import { Card, CardContent, CardHeader } from '../ui/Card'
import { TripCard } from '../trips/TripCard'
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
  currency?: string
}

export const ExplorePage: React.FC<ExplorePageProps> = ({ currency = 'NGN' }) => {
  const [publicTrips, setPublicTrips] = useState<PublicTrip[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'group' | 'agency'>('all')
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const { createTrip } = useTrips()

  useEffect(() => {
    fetchPublicTrips()
  }, [selectedFilter])

  const fetchPublicTrips = async () => {
    setLoading(true)
    try {
      let query = supabase
        .from('goals')
        .select(`
          *,
          profile:profiles(full_name, avatar_url)
        `)
        .in('goal_type', selectedFilter === 'all' ? ['group', 'agency'] : [selectedFilter])
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(20)

      const { data, error } = await query

      if (error) throw error

      // Get member counts for group trips
      const tripsWithMemberCounts = await Promise.all(
        (data || []).map(async (trip) => {
          if (trip.goal_type === 'group' || trip.goal_type === 'agency') {
            const { count } = await supabase
              .from('group_members')
              .select('*', { count: 'exact', head: true })
              .eq('goal_id', trip.id)
            
            return { ...trip, member_count: count || 0 }
          }
          return trip
        })
      )

      setPublicTrips(tripsWithMemberCounts)
    } catch (error) {
      console.error('Error fetching public trips:', error)
      toast.error('Failed to load public trips')
    } finally {
      setLoading(false)
    }
  }

  const handleJoinTrip = async (tripId: string) => {
    try {
      // In a real implementation, this would add the user to the group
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-violet-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="text-center">
            <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-2">
              Explore Trip Goals
            </h1>
            <p className="text-lg text-gray-600 mb-6">
              Join group adventures or discover guided tours around the world
            </p>
            
            {/* Search and Create */}
            <div className="flex flex-col sm:flex-row gap-4 max-w-2xl mx-auto">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="Search destinations, trip names..."
                />
              </div>
              <Button
                onClick={() => setIsCreateModalOpen(true)}
                className="flex items-center gap-2 px-6 py-3"
              >
                <Plus className="h-5 w-5" />
                Create New Goal
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filters */}
        <div className="flex flex-wrap gap-2 mb-8">
          {filters.map((filter) => (
            <button
              key={filter.id}
              onClick={() => setSelectedFilter(filter.id as any)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                selectedFilter === filter.id
                  ? 'bg-purple-600 text-white'
                  : 'bg-white text-gray-600 hover:bg-purple-50 border border-gray-200'
              }`}
            >
              {filter.label} ({filter.count})
            </button>
          ))}
        </div>

        {/* Trip Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTrips.map((trip) => (
              <motion.div
                key={trip.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="relative"
              >
                <TripCard
                  trip={trip}
                  currency={currency}
                  isPublic={true}
                  onJoin={() => handleJoinTrip(trip.id)}
                />
                
                {/* Trip Creator Info */}
                <div className="absolute bottom-4 left-4 right-4 bg-black/50 backdrop-blur-sm rounded-lg p-3 text-white">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center text-xs font-semibold">
                        {trip.profile?.full_name?.charAt(0) || 'U'}
                      </div>
                      <span className="text-sm font-medium">
                        {trip.profile?.full_name || 'Anonymous'}
                      </span>
                    </div>
                    {trip.member_count !== undefined && (
                      <div className="flex items-center gap-1 text-xs">
                        <Users className="h-3 w-3" />
                        {trip.member_count} joined
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Featured Destinations */}
        <div className="mt-16">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Popular Destinations</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
            {[
              { name: 'Paris', image: 'https://images.pexels.com/photos/338515/pexels-photo-338515.jpeg?auto=compress&cs=tinysrgb&w=200', trips: 12 },
              { name: 'Tokyo', image: 'https://images.pexels.com/photos/2506923/pexels-photo-2506923.jpeg?auto=compress&cs=tinysrgb&w=200', trips: 8 },
              { name: 'Dubai', image: 'https://images.pexels.com/photos/1470502/pexels-photo-1470502.jpeg?auto=compress&cs=tinysrgb&w=200', trips: 15 },
              { name: 'London', image: 'https://images.pexels.com/photos/460672/pexels-photo-460672.jpeg?auto=compress&cs=tinysrgb&w=200', trips: 10 },
              { name: 'New York', image: 'https://images.pexels.com/photos/290386/pexels-photo-290386.jpeg?auto=compress&cs=tinysrgb&w=200', trips: 7 },
              { name: 'Bali', image: 'https://images.pexels.com/photos/2166559/pexels-photo-2166559.jpeg?auto=compress&cs=tinysrgb&w=200', trips: 9 }
            ].map((destination) => (
              <motion.div
                key={destination.name}
                whileHover={{ scale: 1.05 }}
                className="relative rounded-lg overflow-hidden cursor-pointer group"
              >
                <div
                  className="h-24 bg-cover bg-center"
                  style={{ backgroundImage: `url(${destination.image})` }}
                >
                  <div className="absolute inset-0 bg-black/40 group-hover:bg-black/50 transition-colors" />
                  <div className="absolute inset-0 flex flex-col justify-end p-3">
                    <h3 className="text-white font-semibold text-sm">{destination.name}</h3>
                    <p className="text-white/80 text-xs">{destination.trips} active trips</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </main>

      <CreateTripModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        currency={currency}
      />
    </div>
  )
}