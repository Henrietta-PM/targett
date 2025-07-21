import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Card, CardContent, CardHeader } from '../ui/Card'
import { Button } from '../ui/Button'
import { MapPin, Clock, DollarSign, Users, Star, Plane, Hotel, Car, Camera, Utensils, Calendar, Shield, FileText, CheckCircle, Loader2 } from 'lucide-react'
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

interface ResearchStep {
  id: string
  title: string
  description: string
  icon: React.ComponentType<any>
  status: 'pending' | 'loading' | 'completed' | 'error'
  data?: any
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
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<DestinationData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [researchSteps, setResearchSteps] = useState<ResearchStep[]>([])
  const [currentStepIndex, setCurrentStepIndex] = useState(0)

  useEffect(() => {
    if (destination && origin && duration) {
      initializeResearchSteps()
      researchDestination()
    }
  }, [destination, origin, duration])

  const initializeResearchSteps = () => {
    const isLocalTrip = isLocalDestination(origin, destination)
    
    const steps: ResearchStep[] = [
      {
        id: 'flights',
        title: isLocalTrip ? 'Transportation Costs' : 'Flight Prices',
        description: isLocalTrip ? 'Searching for bus, train, and local flight options...' : 'Finding best flight deals and prices...',
        icon: isLocalTrip ? Car : Plane,
        status: 'pending'
      },
      {
        id: 'accommodation',
        title: 'Hotel & Accommodation',
        description: 'Checking hotel prices and availability...',
        icon: Hotel,
        status: 'pending'
      },
      {
        id: 'requirements',
        title: 'Essential Requirements',
        description: isLocalTrip ? 'Checking local travel requirements...' : 'Verifying visa, vaccination, and documentation needs...',
        icon: FileText,
        status: 'pending'
      },
      {
        id: 'optional',
        title: 'Optional Requirements',
        description: 'Identifying travel insurance and additional recommendations...',
        icon: Shield,
        status: 'pending'
      },
      {
        id: 'budget',
        title: 'Budget Analysis',
        description: 'Calculating costs for different budget levels...',
        icon: DollarSign,
        status: 'pending'
      }
    ]
    
    setResearchSteps(steps)
    setCurrentStepIndex(0)
  }

  const isLocalDestination = (origin: string, destination: string): boolean => {
    // Check if both origin and destination are in the same country
    const nigerianCities = ['lagos', 'abuja', 'kano', 'port harcourt', 'ibadan', 'benin', 'jos', 'ilorin', 'owerri', 'calabar']
    const ghanaianCities = ['accra', 'kumasi', 'tamale', 'cape coast', 'takoradi']
    const kenyanCities = ['nairobi', 'mombasa', 'kisumu', 'nakuru', 'eldoret']
    
    const originLower = origin.toLowerCase()
    const destLower = destination.toLowerCase()
    
    // Check if both are Nigerian cities
    if (nigerianCities.some(city => originLower.includes(city)) && 
        nigerianCities.some(city => destLower.includes(city))) {
      return true
    }
    
    // Check if both are Ghanaian cities
    if (ghanaianCities.some(city => originLower.includes(city)) && 
        ghanaianCities.some(city => destLower.includes(city))) {
      return true
    }
    
    // Check if both are Kenyan cities
    if (kenyanCities.some(city => originLower.includes(city)) && 
        kenyanCities.some(city => destLower.includes(city))) {
      return true
    }
    
    return false
  }

  const updateStepStatus = (stepId: string, status: ResearchStep['status'], data?: any) => {
    setResearchSteps(prev => prev.map(step => 
      step.id === stepId ? { ...step, status, data } : step
    ))
  }

