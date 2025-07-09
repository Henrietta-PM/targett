import React from 'react'
import { motion } from 'framer-motion'
import { MapPin, Calendar, Plane, Clock, DollarSign, Users, Eye, Plus } from 'lucide-react'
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
    onClick?.()
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.02 }}
      transition={{ duration: 0.2 }}
      className="h-full"
    >
      <Card hover={!isPublic} onClick={handleCardClick} className="relative overflow-hidden h-full">
        {/* Background Image */}
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${getDestinationImage(trip.title, trip.category)})` }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
        </div>

        {/* Completion Badge */}
        {isCompleted && (
          <div className="absolute top-2 sm:top-4 left-2 sm:left-4 bg-gradient-to-r from-purple-500 to-purple-400 text-white px-2 py-1 text-xs font-medium rounded-full z-10 backdrop-blur-sm">
            🎉 Ready!
          </div>
        )}

        {/* Group Badge */}
        {trip.goal_type !== 'solo' && (
          <div className="absolute top-2 sm:top-4 right-2 sm:right-4 bg-gradient-to-r from-blue-500 to-blue-400 text-white px-2 py-1 text-xs font-medium rounded-full z-10 backdrop-blur-sm flex items-center gap-1">
            <Users className="h-3 w-3" />
            {trip.goal_type}
          </div>
        )}

        {/* Public Trip Actions */}
        {isPublic && (
          <div className="absolute top-2 sm:top-4 right-2 sm:right-4 flex gap-2 z-10">
            <button
              onClick={handleViewClick}
              className="bg-white/20 backdrop-blur-sm text-white p-2 rounded-full hover:bg-white/30 transition-colors"
            >
              <Eye className="h-4 w-4" />
            </button>
            <button
              onClick={handleJoinClick}
              className="bg-purple-500/80 backdrop-blur-sm text-white p-2 rounded-full hover:bg-purple-600/80 transition-colors"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Content */}
        <div className="relative z-10 h-full flex flex-col">
          <CardHeader className="flex-shrink-0">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h3 className="font-bold text-base sm:text-xl text-white mb-1 sm:mb-2 drop-shadow-lg bg-black/20 backdrop-blur-sm rounded-lg px-2 sm:px-3 py-1 inline-block">
                  {trip.title}
                </h3>
                {trip.description && (
                  <p className="text-white/90 text-xs sm:text-sm line-clamp-2 drop-shadow bg-black/20 backdrop-blur-sm rounded-lg px-2 sm:px-3 py-1 mt-1 sm:mt-2">
                    {trip.description}
                  </p>
                )}
              </div>
            </div>
          </CardHeader>

          <CardContent className="flex-1 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3 sm:mb-4">
              <ProgressRing 
                progress={Math.min(progress, 100)} 
                size={100} 
                strokeWidth={8}
                color={isCompleted ? '#9333ea' : '#a855f7'}
              >
                <div className="text-center">
                  <div className="text-lg sm:text-xl font-bold text-white drop-shadow">
                    {Math.round(progress)}%
                  </div>
                  <div className="text-xs text-white/80">funded</div>
                </div>
              </ProgressRing>

              <div className="text-right flex-1 ml-4 space-y-2">
                <div className="bg-black/40 backdrop-blur-sm rounded-lg px-3 py-2">
                  <div className="text-xs text-white/70 uppercase tracking-wide mb-1">Target</div>
                  <div className="text-lg sm:text-xl font-bold text-white">
                    {formatAmount(trip.target_amount)}
                  </div>
                </div>
                <div className="bg-black/40 backdrop-blur-sm rounded-lg px-3 py-2">
                  <div className="text-xs text-white/70 uppercase tracking-wide mb-1">Remaining</div>
                  <div className="text-sm sm:text-base font-semibold text-white">
                    {formatAmount(Math.max(0, trip.target_amount - trip.current_amount))}
                  </div>
                </div>
              </div>
            </div>

            {/* Current Amount - Prominent Display */}
            <div className="mb-4">
              <div className="bg-gradient-to-r from-purple-500/20 to-violet-500/20 backdrop-blur-sm rounded-lg px-4 py-3 border border-white/20">
                <div className="text-center">
                  <div className="text-xs text-white/70 uppercase tracking-wide mb-1">Saved So Far</div>
                  <div className="text-xl sm:text-2xl font-bold text-white drop-shadow">
                    {formatAmount(trip.current_amount)}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-1 sm:space-y-2 text-xs sm:text-sm">
              <div className="flex items-center justify-between text-white/90 bg-black/30 backdrop-blur-sm rounded-lg px-2 py-1">
                <span className="flex items-center gap-1 sm:gap-2">
                  <MapPin className="h-3 w-3 sm:h-4 sm:w-4" />
                  <span className="text-xs sm:text-sm">Destination</span>
                </span>
                <span className="font-medium text-xs sm:text-sm truncate ml-2">{trip.category}</span>
              </div>
              
              {trip.target_date && (
                <div className="flex items-center justify-between text-white/90 bg-black/30 backdrop-blur-sm rounded-lg px-2 py-1">
                  <span className="flex items-center gap-1 sm:gap-2">
                    <Calendar className="h-3 w-3 sm:h-4 sm:w-4" />
                    <span className="text-xs sm:text-sm">Date</span>
                  </span>
                  <span className="font-medium text-xs sm:text-sm">
                    {format(new Date(trip.target_date), 'MMM d, yyyy')}
                  </span>
                </div>
              )}

              {daysUntilTrip !== null && (
                <div className="flex items-center justify-between text-white/90 bg-black/30 backdrop-blur-sm rounded-lg px-2 py-1">
                  <span className="flex items-center gap-1 sm:gap-2">
                    <Clock className="h-3 w-3 sm:h-4 sm:w-4" />
                    <span className="text-xs sm:text-sm">Days Left</span>
                  </span>
                  <span className="font-medium text-xs sm:text-sm">
                    {daysUntilTrip === 0 ? 'Today!' : `${daysUntilTrip} days`}
                  </span>
                </div>
              )}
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