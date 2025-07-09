import React from 'react'
import { motion } from 'framer-motion'
import { MapPin, Calendar, Plane, Clock, DollarSign, Users, Eye, Plus } from 'lucide-react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { Card, CardContent, CardHeader } from '../ui/Card'
import { ProgressRing } from '../ui/ProgressRing'
import { Database } from '../../lib/supabase'
import { format, differenceInDays } from 'date-fns'

type Trip = Database['public']['Tables']['goals']['Row']

interface TripCardProps {
  trip: Trip
  onClick?: () => void
  currency?: string
  isPublic?: boolean
  onJoin?: () => void
}

const destinationImages = {
  // Africa
  'Cape Town': 'https://images.pexels.com/photos/259447/pexels-photo-259447.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Marrakech': 'https://images.pexels.com/photos/739407/pexels-photo-739407.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Cairo': 'https://images.pexels.com/photos/71241/pexels-photo-71241.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Lagos': 'https://images.pexels.com/photos/5490778/pexels-photo-5490778.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Nairobi': 'https://images.pexels.com/photos/6001527/pexels-photo-6001527.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Zanzibar': 'https://images.pexels.com/photos/3225531/pexels-photo-3225531.jpeg?auto=compress&cs=tinysrgb&w=400',
  
  // Asia
  'Tokyo': 'https://images.pexels.com/photos/2506923/pexels-photo-2506923.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Seoul': 'https://images.pexels.com/photos/237211/pexels-photo-237211.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Bangkok': 'https://images.pexels.com/photos/1007657/pexels-photo-1007657.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Singapore': 'https://images.pexels.com/photos/2265876/pexels-photo-2265876.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Hong Kong': 'https://images.pexels.com/photos/1004584/pexels-photo-1004584.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Mumbai': 'https://images.pexels.com/photos/1007426/pexels-photo-1007426.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Delhi': 'https://images.pexels.com/photos/789750/pexels-photo-789750.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Beijing': 'https://images.pexels.com/photos/208701/pexels-photo-208701.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Shanghai': 'https://images.pexels.com/photos/2412603/pexels-photo-2412603.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Bali': 'https://images.pexels.com/photos/2166559/pexels-photo-2166559.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Maldives': 'https://images.pexels.com/photos/1287460/pexels-photo-1287460.jpeg?auto=compress&cs=tinysrgb&w=400',
  
  // Europe
  'Paris': 'https://images.pexels.com/photos/338515/pexels-photo-338515.jpeg?auto=compress&cs=tinysrgb&w=400',
  'London': 'https://images.pexels.com/photos/460672/pexels-photo-460672.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Rome': 'https://images.pexels.com/photos/2064827/pexels-photo-2064827.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Barcelona': 'https://images.pexels.com/photos/1388030/pexels-photo-1388030.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Amsterdam': 'https://images.pexels.com/photos/1388030/pexels-photo-1388030.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Berlin': 'https://images.pexels.com/photos/109629/pexels-photo-109629.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Vienna': 'https://images.pexels.com/photos/1770809/pexels-photo-1770809.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Prague': 'https://images.pexels.com/photos/1845331/pexels-photo-1845331.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Athens': 'https://images.pexels.com/photos/1285625/pexels-photo-1285625.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Lisbon': 'https://images.pexels.com/photos/2549018/pexels-photo-2549018.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Iceland': 'https://images.pexels.com/photos/1433052/pexels-photo-1433052.jpeg?auto=compress&cs=tinysrgb&w=400',
  
  // North America
  'New York': 'https://images.pexels.com/photos/290386/pexels-photo-290386.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Los Angeles': 'https://images.pexels.com/photos/161963/pexels-photo-161963.jpeg?auto=compress&cs=tinysrgb&w=400',
  'San Francisco': 'https://images.pexels.com/photos/208745/pexels-photo-208745.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Las Vegas': 'https://images.pexels.com/photos/161772/pexels-photo-161772.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Miami': 'https://images.pexels.com/photos/571169/pexels-photo-571169.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Toronto': 'https://images.pexels.com/photos/374870/pexels-photo-374870.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Vancouver': 'https://images.pexels.com/photos/1519088/pexels-photo-1519088.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Mexico City': 'https://images.pexels.com/photos/1166209/pexels-photo-1166209.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Cancun': 'https://images.pexels.com/photos/1591373/pexels-photo-1591373.jpeg?auto=compress&cs=tinysrgb&w=400',
  
  // South America
  'Rio de Janeiro': 'https://images.pexels.com/photos/351283/pexels-photo-351283.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Buenos Aires': 'https://images.pexels.com/photos/2901209/pexels-photo-2901209.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Lima': 'https://images.pexels.com/photos/2901209/pexels-photo-2901209.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Santiago': 'https://images.pexels.com/photos/2901209/pexels-photo-2901209.jpeg?auto=compress&cs=tinysrgb&w=400',
  
  // Oceania
  'Sydney': 'https://images.pexels.com/photos/995765/pexels-photo-995765.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Melbourne': 'https://images.pexels.com/photos/1878293/pexels-photo-1878293.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Auckland': 'https://images.pexels.com/photos/1619317/pexels-photo-1619317.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Fiji': 'https://images.pexels.com/photos/1287460/pexels-photo-1287460.jpeg?auto=compress&cs=tinysrgb&w=400',
  
  // Middle East
  'Dubai': 'https://images.pexels.com/photos/1470502/pexels-photo-1470502.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Doha': 'https://images.pexels.com/photos/3243090/pexels-photo-3243090.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Istanbul': 'https://images.pexels.com/photos/1440476/pexels-photo-1440476.jpeg?auto=compress&cs=tinysrgb&w=400',
  
  // Caribbean
  'Barbados': 'https://images.pexels.com/photos/1287460/pexels-photo-1287460.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Jamaica': 'https://images.pexels.com/photos/1287460/pexels-photo-1287460.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Bahamas': 'https://images.pexels.com/photos/1287460/pexels-photo-1287460.jpeg?auto=compress&cs=tinysrgb&w=400',
  
  'default': 'https://images.pexels.com/photos/1008155/pexels-photo-1008155.jpeg?auto=compress&cs=tinysrgb&w=400'
}

