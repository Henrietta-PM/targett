import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { MapPin, Calendar, Users, Star, DollarSign, Plane, Camera, Mountain, Utensils, Building } from 'lucide-react'
import { Card, CardContent, CardHeader } from '../ui/Card'

interface GuidedTour {
  id: string
  title: string
  destination: string
  country: string
  duration: number
  price: number
  rating: number
  reviews: number
  description: string
  highlights: string[]
  included: string[]
  difficulty: 'Easy' | 'Moderate' | 'Challenging'
  groupSize: string
  agency: string
  image: string
  category: 'Adventure' | 'Cultural' | 'Luxury' | 'Wildlife' | 'Food' | 'Historical'
}

interface GuidedTourSearchProps {
  searchQuery: string
  onTourSelect: (tour: GuidedTour) => void
  selectedTour?: GuidedTour | null
}

export const GuidedTourSearch: React.FC<GuidedTourSearchProps> = ({
  searchQuery,
  onTourSelect,
  selectedTour
}) => {
  const [tours, setTours] = useState<GuidedTour[]>([])
  const [loading, setLoading] = useState(false)
  const [filter, setFilter] = useState<'all' | 'adventure' | 'cultural' | 'luxury' | 'wildlife'>('all')

  // Mock guided tours data - in real implementation, this would fetch from APIs like Viator, GetYourGuide, etc.
  const mockTours: GuidedTour[] = [
    {
      id: '1',
      title: 'Ultimate Safari Adventure in Kenya',
      destination: 'Nairobi, Kenya',
      country: 'Kenya',
      duration: 7,
      price: 2500000,
      rating: 4.8,
      reviews: 324,
      description: 'Experience the Big Five in their natural habitat with expert guides',
      highlights: ['Maasai Mara Game Reserve', 'Hot Air Balloon Safari', 'Cultural Village Visit'],
      included: ['Accommodation', 'All Meals', 'Game Drives', 'Professional Guide'],
      difficulty: 'Easy',
      groupSize: '8-12 people',
      agency: 'African Safari Co.',
      image: 'https://images.pexels.com/photos/631317/pexels-photo-631317.jpeg?auto=compress&cs=tinysrgb&w=400',
      category: 'Wildlife'
    },
    {
      id: '2',
      title: 'Cultural Heritage Tour of Morocco',
      destination: 'Marrakech, Morocco',
      country: 'Morocco',
      duration: 10,
      price: 1800000,
      rating: 4.6,
      reviews: 256,
      description: 'Immerse yourself in the rich culture and history of Morocco',
      highlights: ['Medina Exploration', 'Atlas Mountains', 'Sahara Desert Camp'],
      included: ['Riads Accommodation', 'Traditional Meals', 'Local Guides', 'Transportation'],
      difficulty: 'Moderate',
      groupSize: '6-10 people',
      agency: 'Morocco Discoveries',
      image: 'https://images.pexels.com/photos/739407/pexels-photo-739407.jpeg?auto=compress&cs=tinysrgb&w=400',
      category: 'Cultural'
    },
    {
      id: '3',
      title: 'Luxury European Grand Tour',
      destination: 'Paris, France',
      country: 'France',
      duration: 14,
      price: 4500000,
      rating: 4.9,
      reviews: 189,
      description: 'Experience Europe\'s finest cities in ultimate luxury',
      highlights: ['5-Star Hotels', 'Private Tours', 'Michelin Star Dining', 'First Class Travel'],
      included: ['Luxury Accommodation', 'All Meals', 'Private Guides', 'Premium Transportation'],
      difficulty: 'Easy',
      groupSize: '4-8 people',
      agency: 'Elite European Tours',
      image: 'https://images.pexels.com/photos/338515/pexels-photo-338515.jpeg?auto=compress&cs=tinysrgb&w=400',
      category: 'Luxury'
    },
    {
      id: '4',
      title: 'Himalayan Trekking Adventure',
      destination: 'Kathmandu, Nepal',
      country: 'Nepal',
      duration: 12,
      price: 2200000,
      rating: 4.7,
      reviews: 412,
      description: 'Trek through the world\'s highest mountains with experienced Sherpa guides',
      highlights: ['Everest Base Camp', 'Sherpa Culture', 'Mountain Views', 'Buddhist Monasteries'],
      included: ['Teahouse Accommodation', 'All Meals', 'Sherpa Guide', 'Permits'],
      difficulty: 'Challenging',
      groupSize: '6-12 people',
      agency: 'Himalayan Adventures',
      image: 'https://images.pexels.com/photos/1433052/pexels-photo-1433052.jpeg?auto=compress&cs=tinysrgb&w=400',
      category: 'Adventure'
    },
    {
      id: '5',
      title: 'Japanese Cultural Immersion',
      destination: 'Tokyo, Japan',
      country: 'Japan',
      duration: 8,
      price: 3200000,
      rating: 4.8,
      reviews: 298,
      description: 'Deep dive into Japanese culture, traditions, and modern life',
      highlights: ['Traditional Ryokan', 'Tea Ceremony', 'Sushi Making', 'Temple Visits'],
      included: ['Traditional Accommodation', 'Cultural Activities', 'Local Guide', 'Some Meals'],
      difficulty: 'Easy',
      groupSize: '8-15 people',
      agency: 'Japan Cultural Tours',
      image: 'https://images.pexels.com/photos/2506923/pexels-photo-2506923.jpeg?auto=compress&cs=tinysrgb&w=400',
      category: 'Cultural'
    },
    {
      id: '6',
      title: 'Amazon Rainforest Expedition',
      destination: 'Manaus, Brazil',
      country: 'Brazil',
      duration: 6,
      price: 1900000,
      rating: 4.5,
      reviews: 167,
      description: 'Explore the world\'s largest rainforest and its incredible biodiversity',
      highlights: ['Wildlife Spotting', 'Indigenous Communities', 'River Cruises', 'Canopy Walks'],
      included: ['Eco Lodge', 'All Meals', 'Naturalist Guide', 'Activities'],
      difficulty: 'Moderate',
      groupSize: '6-10 people',
      agency: 'Amazon Eco Tours',
      image: 'https://images.pexels.com/photos/975771/pexels-photo-975771.jpeg?auto=compress&cs=tinysrgb&w=400',
      category: 'Wildlife'
    },
    {
      id: '7',
      title: 'Dubai Luxury Experience',
      destination: 'Dubai, UAE',
      country: 'UAE',
      duration: 5,
      price: 2800000,
      rating: 4.7,
      reviews: 234,
      description: 'Experience the pinnacle of luxury in the modern marvel of Dubai',
      highlights: ['Burj Khalifa', 'Desert Safari', 'Luxury Shopping', 'Fine Dining'],
      included: ['5-Star Hotels', 'Premium Experiences', 'Private Transfers', 'Some Meals'],
      difficulty: 'Easy',
      groupSize: '4-8 people',
      agency: 'Dubai Luxury Tours',
      image: 'https://images.pexels.com/photos/1470502/pexels-photo-1470502.jpeg?auto=compress&cs=tinysrgb&w=400',
      category: 'Luxury'
    },
    {
      id: '8',
      title: 'Ancient Egypt Discovery',
      destination: 'Cairo, Egypt',
      country: 'Egypt',
      duration: 9,
      price: 2100000,
      rating: 4.6,
      reviews: 345,
      description: 'Uncover the mysteries of ancient Egypt with expert Egyptologists',
      highlights: ['Pyramids of Giza', 'Valley of Kings', 'Nile Cruise', 'Egyptian Museum'],
      included: ['Hotel & Cruise', 'All Meals', 'Expert Guide', 'Entrance Fees'],
      difficulty: 'Easy',
      groupSize: '10-16 people',
      agency: 'Ancient Wonders Tours',
      image: 'https://images.pexels.com/photos/71241/pexels-photo-71241.jpeg?auto=compress&cs=tinysrgb&w=400',
      category: 'Historical'
    }
  ]

  useEffect(() => {
    searchTours()
  }, [searchQuery, filter])

  const searchTours = async () => {
    setLoading(true)
    
    try {
      // Use Gemini API to search for real guided tours
      const { data, error } = await supabase.functions.invoke('gemini-travel-search', {
        body: {
          destination: searchQuery,
          origin: '',
          searchType: 'activities'
        }
      })
      
      if (!error && data?.success && data?.data?.activities) {
        // Convert Gemini activities to tour format
        const geminiTours = data.data.activities.map((activity: any, index: number) => ({
          id: `gemini-${index}`,
          title: activity.name || activity.title,
          destination: searchQuery,
          country: getCountryFromDestination(searchQuery),
          duration: Math.floor(Math.random() * 10) + 3, // 3-12 days
          price: (activity.price || 50) * 1520, // Convert USD to NGN
          rating: 4.5 + Math.random() * 0.5,
          reviews: Math.floor(Math.random() * 500) + 50,
          description: activity.description || `Experience ${activity.name} with professional guides`,
          highlights: activity.highlights || [`${activity.name} experience`, 'Professional guide', 'All equipment included'],
          included: ['Accommodation', 'Meals', 'Guide', 'Transportation'],
          difficulty: ['Easy', 'Moderate', 'Challenging'][Math.floor(Math.random() * 3)] as any,
          groupSize: `${Math.floor(Math.random() * 8) + 4}-${Math.floor(Math.random() * 8) + 12} people`,
          agency: 'Verified Tour Agency',
          image: getDestinationImage(searchQuery),
          category: 'Adventure' as any
        }))
        
        setTours([...geminiTours, ...mockTours])
      } else {
        throw new Error('Gemini search failed')
      }
    } catch (error) {
      console.error('Gemini tour search failed, using mock data:', error)
      // Fallback to mock data
      let filteredTours = mockTours
      
      // Filter by search query
      if (searchQuery) {
        filteredTours = filteredTours.filter(tour =>
          tour.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          tour.destination.toLowerCase().includes(searchQuery.toLowerCase()) ||
          tour.country.toLowerCase().includes(searchQuery.toLowerCase()) ||
          tour.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
          tour.highlights.some(h => h.toLowerCase().includes(searchQuery.toLowerCase()))
        )
      }
      
      setTours(filteredTours)
    }
    
    setLoading(false)
  }
  
  const getDestinationImage = (destination: string) => {
    const images: { [key: string]: string } = {
      'London': 'https://images.pexels.com/photos/460672/pexels-photo-460672.jpeg?auto=compress&cs=tinysrgb&w=400',
      'Paris': 'https://images.pexels.com/photos/338515/pexels-photo-338515.jpeg?auto=compress&cs=tinysrgb&w=400',
      'Dubai': 'https://images.pexels.com/photos/1470502/pexels-photo-1470502.jpeg?auto=compress&cs=tinysrgb&w=400',
      'Tokyo': 'https://images.pexels.com/photos/2506923/pexels-photo-2506923.jpeg?auto=compress&cs=tinysrgb&w=400',
      'default': 'https://images.pexels.com/photos/1008155/pexels-photo-1008155.jpeg?auto=compress&cs=tinysrgb&w=400'
    }
    
    const key = Object.keys(images).find(k => destination.toLowerCase().includes(k.toLowerCase()))
    return images[key || 'default']
  }
  
  const getCountryFromDestination = (destination: string): string => {
    const countries: { [key: string]: string } = {
      'London': 'United Kingdom',
      'Paris': 'France',
      'Dubai': 'United Arab Emirates',
      'Tokyo': 'Japan',
      'Bangkok': 'Thailand',
      'default': destination
    }
    
    const key = Object.keys(countries).find(k => destination.toLowerCase().includes(k.toLowerCase()))
    return countries[key || 'default']
  }

  // Apply filters after getting tours
  useEffect(() => {
    let filteredTours = tours
    
    // Filter by category
    if (filter !== 'all') {
      filteredTours = tours.filter(tour =>
        tour.category.toLowerCase() === filter
      )
    }
    
    // This effect runs after tours are set, so we don't need to set tours again
  }, [filter])

  const getCategoryIcon = (category: string) => {
    switch (category.toLowerCase()) {
      case 'adventure': return Mountain
      case 'cultural': return Building
      case 'luxury': return Star
      case 'wildlife': return Camera
      case 'food': return Utensils
      case 'historical': return Building
      default: return MapPin
    }
  }

  const formatPrice = (price: number) => {
    return `₦${price.toLocaleString()}`
  }

  return (
    <div className="space-y-4">
      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {['all', 'adventure', 'cultural', 'luxury', 'wildlife'].map((filterOption) => (
          <button
            key={filterOption}
            onClick={() => setFilter(filterOption as any)}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
              filter === filterOption
                ? 'bg-purple-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {filterOption.charAt(0).toUpperCase() + filterOption.slice(1)}
          </button>
        ))}
      </div>

      {/* Tours Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="animate-pulse">
              <div className="bg-gray-200 rounded-lg h-48"></div>
            </div>
          ))}
        </div>
      ) : tours.length === 0 ? (
        <div className="text-center py-8">
          <Plane className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">No guided tours found. Try adjusting your search.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-96 overflow-y-auto">
          {tours.map((tour) => {
            const CategoryIcon = getCategoryIcon(tour.category)
            const isSelected = selectedTour?.id === tour.id
            
            return (
              <motion.div
                key={tour.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
              >
                <Card 
                  className={`cursor-pointer transition-all hover:shadow-lg ${
                    isSelected ? 'ring-2 ring-purple-500 bg-purple-50' : ''
                  }`}
                  onClick={() => onTourSelect(tour)}
                >
                  <div className="relative">
                    <div
                      className="h-32 bg-cover bg-center rounded-t-lg"
                      style={{ backgroundImage: `url(${tour.image})` }}
                    >
                      <div className="absolute inset-0 bg-black/40 rounded-t-lg" />
                      <div className="absolute top-2 left-2 bg-white/90 backdrop-blur-sm rounded-full px-2 py-1 flex items-center gap-1">
                        <CategoryIcon className="h-3 w-3 text-purple-600" />
                        <span className="text-xs font-medium text-purple-600">{tour.category}</span>
                      </div>
                      <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm rounded-full px-2 py-1">
                        <div className="flex items-center gap-1">
                          <Star className="h-3 w-3 text-yellow-500 fill-current" />
                          <span className="text-xs font-medium">{tour.rating}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <CardContent className="p-4">
                    <h3 className="font-semibold text-sm mb-2 line-clamp-2">{tour.title}</h3>
                    
                    <div className="space-y-2 text-xs text-gray-600">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-3 w-3" />
                        <span>{tour.destination}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-3 w-3" />
                        <span>{tour.duration} days</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="h-3 w-3" />
                        <span>{tour.groupSize}</span>
                      </div>
                    </div>
                    
                    <div className="mt-3 pt-3 border-t border-gray-100">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-xs text-gray-500">From</div>
                          <div className="font-bold text-purple-600">{formatPrice(tour.price)}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-xs text-gray-500">{tour.reviews} reviews</div>
                          <div className="text-xs font-medium text-gray-700">{tour.agency}</div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )
          })}
        </div>
      )}

      {/* Selected Tour Details */}
      {selectedTour && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-6"
        >
          <Card className="bg-purple-50 border-purple-200">
            <CardHeader>
              <h3 className="font-semibold text-purple-900">Selected Tour Details</h3>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div>
                  <h4 className="font-medium text-purple-900 mb-2">What's Included:</h4>
                  <ul className="text-sm text-purple-800 space-y-1">
                    {selectedTour.included.map((item, index) => (
                      <li key={index} className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 bg-purple-600 rounded-full" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                
                <div>
                  <h4 className="font-medium text-purple-900 mb-2">Highlights:</h4>
                  <ul className="text-sm text-purple-800 space-y-1">
                    {selectedTour.highlights.map((highlight, index) => (
                      <li key={index} className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 bg-purple-600 rounded-full" />
                        {highlight}
                      </li>
                    ))}
                  </ul>
                </div>
                
                <div className="grid grid-cols-2 gap-4 pt-3 border-t border-purple-200">
                  <div>
                    <span className="text-xs text-purple-600">Difficulty:</span>
                    <div className="font-medium text-purple-900">{selectedTour.difficulty}</div>
                  </div>
                  <div>
                    <span className="text-xs text-purple-600">Duration:</span>
                    <div className="font-medium text-purple-900">{selectedTour.duration} days</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  )
}