  const executeStep = async (step: ResearchStep, stepIndex: number) => {
    setCurrentStepIndex(stepIndex)
    updateStepStatus(step.id, 'loading')
    
    try {
      // Simulate realistic processing time
      await new Promise(resolve => setTimeout(resolve, 1500 + Math.random() * 1000))
      
      let stepData
      const isLocal = isLocalDestination(origin, destination)
      
      switch (step.id) {
        case 'flights':
          stepData = await researchTransportation(isLocal)
          break
        case 'accommodation':
          stepData = await researchAccommodation()
          break
        case 'requirements':
          stepData = await researchRequirements(isLocal)
          break
        case 'optional':
          stepData = await researchOptionalRequirements(isLocal)
          break
        case 'budget':
          stepData = await calculateBudgetBreakdown()
          break
        default:
          stepData = {}
      }
      
      updateStepStatus(step.id, 'completed', stepData)
      return stepData
    } catch (error) {
      console.warn(`Step ${step.id} failed:`, error)
      updateStepStatus(step.id, 'error')
      return null
    }
  }

  const researchTransportation = async (isLocal: boolean) => {
    if (isLocal) {
      return {
        bus: { price: 5000, duration: '4-6 hours' },
        train: { price: 8000, duration: '3-5 hours' },
        localFlight: { price: 45000, duration: '1 hour' },
        car: { price: 15000, duration: '4-6 hours', note: 'Fuel + tolls' }
      }
    } else {
      try {
        const result = await GeminiTravelSearch.getFlightPrices(origin, destination)
        return result
      } catch (error) {
        return { economy: 500000, business: 1200000, firstClass: 2500000 }
      }
    }
  }

  const researchAccommodation = async () => {
    try {
      const result = await GeminiTravelSearch.getAccommodationPrices(destination, undefined, duration)
      return result
    } catch (error) {
      return { budget: 15000, midRange: 35000, luxury: 80000, perNight: true }
    }
  }

  const researchRequirements = async (isLocal: boolean) => {
    if (isLocal) {
      return {
        visa: { required: false, reason: 'Domestic travel within same country' },
        vaccination: { required: false, reason: 'No additional vaccinations needed for domestic travel' },
        documentation: { 
          required: true, 
          items: ['Valid ID card or passport', 'Travel itinerary'],
          reason: 'Basic identification for domestic travel'
        }
      }
    } else {
      try {
        const visaInfo = await GeminiTravelSearch.getVisaInfo(origin, destination)
        const vaccinationInfo = getVaccinationRequirements(destination)
        
        return {
          visa: visaInfo,
          vaccination: vaccinationInfo,
          documentation: {
            required: true,
            items: ['Valid passport (6+ months validity)', 'Return ticket', 'Proof of accommodation'],
            reason: 'International travel requirements'
          }
        }
      } catch (error) {
        return {
          visa: { required: true, cost: 50000, processingDays: 7 },
          vaccination: getVaccinationRequirements(destination),
          documentation: {
            required: true,
            items: ['Valid passport', 'Visa application', 'Travel insurance'],
            reason: 'Standard international travel requirements'
          }
        }
      }
    }
  }

  const researchOptionalRequirements = async (isLocal: boolean) => {
    return {
      travelInsurance: {
        recommended: true,
        cost: isLocal ? 5000 : 25000,
        coverage: isLocal ? 'Domestic travel coverage' : 'International travel coverage',
        benefits: isLocal 
          ? ['Trip cancellation', 'Medical emergencies', 'Lost luggage']
          : ['Medical emergencies', 'Trip cancellation', 'Lost luggage', 'Emergency evacuation']
      },
      simCard: {
        recommended: !isLocal,
        cost: isLocal ? 0 : 15000,
        note: isLocal ? 'Use existing local network' : 'International roaming or local SIM'
      },
      currencyExchange: {
        needed: !isLocal,
        note: isLocal ? 'Same currency' : 'Exchange to local currency upon arrival'
      }
    }
  }