export const TripCard: React.FC<TripCardProps> = ({ trip, onClick, currency = 'NGN', isPublic = false, onJoin }) => {
  const [isExpanded, setIsExpanded] = useState(false)
  const progress = (trip.current_amount / trip.target_amount) * 100
  const isCompleted = progress >= 100
  const remaining = trip.target_amount - trip.current_amount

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

  const getDestinationImage = (title: string, category: string) => {
    // First try to match by category (destination)
    const categoryMatch = Object.keys(destinationImages).find(dest => 
      category.toLowerCase().includes(dest.toLowerCase())
    )
    
    if (categoryMatch) {
      return destinationImages[categoryMatch as keyof typeof destinationImages]
    }
    
    // Then try to match by title
    const titleMatch = Object.keys(destinationImages).find(dest => 
      title.toLowerCase().includes(dest.toLowerCase())
    )
    
    if (titleMatch) {
      return destinationImages[titleMatch as keyof typeof destinationImages]
    }
    
    return destinationImages.default
  }

  const getDaysUntilTrip = () => {
    if (!trip.target_date) return null
    const days = differenceInDays(new Date(trip.target_date), new Date())
    return days > 0 ? days : 0
  }

  const daysUntilTrip = getDaysUntilTrip()

  const handleCardClick = (e: React.MouseEvent) => {
    if (isPublic) return // Don't allow clicking on public cards
    onClick?.()
  }

  const handleJoinClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    onJoin?.()
  }

  const handleViewClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    setIsExpanded(!isExpanded)
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.02 }}
      transition={{ duration: 0.2 }}
      className="h-full"
    >
      <Card hover={false} className="relative overflow-hidden">
        {/* Background Image */}
        <div className="relative h-32 sm:h-40">
          <div 
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${getDestinationImage(trip.title, trip.category)})` }}
          >
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
          </div>

          {/* Completion Badge */}
          {isCompleted && (
            <div className="absolute top-2 left-2 bg-gradient-to-r from-purple-500 to-purple-400 text-white px-2 py-1 text-xs font-medium rounded-full z-10 backdrop-blur-sm">
              🎉 Ready!
            </div>
          )}

          {/* Group Badge */}
          {trip.goal_type !== 'solo' && (
            <div className="absolute top-2 right-2 bg-gradient-to-r from-blue-500 to-blue-400 text-white px-2 py-1 text-xs font-medium rounded-full z-10 backdrop-blur-sm flex items-center gap-1">
              <Users className="h-3 w-3" />
              {trip.goal_type}
            </div>
          )}

          {/* Location and Title */}
          <div className="absolute bottom-2 left-2 right-2 text-white">
            <h3 className="font-bold text-sm sm:text-base mb-1 drop-shadow-lg">
              {trip.category}
            </h3>
            <p className="text-xs sm:text-sm opacity-90 drop-shadow line-clamp-1">
              {trip.title}
            </p>
          </div>
        </div>

        {/* Content */}
        <CardContent className="p-3 sm:p-4">
          {/* Progress and Amount */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className="relative w-12 h-12 sm:w-16 sm:h-16">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                  <path
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="#e5e7eb"
                    strokeWidth="2"
                  />
                  <path
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="url(#gradient)"
                    strokeWidth="2"
                    strokeDasharray={`${Math.min(progress, 100)}, 100`}
                    strokeLinecap="round"
                  />
                  <defs>
                    <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#9333ea" />
                      <stop offset="100%" stopColor="#a855f7" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-xs sm:text-sm font-bold text-purple-600">
                    {Math.round(progress)}%
                  </span>
                </div>
              </div>
              <div>
                <div className="text-xs text-gray-500 mb-1">Saved</div>
                <div className="text-sm sm:text-base font-bold text-gray-900">
                  {formatAmount(trip.current_amount)}
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-gray-500 mb-1">Target</div>
              <div className="text-sm sm:text-base font-bold text-gray-900">
                {formatAmount(trip.target_amount)}
              </div>
            </div>
          </div>

          {/* Trip Info */}
          <div className="flex items-center justify-between mb-3 text-xs sm:text-sm text-gray-600">
            <div className="flex items-center gap-1">
              <Plane className="h-3 w-3 sm:h-4 sm:w-4" />
              <span className="capitalize">{trip.goal_type}</span>
            </div>
            {trip.target_date && (
              <div className="flex items-center gap-1">
                <Calendar className="h-3 w-3 sm:h-4 sm:w-4" />
                <span>{daysUntilTrip === 0 ? 'Today!' : `${daysUntilTrip} days`}</span>
              </div>
            )}
          </div>

          {/* Expand/Collapse Button */}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="w-full flex items-center justify-center gap-2 py-2 text-sm text-purple-600 hover:text-purple-700 font-medium border-t border-gray-100"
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
              <div className="pt-4 space-y-3">
                {trip.description && (
                  <div>
                    <h4 className="font-medium text-gray-900 mb-2 text-sm">Description</h4>
                    <p className="text-xs sm:text-sm text-gray-600">{trip.description}</p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4 text-xs sm:text-sm">
                  <div>
                    <span className="text-gray-500">Remaining:</span>
                    <div className="font-semibold text-gray-900">
                      {formatAmount(Math.max(0, trip.target_amount - trip.current_amount))}
                    </div>
                  </div>
                  {trip.target_date && (
                    <div>
                      <span className="text-gray-500">Travel Date:</span>
                      <div className="font-semibold text-gray-900">
                        {format(new Date(trip.target_date), 'MMM d, yyyy')}
                      </div>
                    </div>
                  )}
                </div>

                {!isPublic && (
                  <div className="pt-2">
                    <Button
                      onClick={handleCardClick}
                      size="sm"
                      className="w-full bg-gradient-to-r from-purple-500 to-violet-600 hover:from-purple-600 hover:to-violet-700"
                    >
                      View Details
                    </Button>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </CardContent>
      </Card>
    </motion.div>
  )
}
            </div>

            {/* Trip Type Badge */}
            <div className="mt-3 sm:mt-4 flex justify-between items-center">
              <div className="flex items-center gap-1 sm:gap-2 px-2 py-1 bg-black/30 backdrop-blur-sm rounded-full text-xs font-medium text-white">
                <Plane className="h-3 w-3" />
                <span className="capitalize">{trip.goal_type} Trip</span>
              </div>
              
              {!isCompleted && (
                <div className="text-xs text-purple-200 font-medium bg-black/30 backdrop-blur-sm rounded-lg px-2 py-1">
                  {formatAmount(remaining)} to go
                </div>
              )}
            </div>
          </CardContent>
        </div>
      </Card>
    </motion.div>
  )
}