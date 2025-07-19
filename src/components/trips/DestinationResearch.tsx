import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Card, CardContent, CardHeader } from '../ui/Card'
import { Button } from '../ui/Button'
import { MapPin, Clock, DollarSign, Users, Star, Plane, Hotel, Car, Camera, Utensils, Calendar } from 'lucide-react'
import { GeminiTravelSearch } from '../../lib/geminiTravelSearch'

interface DestinationData {
  destination: string
  overview: string
  bestTimeToVisit: string
  currency: string
  language: string
  timeZone: string
  estimatedTotal: {
    budget: number
    midRange: number
    luxury: number
  }
  breakdown: {
    flights: { budget: number; midRange: number; luxury: number }
    accommodation: { budget: number; midRange: number; luxury: number }
    food: { budget: number; midRange: number; luxury: number }
    activities: { budget: number; midRange: number; luxury: number }
    transport: { budget: number; midRange: number; luxury: number }
  }
  highlights: string[]
  tips: string[]
}

interface DestinationResearchProps {
  destination: string
  origin: string
  duration: number
  onDataReceived: (data: DestinationData) => void
  onError?: (error: string) => void
}

export const DestinationResearch: React.FC<DestinationResearchProps> = ({
  destination,
  origin,
  duration,
  onDataReceived,
  onError
}) => {
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<DestinationData | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (destination && origin && duration) {
      researchDestination()
    }
  }, [destination, origin, duration])

  const researchDestination = async () => {
    setLoading(true)
    setError(null)

    try {
      console.log('Starting destination research for:', { destination, origin, duration })
      
      const result = await GeminiTravelSearch.searchDestination({
        destination,
        origin,
        duration,
        travelers: 1
      })

      if (result.success && result.data) {
        console.log('GeminiTravelSearch successful:', result.data)
        setData(result.data)
        onDataReceived(result.data)
      } else {
        console.warn('Failed to fetch GeminiTravelSearch data, using fallback:', result.error)
        throw new Error('GeminiTravelSearch failed')
      }
    } catch (err) {
      console.warn('Failed to fetch GeminiTravelSearch data, using fallback:', err)
      
      // Generate fallback data
      const fallbackData = generateFallbackData(destination, origin, duration)
      setData(fallbackData)
      onDataReceived(fallbackData)
    } finally {
      setLoading(false)
    }
  }

  const generateFallbackData = (dest: string, orig: string, days: number): DestinationData => {
    // Base costs per day in NGN
    const baseCosts = {
      budget: 25000,
      midRange: 50000,
      luxury: 100000
    }

    // Flight costs (round trip) in NGN
    const flightCosts = {
      budget: 150000,
      midRange: 300000,
      luxury: 600000
    }

    const estimatedTotal = {
      budget: (baseCosts.budget * days) + flightCosts.budget,
      midRange: (baseCosts.midRange * days) + flightCosts.midRange,
      luxury: (baseCosts.luxury * days) + flightCosts.luxury
    }

    return {
      destination: dest,
      overview: `${dest} is a wonderful destination offering rich culture, beautiful landscapes, and memorable experiences. Perfect for travelers seeking adventure and cultural immersion.`,
      bestTimeToVisit: 'Year-round, with peak season from December to March',
      currency: 'Local Currency',
      language: 'Local Language',
      timeZone: 'Local Time Zone',
      estimatedTotal,
      breakdown: {
        flights: flightCosts,
        accommodation: {
          budget: baseCosts.budget * 0.4 * days,
          midRange: baseCosts.midRange * 0.4 * days,
          luxury: baseCosts.luxury * 0.4 * days
        },
        food: {
          budget: baseCosts.budget * 0.3 * days,
          midRange: baseCosts.midRange * 0.3 * days,
          luxury: baseCosts.luxury * 0.3 * days
        },
        activities: {
          budget: baseCosts.budget * 0.2 * days,
          midRange: baseCosts.midRange * 0.2 * days,
          luxury: baseCosts.luxury * 0.2 * days
        },
        transport: {
          budget: baseCosts.budget * 0.1 * days,
          midRange: baseCosts.midRange * 0.1 * days,
          luxury: baseCosts.luxury * 0.1 * days
        }
      },
      highlights: [
        'Historic landmarks and cultural sites',
        'Local cuisine and dining experiences',
        'Natural attractions and scenic views',
        'Shopping and entertainment districts',
        'Museums and art galleries'
      ],
      tips: [
        'Book accommodations in advance for better rates',
        'Try local transportation for authentic experiences',
        'Learn basic local phrases for better interactions',
        'Respect local customs and traditions',
        'Keep important documents secure'
      ]
    }
  }

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('en-NG', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount)
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-purple-600"></div>
              <h3 className="text-lg font-semibold">Researching {destination}...</h3>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
              <div className="h-4 bg-gray-200 rounded animate-pulse w-3/4"></div>
              <div className="h-4 bg-gray-200 rounded animate-pulse w-1/2"></div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (error || !data) {
    return (
      <Card>
        <CardContent className="text-center py-8">
          <div className="text-red-500 mb-4">
            <MapPin className="h-12 w-12 mx-auto" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Unable to Research Destination
          </h3>
          <p className="text-gray-600 mb-4">
            {error || 'Failed to fetch destination information'}
          </p>
          <Button onClick={researchDestination} variant="outline">
            Try Again
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Destination Overview */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <MapPin className="h-6 w-6 text-purple-600" />
            <h3 className="text-xl font-bold text-gray-900">{data.destination}</h3>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-gray-600 mb-4">{data.overview}</p>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-purple-600" />
              <div>
                <p className="text-sm font-medium text-gray-900">Best Time</p>
                <p className="text-sm text-gray-600">{data.bestTimeToVisit}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-purple-600" />
              <div>
                <p className="text-sm font-medium text-gray-900">Currency</p>
                <p className="text-sm text-gray-600">{data.currency}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-purple-600" />
              <div>
                <p className="text-sm font-medium text-gray-900">Time Zone</p>
                <p className="text-sm text-gray-600">{data.timeZone}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Budget Breakdown */}
      <Card>
        <CardHeader>
          <h3 className="text-lg font-semibold text-gray-900">Estimated Costs ({duration} days)</h3>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {(['budget', 'midRange', 'luxury'] as const).map((tier) => (
              <div key={tier} className="text-center p-4 border rounded-lg">
                <h4 className="font-semibold text-gray-900 mb-2 capitalize">
                  {tier === 'midRange' ? 'Mid-Range' : tier}
                </h4>
                <div className="text-2xl font-bold text-purple-600 mb-4">
                  ₦{formatAmount(data.estimatedTotal[tier])}
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="flex items-center gap-1">
                      <Plane className="h-3 w-3" />
                      Flights
                    </span>
                    <span>₦{formatAmount(data.breakdown.flights[tier])}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="flex items-center gap-1">
                      <Hotel className="h-3 w-3" />
                      Hotels
                    </span>
                    <span>₦{formatAmount(data.breakdown.accommodation[tier])}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="flex items-center gap-1">
                      <Utensils className="h-3 w-3" />
                      Food
                    </span>
                    <span>₦{formatAmount(data.breakdown.food[tier])}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="flex items-center gap-1">
                      <Camera className="h-3 w-3" />
                      Activities
                    </span>
                    <span>₦{formatAmount(data.breakdown.activities[tier])}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="flex items-center gap-1">
                      <Car className="h-3 w-3" />
                      Transport
                    </span>
                    <span>₦{formatAmount(data.breakdown.transport[tier])}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Highlights */}
      <Card>
        <CardHeader>
          <h3 className="text-lg font-semibold text-gray-900">Top Highlights</h3>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data.highlights.map((highlight, index) => (
              <div key={index} className="flex items-center gap-2">
                <Star className="h-4 w-4 text-yellow-500" />
                <span className="text-gray-700">{highlight}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Travel Tips */}
      <Card>
        <CardHeader>
          <h3 className="text-lg font-semibold text-gray-900">Travel Tips</h3>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {data.tips.map((tip, index) => (
              <div key={index} className="flex items-start gap-2">
                <div className="w-2 h-2 bg-purple-600 rounded-full mt-2 flex-shrink-0"></div>
                <span className="text-gray-700">{tip}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}