  const calculateBudgetBreakdown = async () => {
    const steps = researchSteps
    const flightData = steps.find(s => s.id === 'flights')?.data
    const hotelData = steps.find(s => s.id === 'accommodation')?.data
    const requirementData = steps.find(s => s.id === 'requirements')?.data
    const optionalData = steps.find(s => s.id === 'optional')?.data
    
    const isLocal = isLocalDestination(origin, destination)
    
    const baseCosts = {
      budget: {
        transport: isLocal ? (flightData?.bus?.price || 5000) : (flightData?.economy || 500000),
        accommodation: (hotelData?.budget || 15000) * duration,
        food: 8000 * duration,
        activities: 5000 * duration,
        requirements: (requirementData?.visa?.cost || 0) + (optionalData?.travelInsurance?.cost || 0)
      },
      midRange: {
        transport: isLocal ? (flightData?.localFlight?.price || 45000) : (flightData?.economy || 500000),
        accommodation: (hotelData?.midRange || 35000) * duration,
        food: 20000 * duration,
        activities: 15000 * duration,
        requirements: (requirementData?.visa?.cost || 0) + (optionalData?.travelInsurance?.cost || 0)
      },
      luxury: {
        transport: isLocal ? (flightData?.localFlight?.price || 45000) : (flightData?.business || 1200000),
        accommodation: (hotelData?.luxury || 80000) * duration,
        food: 50000 * duration,
        activities: 35000 * duration,
        requirements: (requirementData?.visa?.cost || 0) + (optionalData?.travelInsurance?.cost || 0)
      }
    }
    
    return {
      budget: Object.values(baseCosts.budget).reduce((a, b) => a + b, 0),
      midRange: Object.values(baseCosts.midRange).reduce((a, b) => a + b, 0),
      luxury: Object.values(baseCosts.luxury).reduce((a, b) => a + b, 0),
      breakdown: baseCosts
    }
  }

  const getVaccinationRequirements = (destination: string) => {
    const yellowFeverCountries = ['nigeria', 'ghana', 'kenya', 'uganda', 'tanzania', 'ethiopia', 'cameroon', 'senegal']
    const malariaRiskCountries = ['nigeria', 'ghana', 'kenya', 'uganda', 'tanzania', 'malawi', 'zambia', 'zimbabwe']
    
    const destLower = destination.toLowerCase()
    const needsYellowFever = yellowFeverCountries.some(country => destLower.includes(country))
    const needsMalariaPrevention = malariaRiskCountries.some(country => destLower.includes(country))
    
    if (needsYellowFever || needsMalariaPrevention) {
      return {
        required: true,
        vaccines: [
          ...(needsYellowFever ? ['Yellow Fever'] : []),
          ...(needsMalariaPrevention ? ['Malaria Prevention'] : []),
          'Routine vaccines (MMR, DPT, flu, etc.)'
        ],
        cost: (needsYellowFever ? 15000 : 0) + (needsMalariaPrevention ? 10000 : 0) + 5000
      }
    }
    
    return {
      required: false,
      vaccines: ['Routine vaccines recommended'],
      cost: 0
    }
  }
  const researchDestination = async () => {
    setLoading(true)
    setError(null)
    setCurrentStepIndex(0)

    try {
      console.log('Starting destination research for:', { destination, origin, duration })
      
      // Execute research steps sequentially
      const stepResults: any = {}
      
      for (let i = 0; i < researchSteps.length; i++) {
        const step = researchSteps[i]
        const result = await executeStep(step, i)
        stepResults[step.id] = result
      }
      
      // Compile final destination data
      const finalData = compileFinalData(stepResults)
      setData(finalData)
      onDataReceived(finalData)
      
    } catch (err) {
      console.warn('Research failed, using fallback:', err)
      
      // Generate fallback data
      const fallbackData = generateFallbackData(destination, origin, duration)
      setData(fallbackData)
      onDataReceived(fallbackData)
    } finally {
      setLoading(false)
    }
  }

