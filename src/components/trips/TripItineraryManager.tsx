import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Calendar, Clock, Star, ExternalLink, GripVertical, Trash2, MapPin, Camera, Utensils, Mountain, Building, MoreHorizontal } from 'lucide-react'
import { Button } from '../ui/Button'
import { Card, CardContent, CardHeader } from '../ui/Card'
import { Database } from '../../lib/supabase'
import { useTrips } from '../../hooks/useTrips'
import toast from 'react-hot-toast'

type Trip = Database['public']['Tables']['goals']['Row']

interface Activity {
  id: string
  name: string
  description: string
  price: number
  duration: string
  category: string
  rating: number
  image: string
  bookingUrl: string
  day?: number
}

interface TripItineraryManagerProps {
  trip: Trip
  currency?: string
}

export const TripItineraryManager: React.FC<TripItineraryManagerProps> = ({ 
  trip, 
  currency = 'NGN'
}) => {
  const [selectedActivities, setSelectedActivities] = useState<Activity[]>([])
  const [availableActivities, setAvailableActivities] = useState<Activity[]>([])
  const [showActivitySelector, setShowActivitySelector] = useState(false)
  const [loading, setLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [draggedItem, setDraggedItem] = useState<Activity | null>(null)
  const [dragOverDay, setDragOverDay] = useState<number | null>(null)
  const [isMobile, setIsMobile] = useState(false)
  const { updateTrip } = useTrips()

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
    }
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])
  const getCurrencySymbol = (curr: string) => {
    const symbols: { [key: string]: string } = {
      'NGN': '₦', 'USD': '$', 'EUR': '€', 'GBP': '£', 'CAD': 'C$', 'AUD': 'A$', 'JPY': '¥', 'CNY': '¥'
    }
    return symbols[curr] || '₦'
  }

  const formatAmount = (amount: number) => {
    const symbol = getCurrencySymbol(currency)
    return `${symbol}${amount.toLocaleString()}`
  }

  useEffect(() => {
    // Load selected activities from trip data
    if (trip.selected_activities && trip.selected_activities.length > 0) {
      setSelectedActivities(trip.selected_activities)
    }
    
    // Load available activities for the destination
    loadAvailableActivities()
  }, [trip])

  const loadAvailableActivities = async () => {
    setLoading(true)
    try {
      const activities = getActivitiesForDestination(trip.category)
      setAvailableActivities(activities)
    } catch (error) {
      console.error('Failed to load activities:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadMoreActivities = async () => {
    setLoadingMore(true)
    try {
      // Simulate loading more activities
      await new Promise(resolve => setTimeout(resolve, 1000))
      const moreActivities = getMoreActivitiesForDestination(trip.category, availableActivities.length)
      setAvailableActivities(prev => [...prev, ...moreActivities])
      toast.success('More activities loaded!')
    } catch (error) {
      toast.error('Failed to load more activities')
    } finally {
      setLoadingMore(false)
    }
  }

  const handleActivitySelect = async (activity: Activity) => {
    const newActivity = { ...activity, day: 1 } // Default to day 1
    const updatedActivities = [...selectedActivities, newActivity]
    setSelectedActivities(updatedActivities)
    
    // Update trip in database
    try {
      await updateTrip(trip.id, { selected_activities: updatedActivities })
      toast.success(`Added ${activity.name} to your itinerary!`)
    } catch (error) {
      toast.error('Failed to add activity to itinerary')
    }
  }

  const handleActivityRemove = async (activityId: string) => {
    const updatedActivities = selectedActivities.filter(a => a.id !== activityId)
    setSelectedActivities(updatedActivities)
    
    try {
      await updateTrip(trip.id, { selected_activities: updatedActivities })
      toast.success('Activity removed from itinerary')
    } catch (error) {
      toast.error('Failed to remove activity')
    }
  }

  const handleDayChange = async (activityId: string, newDay: number) => {
    const updatedActivities = selectedActivities.map(a => 
      a.id === activityId ? { ...a, day: newDay } : a
    )
    setSelectedActivities(updatedActivities)
    
    try {
      await updateTrip(trip.id, { selected_activities: updatedActivities })
    } catch (error) {
      toast.error('Failed to update activity day')
    }
  }

  const handleDragStart = (activity: Activity) => {
    setDraggedItem(activity)
  }

  const handleTouchStart = (activity: Activity) => {
    if (isMobile) {
      setDraggedItem(activity)
    }
  }
  const handleDragOver = (e: React.DragEvent, day: number) => {
    e.preventDefault()
    setDragOverDay(day)
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    e.preventDefault()
  }
  const handleDrop = (e: React.DragEvent, day: number) => {
    e.preventDefault()
    if (draggedItem) {
      handleDayChange(draggedItem.id, day)
      setDraggedItem(null)
      setDragOverDay(null)
    }
  }

  const handleTouchEnd = (day: number) => {
    if (draggedItem && isMobile) {
      handleDayChange(draggedItem.id, day)
      setDraggedItem(null)
      setDragOverDay(null)
    }
  }
  const getDaysArray = () => {
    // Get trip duration from description or default to 7 days
    const durationMatch = trip.description?.match(/(\d+)\s*days?/i)
    const duration = durationMatch ? parseInt(durationMatch[1]) : 7
    return Array.from({ length: duration }, (_, i) => i + 1)
  }

  const getActivitiesForDay = (day: number) => {
    return selectedActivities.filter(activity => activity.day === day)
  }

  const categories = [
    { id: 'all', label: 'All', icon: Star },
    { id: 'sightseeing', label: 'Sightseeing', icon: Camera },
    { id: 'food', label: 'Food', icon: Utensils },
    { id: 'adventure', label: 'Adventure', icon: Mountain },
    { id: 'culture', label: 'Culture', icon: Building }
  ]

  const [selectedCategory, setSelectedCategory] = useState('all')
  const filteredActivities = selectedCategory === 'all' 
    ? availableActivities 
    : availableActivities.filter(a => a.category === selectedCategory)

  const days = getDaysArray()

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Calendar className="h-5 w-5 text-purple-600" />
            Trip Itinerary
          </h3>
          <p className="text-gray-600 text-sm">
            Plan your daily activities for {trip.category}
          </p>
        </div>
        
        {selectedActivities.length === 0 && (
          <Button
            onClick={() => setShowActivitySelector(true)}
            className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700"
          >
            <Plus className="h-4 w-4" />
            Add Activities
          </Button>
        )}
      </div>

      {/* Itinerary Table */}
      {selectedActivities.length > 0 ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-lg font-semibold text-gray-900">Your Itinerary</h4>
            <Button
              onClick={() => setShowActivitySelector(true)}
              variant="outline"
              size="sm"
              className="flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Add More
            </Button>
          </div>
          
          {isMobile && (
            <div className="bg-blue-50 p-3 rounded-lg border border-blue-200 mb-4">
              <p className="text-blue-800 text-sm">
                📱 <strong>Mobile Tip:</strong> Tap an activity to select it, then tap a day card to move it there. 
                Or use the dropdown menu next to each activity to change its day.
              </p>
            </div>
          )}
          
          <div className="grid gap-4">
            {days.map(day => {
              const dayActivities = getActivitiesForDay(day)
              return (
                <Card key={day} className="overflow-hidden">
                  <CardHeader className="bg-gray-50 py-3">
                    <h5 className="font-semibold text-gray-900">Day {day}</h5>
                  </CardHeader>
                  <CardContent 
                    className={`min-h-[100px] p-4 ${dragOverDay === day ? 'bg-purple-50 border-purple-300' : ''}`}
                    onDragOver={(e) => handleDragOver(e, day)}
                    onDrop={(e) => handleDrop(e, day)}
                    onTouchEnd={() => handleTouchEnd(day)}
                  >
                    {dayActivities.length === 0 ? (
                      <div className="flex items-center justify-center h-16 text-gray-500 text-sm border-2 border-dashed border-gray-300 rounded-lg">
                        {isMobile ? 'Tap an activity below, then tap here to add it to this day' : 'Drop activities here or click "Add More" to plan this day'}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {dayActivities.map((activity, index) => (
                          <motion.div
                            key={activity.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={`bg-white border border-gray-200 rounded-lg p-3 hover:shadow-md transition-shadow ${
                              isMobile ? 'cursor-pointer' : 'cursor-move'
                            } ${draggedItem?.id === activity.id ? 'ring-2 ring-purple-500 bg-purple-50' : ''}`}
                            draggable
                            onDragStart={() => handleDragStart(activity)}
                            onTouchStart={() => handleTouchStart(activity)}
                            onTouchMove={handleTouchMove}
                          >
                            <div className="flex items-start gap-3">
                              <GripVertical className={`h-4 w-4 ${draggedItem?.id === activity.id ? 'text-purple-600' : 'text-gray-400'}`} />
                              <div className="flex-1">
                                <div className="flex items-start justify-between mb-2">
                                  <h6 className="font-medium text-gray-900">{activity.name}</h6>
                                  <div className="flex items-center gap-1 flex-shrink-0 ml-2">
                                    <span className="text-purple-600 font-semibold text-sm">
                                      {formatAmount(activity.price)}
                                    </span>
                                    {isMobile && (
                                      <select
                                        value={activity.day || 1}
                                        onChange={(e) => handleDayChange(activity.id, parseInt(e.target.value))}
                                        className="text-xs border border-gray-300 rounded px-1 py-1 ml-1"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        {days.map(day => (
                                          <option key={day} value={day}>Day {day}</option>
                                        ))}
                                      </select>
                                    )}
                                    <button
                                      onClick={() => handleActivityRemove(activity.id)}
                                      className="text-red-500 hover:text-red-700 p-1 ml-1"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </button>
                                  </div>
                                </div>
                                <p className="text-gray-600 text-xs mb-2">{activity.description}</p>
                                <div className="flex items-center justify-between flex-wrap gap-2">
                                  <div className="flex items-center gap-4 text-xs text-gray-500">
                                    <span className="flex items-center gap-1">
                                      <Clock className="h-3 w-3" />
                                      {activity.duration}
                                    </span>
                                    <span className="flex items-center gap-1">
                                      <Star className="h-3 w-3 text-yellow-500" />
                                      {activity.rating}
                                    </span>
                                  </div>
                                  <a
                                    href={activity.bookingUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium"
                                  >
                                    Book Now
                                    <ExternalLink className="h-3 w-3" />
                                  </a>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      ) : (
        <Card>
          <CardContent className="text-center py-12">
            <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Activities Planned Yet</h3>
            <p className="text-gray-600 mb-6">
              Start building your itinerary by adding activities for your trip to {trip.category}
            </p>
            <Button
              onClick={() => setShowActivitySelector(true)}
              className="bg-purple-600 hover:bg-purple-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Activities to Itinerary
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Activity Selector Modal */}
      <AnimatePresence>
        {showActivitySelector && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-4xl max-h-[80vh] bg-white rounded-xl shadow-xl overflow-hidden"
            >
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold text-gray-900">Add Activities to Itinerary</h3>
                  <button
                    onClick={() => setShowActivitySelector(false)}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    ✕
                  </button>
                </div>
                
                {/* Category Filter */}
                <div className="flex flex-wrap gap-2 mt-4">
                  {categories.map((category) => {
                    const Icon = category.icon
                    return (
                      <button
                        key={category.id}
                        onClick={() => setSelectedCategory(category.id)}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                          selectedCategory === category.id
                            ? 'bg-purple-100 text-purple-700 border border-purple-200'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        {category.label}
                      </button>
                    )
                  })}
                </div>
              </div>
              
              <div className="p-6 overflow-y-auto max-h-[60vh]">
                {loading ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div key={i} className="animate-pulse bg-gray-200 rounded-lg h-48"></div>
                    ))}
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {filteredActivities.map((activity) => {
                        const isSelected = selectedActivities.some(a => a.id === activity.id)
                        
                        return (
                          <motion.div
                            key={activity.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={`border-2 rounded-lg overflow-hidden transition-all cursor-pointer ${
                              isSelected 
                                ? 'border-green-500 bg-green-50' 
                                : 'border-gray-200 hover:border-gray-300'
                            }`}
                          >
                            <div className="relative h-32">
                              <img
                                src={activity.image}
                                alt={activity.name}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm rounded-lg px-2 py-1">
                                <div className="flex items-center gap-1">
                                  <Star className="h-3 w-3 text-yellow-500 fill-current" />
                                  <span className="text-xs font-medium">{activity.rating}</span>
                                </div>
                              </div>
                              {isSelected && (
                                <div className="absolute inset-0 bg-green-500/20 flex items-center justify-center">
                                  <div className="bg-green-500 text-white rounded-full p-2">
                                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                    </svg>
                                  </div>
                                </div>
                              )}
                            </div>
                            
                            <div className="p-3">
                              <div className="flex justify-between items-start mb-2">
                                <h4 className="font-semibold text-sm">{activity.name}</h4>
                                <span className="text-purple-600 font-bold text-sm">
                                  {formatAmount(activity.price)}
                                </span>
                              </div>
                              <p className="text-gray-600 text-xs mb-2 line-clamp-2">
                                {activity.description}
                              </p>
                              <div className="flex items-center justify-between text-xs text-gray-500 mb-3">
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {activity.duration}
                                </span>
                                <span className="capitalize">{activity.category}</span>
                              </div>
                              
                              <Button
                                onClick={() => handleActivitySelect(activity)}
                                className={`w-full text-xs ${
                                  isSelected
                                    ? 'bg-green-600 hover:bg-green-700'
                                    : 'bg-purple-600 hover:bg-purple-700'
                                }`}
                                disabled={isSelected}
                              >
                                {isSelected ? 'Added to Itinerary' : 'Add to Itinerary'}
                              </Button>
                            </div>
                          </motion.div>
                        )
                      })}
                    </div>
                    
                    {/* Load More Button */}
                    <div className="text-center mt-6">
                      <Button
                        onClick={loadMoreActivities}
                        isLoading={loadingMore}
                        variant="outline"
                        className="flex items-center gap-2"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                        {loadingMore ? 'Loading More...' : 'Load More Activities'}
                      </Button>
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* More Activities Section */}
      {selectedActivities.length > 0 && (
        <div className="mt-8">
          <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <MapPin className="h-5 w-5 text-purple-600" />
            More Activities & Experiences in {trip.category}
          </h3>
          <p className="text-gray-600 mb-6">
            Discover additional activities and experiences you can add to your trip
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {availableActivities.slice(0, 6).map((activity, index) => (
              <motion.div
                key={activity.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
              >
                <Card className="overflow-hidden hover:shadow-lg transition-shadow">
                  <div className="relative h-48">
                    <img
                      src={activity.image}
                      alt={activity.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm rounded-lg px-2 py-1">
                      <div className="flex items-center gap-1">
                        <Star className="h-3 w-3 text-yellow-500 fill-current" />
                        <span className="text-xs font-medium">{activity.rating}</span>
                      </div>
                    </div>
                  </div>
                  
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-semibold text-gray-900">{activity.name}</h4>
                      <div className="text-lg font-bold text-purple-600">
                        {formatAmount(activity.price)}
                      </div>
                    </div>
                    
                    <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                      {activity.description}
                    </p>

                    <div className="flex items-center gap-1 text-xs text-gray-500 mb-3">
                      <Clock className="h-3 w-3" />
                      {activity.duration}
                    </div>

                    <div className="flex gap-2">
                      <Button
                        onClick={() => handleActivitySelect(activity)}
                        className="flex-1 text-sm bg-purple-600 hover:bg-purple-700"
                        disabled={selectedActivities.some(a => a.id === activity.id)}
                      >
                        {selectedActivities.some(a => a.id === activity.id) ? 'Added' : 'Add to Itinerary'}
                      </Button>
                      
                      <a
                        href={activity.bookingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 px-3 py-2 text-sm text-gray-600 hover:text-gray-800 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Book
                      </a>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function getActivitiesForDestination(destination: string): Activity[] {
  const activities: { [key: string]: Activity[] } = {
    'London': [
      { 
        id: 'london-1',
        name: 'London Eye', 
        description: 'Iconic observation wheel with stunning city views', 
        price: 35000, 
        duration: '30 minutes',
        category: 'sightseeing',
        rating: 4.6,
        image: 'https://images.pexels.com/photos/460672/pexels-photo-460672.jpeg?auto=compress&cs=tinysrgb&w=400',
        bookingUrl: 'https://www.londoneye.com/'
      },
      { 
        id: 'london-2',
        name: 'Tower of London', 
        description: 'Historic castle and Crown Jewels exhibition', 
        price: 40000, 
        duration: '2-3 hours',
        category: 'culture',
        rating: 4.7,
        image: 'https://images.pexels.com/photos/726484/pexels-photo-726484.jpeg?auto=compress&cs=tinysrgb&w=400',
        bookingUrl: 'https://www.hrp.org.uk/tower-of-london/'
      },
      { 
        id: 'london-3',
        name: 'West End Show', 
        description: 'World-class theater productions', 
        price: 60000, 
        duration: '2.5 hours',
        category: 'culture',
        rating: 4.8,
        image: 'https://images.pexels.com/photos/109669/pexels-photo-109669.jpeg?auto=compress&cs=tinysrgb&w=400',
        bookingUrl: 'https://www.officiallondontheatre.com/'
      },
      { 
        id: 'london-4',
        name: 'Thames River Cruise', 
        description: 'Scenic boat tour along the Thames', 
        price: 25000, 
        duration: '1 hour',
        category: 'sightseeing',
        rating: 4.4,
        image: 'https://images.pexels.com/photos/672532/pexels-photo-672532.jpeg?auto=compress&cs=tinysrgb&w=400',
        bookingUrl: 'https://www.thamesclippers.com/'
      },
      { 
        id: 'london-5',
        name: 'Traditional Pub Tour', 
        description: 'Experience authentic British pub culture', 
        price: 45000, 
        duration: '3 hours',
        category: 'food',
        rating: 4.5,
        image: 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=400',
        bookingUrl: 'https://www.viator.com/'
      },
      { 
        id: 'london-6',
        name: 'Hyde Park Walking', 
        description: 'Explore London\'s famous royal park', 
        price: 15000, 
        duration: '2 hours',
        category: 'adventure',
        rating: 4.3,
        image: 'https://images.pexels.com/photos/1008155/pexels-photo-1008155.jpeg?auto=compress&cs=tinysrgb&w=400',
        bookingUrl: 'https://www.viator.com/'
      }
    ],
    'default': [
      { 
        id: 'default-1',
        name: 'City Walking Tour', 
        description: 'Guided exploration of local highlights', 
        price: 15000, 
        duration: '2 hours',
        category: 'sightseeing',
        rating: 4.3,
        image: 'https://images.pexels.com/photos/1008155/pexels-photo-1008155.jpeg?auto=compress&cs=tinysrgb&w=400',
        bookingUrl: 'https://www.viator.com/'
      },
      { 
        id: 'default-2',
        name: 'Local Food Tour', 
        description: 'Taste authentic regional cuisine', 
        price: 25000, 
        duration: '3 hours',
        category: 'food',
        rating: 4.5,
        image: 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=400',
        bookingUrl: 'https://www.viator.com/'
      },
      { 
        id: 'default-3',
        name: 'Cultural Museum Visit', 
        description: 'Learn about local history and culture', 
        price: 12000, 
        duration: '2 hours',
        category: 'culture',
        rating: 4.2,
        image: 'https://images.pexels.com/photos/1004584/pexels-photo-1004584.jpeg?auto=compress&cs=tinysrgb&w=400',
        bookingUrl: 'https://www.viator.com/'
      },
      { 
        id: 'default-4',
        name: 'Scenic Viewpoint', 
        description: 'Best panoramic views of the area', 
        price: 8000, 
        duration: '1 hour',
        category: 'sightseeing',
        rating: 4.4,
        image: 'https://images.pexels.com/photos/1008155/pexels-photo-1008155.jpeg?auto=compress&cs=tinysrgb&w=400',
        bookingUrl: 'https://www.viator.com/'
      }
    ]
  }

  const destKey = Object.keys(activities).find(key => 
    destination.toLowerCase().includes(key.toLowerCase())
  )
  
  return activities[destKey || 'default']
}

function getMoreActivitiesForDestination(destination: string, currentCount: number): Activity[] {
  // Generate additional activities
  const moreActivities = [
    { 
      id: `more-${currentCount + 1}`,
      name: 'Adventure Experience', 
      description: 'Exciting outdoor adventure activity', 
      price: 35000, 
      duration: '4 hours',
      category: 'adventure',
      rating: 4.6,
      image: 'https://images.pexels.com/photos/3889855/pexels-photo-3889855.jpeg?auto=compress&cs=tinysrgb&w=400',
      bookingUrl: 'https://www.viator.com/'
    },
    { 
      id: `more-${currentCount + 2}`,
      name: 'Local Market Tour', 
      description: 'Explore bustling local markets', 
      price: 18000, 
      duration: '2.5 hours',
      category: 'culture',
      rating: 4.3,
      image: 'https://images.pexels.com/photos/1008155/pexels-photo-1008155.jpeg?auto=compress&cs=tinysrgb&w=400',
      bookingUrl: 'https://www.viator.com/'
    },
    { 
      id: `more-${currentCount + 3}`,
      name: 'Photography Workshop', 
      description: 'Learn photography with local experts', 
      price: 42000, 
      duration: '3 hours',
      category: 'culture',
      rating: 4.7,
      image: 'https://images.pexels.com/photos/1008155/pexels-photo-1008155.jpeg?auto=compress&cs=tinysrgb&w=400',
      bookingUrl: 'https://www.viator.com/'
    }
  ]
  
  return moreActivities
}