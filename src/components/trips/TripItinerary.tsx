import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { MapPin, Clock, DollarSign, Star, ExternalLink, Calendar, Camera, Utensils, Mountain, Building } from 'lucide-react'
import { Button } from '../ui/Button'
import { Card, CardContent, CardHeader } from '../ui/Card'
import { Database } from '../../lib/supabase'

type Trip = Database['public']['Tables']['goals']['Row']

interface TripItineraryProps {
  trip: Trip
  currency?: string
  onActivitySelect?: (activity: Activity, cost: number) => void
  showItineraryAndActivities?: boolean
  isPlanning?: boolean
  selectedActivities?: string[]
}

interface Activity {
  name: string
  description: string
  price: number
  bookingUrl: string
  image: string
  category?: string
  duration?: string
  rating?: number
}

export const TripItinerary: React.FC<TripItineraryProps> = ({ 
  trip, 
  currency = 'NGN', 
  onActivitySelect,
  showItineraryAndActivities = true,
  isPlanning = false,
  selectedActivities = []
}) => {
  const [activities, setActivities] = useState<Activity[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState<string>('all')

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

  useEffect(() => {
    const loadActivities = async () => {
      setLoading(true)
      try {
        const popularActivities = getPopularActivities(trip.category)
        setActivities(popularActivities)
      } catch (error) {
        console.error('Failed to load activities:', error)
      } finally {
        setLoading(false)
      }
    }

    loadActivities()
  }, [trip.category])

  const categories = [
    { id: 'all', label: 'All Activities', icon: Star },
    { id: 'sightseeing', label: 'Sightseeing', icon: Camera },
    { id: 'food', label: 'Food & Dining', icon: Utensils },
    { id: 'adventure', label: 'Adventure', icon: Mountain },
    { id: 'culture', label: 'Culture', icon: Building }
  ]

  const filteredActivities = selectedCategory === 'all' 
    ? activities 
    : activities.filter(activity => activity.category === selectedCategory)

  const handleActivitySelect = (activity: Activity) => {
    const isSelected = selectedActivities.some(name => name === activity.name)
    if (onActivitySelect) {
      onActivitySelect(activity, activity.price)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-48 bg-gray-200 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg sm:text-xl font-bold text-gray-900 mb-2 flex items-center gap-2">
          <Calendar className="h-5 w-5 text-purple-600" />
          {trip.category} Activities & Experiences
        </h3>
        <p className="text-sm sm:text-base text-gray-600">
          Discover amazing activities and experiences for your trip to {trip.category}
        </p>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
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

      {/* Activities Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredActivities.map((activity, index) => (
          <motion.div
            key={activity.name}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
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
                    <span className="text-xs font-medium">{activity.rating || 4.5}</span>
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

                {activity.duration && (
                  <div className="flex items-center gap-1 text-xs text-gray-500 mb-3">
                    <Clock className="h-3 w-3" />
                    {activity.duration}
                  </div>
                )}

                <div className="flex gap-2">
                  {isPlanning && (
                    <Button
                      onClick={() => handleActivitySelect(activity)}
                      className={`flex-1 text-sm ${
                        selectedActivities.some(name => name === activity.name)
                          ? 'bg-green-600 hover:bg-green-700'
                          : 'bg-purple-600 hover:bg-purple-700'
                      }`}
                      disabled={selectedActivities.some(name => name === activity.name)}
                    >
                      {selectedActivities.some(name => name === activity.name) ? 'Added' : 'Add to Trip'}
                    </Button>
                  )}
                  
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

      {filteredActivities.length === 0 && (
        <div className="text-center py-12">
          <Camera className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No activities found</h3>
          <p className="text-gray-600">
            Try selecting a different category or check back later for more activities.
          </p>
        </div>
      )}

      {/* Show Selected Activities from Trip Planning */}
      {trip.selected_activities && trip.selected_activities.length > 0 && (
        <div className="mt-8">
          <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Star className="h-5 w-5 text-purple-600" />
            Your Selected Activities
          </h3>
          <p className="text-gray-600 mb-6">
            Activities you selected during trip planning. Click to book directly.
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {trip.selected_activities.map((activity: any, index: number) => (
              <motion.div
                key={activity.id || index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
              >
                <Card className="overflow-hidden hover:shadow-lg transition-shadow">
                  <div className="relative h-48">
                    <img
                      src={activity.image || 'https://images.pexels.com/photos/1008155/pexels-photo-1008155.jpeg?auto=compress&cs=tinysrgb&w=400'}
                      alt={activity.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm rounded-lg px-2 py-1">
                      <div className="flex items-center gap-1">
                        <Star className="h-3 w-3 text-yellow-500 fill-current" />
                        <span className="text-xs font-medium">{activity.rating || 4.5}</span>
                      </div>
                    </div>
                    <div className="absolute top-3 left-3 bg-purple-600 text-white rounded-full px-2 py-1 text-xs font-medium">
                      Selected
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

                    {activity.duration && (
                      <div className="flex items-center gap-1 text-xs text-gray-500 mb-3">
                        <Clock className="h-3 w-3" />
                        {activity.duration}
                      </div>
                    )}

                    <a
                      href={activity.bookingUrl || 'https://www.viator.com/'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm font-medium"
                    >
                      Book Now
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Sample Itinerary */}
      {showItineraryAndActivities && (
        <div className="mt-8">
          <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <MapPin className="h-5 w-5 text-purple-600" />
            Suggested 3-Day Itinerary
          </h3>
          
          <div className="space-y-4">
            {[1, 2, 3].map((day) => (
              <Card key={day} className="p-4">
                <h4 className="font-semibold text-gray-900 mb-3">Day {day}</h4>
                <div className="space-y-2">
                  {activities.slice((day - 1) * 2, day * 2).map((activity, index) => (
                    <div key={index} className="flex items-center gap-3 text-sm">
                      <div className="w-2 h-2 bg-purple-600 rounded-full"></div>
                      <span className="text-gray-600">{9 + index * 3}:00 AM</span>
                      <span className="text-gray-900">{activity.name}</span>
                      <span className="text-purple-600 font-medium ml-auto">
                        {formatAmount(activity.price)}
                      </span>
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function getPopularActivities(destination: string): Activity[] {
  const activities: { [key: string]: Activity[] } = {
    'London': [
      { 
        name: 'London Eye', 
        description: 'Iconic observation wheel with stunning city views', 
        price: 35000, 
        bookingUrl: 'https://www.londoneye.com/', 
        image: 'https://images.pexels.com/photos/460672/pexels-photo-460672.jpeg?auto=compress&cs=tinysrgb&w=400',
        category: 'sightseeing',
        duration: '30 minutes',
        rating: 4.6
      },
      { 
        name: 'Tower of London', 
        description: 'Historic castle and Crown Jewels exhibition', 
        price: 40000, 
        bookingUrl: 'https://www.hrp.org.uk/tower-of-london/', 
        image: 'https://images.pexels.com/photos/726484/pexels-photo-726484.jpeg?auto=compress&cs=tinysrgb&w=400',
        category: 'culture',
        duration: '2-3 hours',
        rating: 4.7
      },
      { 
        name: 'West End Show', 
        description: 'World-class theater productions in London\'s theater district', 
        price: 60000, 
        bookingUrl: 'https://www.officiallondontheatre.com/', 
        image: 'https://images.pexels.com/photos/109669/pexels-photo-109669.jpeg?auto=compress&cs=tinysrgb&w=400',
        category: 'culture',
        duration: '2.5 hours',
        rating: 4.8
      },
      { 
        name: 'Thames River Cruise', 
        description: 'Scenic boat tour along the historic Thames River', 
        price: 25000, 
        bookingUrl: 'https://www.thamesclippers.com/', 
        image: 'https://images.pexels.com/photos/672532/pexels-photo-672532.jpeg?auto=compress&cs=tinysrgb&w=400',
        category: 'sightseeing',
        duration: '1 hour',
        rating: 4.4
      },
      { 
        name: 'Traditional Pub Tour', 
        description: 'Experience authentic British pub culture and cuisine', 
        price: 45000, 
        bookingUrl: 'https://www.viator.com/', 
        image: 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=400',
        category: 'food',
        duration: '3 hours',
        rating: 4.5
      },
      { 
        name: 'Hyde Park Walking Tour', 
        description: 'Explore London\'s most famous royal park', 
        price: 15000, 
        bookingUrl: 'https://www.viator.com/', 
        image: 'https://images.pexels.com/photos/1008155/pexels-photo-1008155.jpeg?auto=compress&cs=tinysrgb&w=400',
        category: 'adventure',
        duration: '2 hours',
        rating: 4.3
      }
    ],
    'Paris': [
      { 
        name: 'Eiffel Tower', 
        description: 'Iconic iron tower with panoramic views of Paris', 
        price: 30000, 
        bookingUrl: 'https://www.toureiffel.paris/', 
        image: 'https://images.pexels.com/photos/338515/pexels-photo-338515.jpeg?auto=compress&cs=tinysrgb&w=400',
        category: 'sightseeing',
        duration: '2 hours',
        rating: 4.7
      },
      { 
        name: 'Louvre Museum', 
        description: 'World\'s largest art museum with the Mona Lisa', 
        price: 20000, 
        bookingUrl: 'https://www.louvre.fr/', 
        image: 'https://images.pexels.com/photos/2675266/pexels-photo-2675266.jpeg?auto=compress&cs=tinysrgb&w=400',
        category: 'culture',
        duration: '3-4 hours',
        rating: 4.8
      },
      { 
        name: 'Seine River Cruise', 
        description: 'Romantic boat tour through the heart of Paris', 
        price: 18000, 
        bookingUrl: 'https://www.bateaux-parisiens.com/', 
        image: 'https://images.pexels.com/photos/1530259/pexels-photo-1530259.jpeg?auto=compress&cs=tinysrgb&w=400',
        category: 'sightseeing',
        duration: '1 hour',
        rating: 4.6
      },
      { 
        name: 'Versailles Palace', 
        description: 'Opulent royal palace and magnificent gardens', 
        price: 35000, 
        bookingUrl: 'https://www.chateauversailles.fr/', 
        image: 'https://images.pexels.com/photos/2363/france-landmark-lights-night.jpg?auto=compress&cs=tinysrgb&w=400',
        category: 'culture',
        duration: 'Full day',
        rating: 4.9
      },
      { 
        name: 'French Cooking Class', 
        description: 'Learn to cook authentic French cuisine', 
        price: 55000, 
        bookingUrl: 'https://www.viator.com/', 
        image: 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=400',
        category: 'food',
        duration: '3 hours',
        rating: 4.7
      },
      { 
        name: 'Montmartre Walking Tour', 
        description: 'Explore the artistic heart of Paris', 
        price: 25000, 
        bookingUrl: 'https://www.viator.com/', 
        image: 'https://images.pexels.com/photos/1008155/pexels-photo-1008155.jpeg?auto=compress&cs=tinysrgb&w=400',
        category: 'culture',
        duration: '2.5 hours',
        rating: 4.5
      }
    ],
    'Dubai': [
      { 
        name: 'Burj Khalifa', 
        description: 'World\'s tallest building observation deck experience', 
        price: 45000, 
        bookingUrl: 'https://www.burjkhalifa.ae/', 
        image: 'https://images.pexels.com/photos/1470502/pexels-photo-1470502.jpeg?auto=compress&cs=tinysrgb&w=400',
        category: 'sightseeing',
        duration: '1.5 hours',
        rating: 4.8
      },
      { 
        name: 'Desert Safari', 
        description: 'Thrilling dune bashing and camel rides in the desert', 
        price: 55000, 
        bookingUrl: 'https://www.viator.com/', 
        image: 'https://images.pexels.com/photos/3889855/pexels-photo-3889855.jpeg?auto=compress&cs=tinysrgb&w=400',
        category: 'adventure',
        duration: '6 hours',
        rating: 4.7
      },
      { 
        name: 'Dubai Mall Aquarium', 
        description: 'Massive underwater tunnel aquarium experience', 
        price: 25000, 
        bookingUrl: 'https://www.thedubaiaquarium.com/', 
        image: 'https://images.pexels.com/photos/3889742/pexels-photo-3889742.jpeg?auto=compress&cs=tinysrgb&w=400',
        category: 'sightseeing',
        duration: '2 hours',
        rating: 4.6
      },
      { 
        name: 'Dhow Cruise Dinner', 
        description: 'Traditional boat dinner cruise with entertainment', 
        price: 40000, 
        bookingUrl: 'https://www.viator.com/', 
        image: 'https://images.pexels.com/photos/3889855/pexels-photo-3889855.jpeg?auto=compress&cs=tinysrgb&w=400',
        category: 'food',
        duration: '3 hours',
        rating: 4.5
      },
      { 
        name: 'Gold Souk Shopping', 
        description: 'Explore the famous gold and spice markets', 
        price: 20000, 
        bookingUrl: 'https://www.viator.com/', 
        image: 'https://images.pexels.com/photos/1008155/pexels-photo-1008155.jpeg?auto=compress&cs=tinysrgb&w=400',
        category: 'culture',
        duration: '2 hours',
        rating: 4.4
      },
      { 
        name: 'Skydiving Experience', 
        description: 'Tandem skydive over Palm Jumeirah', 
        price: 120000, 
        bookingUrl: 'https://www.viator.com/', 
        image: 'https://images.pexels.com/photos/3889855/pexels-photo-3889855.jpeg?auto=compress&cs=tinysrgb&w=400',
        category: 'adventure',
        duration: '4 hours',
        rating: 4.9
      }
    ],
    'default': [
      { 
        name: 'City Walking Tour', 
        description: 'Guided exploration of local highlights and hidden gems', 
        price: 15000, 
        bookingUrl: 'https://www.viator.com/', 
        image: 'https://images.pexels.com/photos/1008155/pexels-photo-1008155.jpeg?auto=compress&cs=tinysrgb&w=400',
        category: 'sightseeing',
        duration: '2 hours',
        rating: 4.3
      },
      { 
        name: 'Local Food Tour', 
        description: 'Taste authentic regional cuisine and street food', 
        price: 25000, 
        bookingUrl: 'https://www.viator.com/', 
        image: 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=400',
        category: 'food',
        duration: '3 hours',
        rating: 4.5
      },
      { 
        name: 'Cultural Museum Visit', 
        description: 'Learn about local history and cultural heritage', 
        price: 12000, 
        bookingUrl: 'https://www.viator.com/', 
        image: 'https://images.pexels.com/photos/1004584/pexels-photo-1004584.jpeg?auto=compress&cs=tinysrgb&w=400',
        category: 'culture',
        duration: '2 hours',
        rating: 4.2
      },
      { 
        name: 'Scenic Viewpoint', 
        description: 'Best panoramic views of the city and surroundings', 
        price: 8000, 
        bookingUrl: 'https://www.viator.com/', 
        image: 'https://images.pexels.com/photos/1008155/pexels-photo-1008155.jpeg?auto=compress&cs=tinysrgb&w=400',
        category: 'sightseeing',
        duration: '1 hour',
        rating: 4.4
      },
      { 
        name: 'Adventure Activity', 
        description: 'Outdoor adventure suited to the local terrain', 
        price: 35000, 
        bookingUrl: 'https://www.viator.com/', 
        image: 'https://images.pexels.com/photos/3889855/pexels-photo-3889855.jpeg?auto=compress&cs=tinysrgb&w=400',
        category: 'adventure',
        duration: '4 hours',
        rating: 4.6
      },
      { 
        name: 'Local Market Experience', 
        description: 'Explore bustling local markets and crafts', 
        price: 18000, 
        bookingUrl: 'https://www.viator.com/', 
        image: 'https://images.pexels.com/photos/1008155/pexels-photo-1008155.jpeg?auto=compress&cs=tinysrgb&w=400',
        category: 'culture',
        duration: '2.5 hours',
        rating: 4.3
      }
    ]
  }

  const destKey = Object.keys(activities).find(key => 
    destination.toLowerCase().includes(key.toLowerCase())
  )
  
  return activities[destKey || 'default']
}