  const compileFinalData = (stepResults: any): DestinationData => {
    const isLocal = isLocalDestination(origin, destination)
    const budgetData = stepResults.budget || {}
    
    return {
      destination,
      overview: `${destination} ${isLocal ? 'is a wonderful domestic destination' : 'is an amazing international destination'} offering rich experiences and memorable adventures.`,
      bestTimeToVisit: 'Year-round, with peak season varying by location',
      currency: isLocal ? 'Nigerian Naira (₦)' : 'Local Currency',
      language: isLocal ? 'English/Local languages' : 'Local Language',
      timeZone: isLocal ? 'West Africa Time (WAT)' : 'Local Time Zone',
      estimatedTotal: {
        budget: budgetData.budget || 200000,
        midRange: budgetData.midRange || 500000,
        luxury: budgetData.luxury || 1000000
      },
      breakdown: budgetData.breakdown || {
        flights: { budget: 50000, midRange: 150000, luxury: 300000 },
        accommodation: { budget: 15000 * duration, midRange: 35000 * duration, luxury: 80000 * duration },
        food: { budget: 8000 * duration, midRange: 20000 * duration, luxury: 50000 * duration },
        activities: { budget: 5000 * duration, midRange: 15000 * duration, luxury: 35000 * duration },
        transport: { budget: 3000 * duration, midRange: 8000 * duration, luxury: 20000 * duration }
      },
      highlights: [
        'Local attractions and landmarks',
        'Cultural experiences and traditions',
        'Natural beauty and scenic views',
        'Local cuisine and dining',
        'Shopping and entertainment'
      ],
      tips: [
        isLocal ? 'Book transportation early for better rates' : 'Check visa requirements well in advance',
        'Pack according to local weather conditions',
        'Learn about local customs and etiquette',
        'Keep important documents secure',
        'Stay connected with local SIM or roaming plans'
      ]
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
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">AI Travel Research</h3>
              <div className="text-sm text-gray-600">
                Step {currentStepIndex + 1} of {researchSteps.length}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {researchSteps.map((step, index) => {
                const Icon = step.icon
                const isActive = index === currentStepIndex
                const isCompleted = step.status === 'completed'
                const isError = step.status === 'error'
                
                return (
                  <motion.div
                    key={step.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className={`flex items-center gap-3 p-3 rounded-lg border-2 transition-all ${
                      isActive 
                        ? 'border-purple-300 bg-purple-50' 
                        : isCompleted 
                        ? 'border-green-300 bg-green-50'
                        : isError
                        ? 'border-red-300 bg-red-50'
                        : 'border-gray-200 bg-gray-50'
                    }`}
                  >
                    <div className={`p-2 rounded-full ${
                      isActive 
                        ? 'bg-purple-600 text-white' 
                        : isCompleted 
                        ? 'bg-green-600 text-white'
                        : isError
                        ? 'bg-red-600 text-white'
                        : 'bg-gray-400 text-white'
                    }`}>
                      {step.status === 'loading' ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : isCompleted ? (
                        <CheckCircle className="h-4 w-4" />
                      ) : (
                        <Icon className="h-4 w-4" />
                      )}
                    </div>
                    
                    <div className="flex-1">
                      <h4 className={`font-medium ${
                        isActive ? 'text-purple-900' : isCompleted ? 'text-green-900' : 'text-gray-700'
                      }`}>
                        {step.title}
                      </h4>
                      <p className={`text-sm ${
                        isActive ? 'text-purple-700' : isCompleted ? 'text-green-700' : 'text-gray-500'
                      }`}>
                        {step.status === 'loading' ? step.description : 
                         step.status === 'completed' ? 'Completed successfully' :
                         step.status === 'error' ? 'Failed - using fallback data' :
                         'Waiting...'}
                      </p>
                    </div>
                    
                    {step.status === 'loading' && (
                      <div className="flex items-center gap-2 text-purple-600">
                        <div className="w-2 h-2 bg-purple-600 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-purple-600 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                        <div className="w-2 h-2 bg-purple-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                      </div>
                    )}
                  </motion.div>
                )
              })}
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