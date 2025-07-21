import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, ArrowRight, MapPin, Calendar, DollarSign, Users, Plane, Globe, Clock, AlertTriangle, Lightbulb, Search, CreditCard, Star, ExternalLink, GripVertical, Trash2 } from 'lucide-react'
import { Card, CardContent, CardHeader } from '../ui/Card'
import { Button } from '../ui/Button'
import { KudaBankIntegration } from './KudaBankIntegration'
import { LocationSearch } from '../ui/LocationSearch'
import { useAuth } from '../../hooks/useAuth'
import { useTrips } from '../../hooks/useTrips'
import { GeminiTravelSearch } from '../../lib/geminiTravelSearch'
import toast from 'react-hot-toast'

interface CreateTripPageProps {
  onBack: () => void
  currency: string
}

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

const tripTypes = [
  { id: 'vacation', label: 'Vacation', icon: '🏖️', description: 'Leisure and relaxation' },
  { id: 'business', label: 'Business', icon: '💼', description: 'Work and conferences' },
  { id: 'family', label: 'Family Visit', icon: '👨‍👩‍👧‍👦', description: 'Visiting relatives' },
  { id: 'adventure', label: 'Adventure', icon: '🏔️', description: 'Outdoor activities' },
  { id: 'cultural', label: 'Cultural', icon: '🏛️', description: 'Museums and heritage' },
  { id: 'food', label: 'Food Tour', icon: '🍽️', description: 'Culinary experiences' },
  { id: 'honeymoon', label: 'Honeymoon', icon: '💕', description: 'Romantic getaway' },
  { id: 'medical', label: 'Medical', icon: '🏥', description: 'Health and wellness' }
]

const goalTypes = [
  { id: 'solo', label: 'Solo Trip', icon: '👤', description: 'Plan your personal adventure' },
  { id: 'group', label: 'Group Trip', icon: '👥', description: 'Save together with friends' },
  { id: 'agency', label: 'Guided Tour', icon: '🎯', description: 'Professional tour packages' }
]

export function CreateTripPage({ onBack, currency }: CreateTripPageProps) {
  const { user } = useAuth()
  const { createTrip } = useTrips()
  const [currentStep, setCurrentStep] = useState(1)
  const [isLoading, setIsLoading] = useState(false)
  const [showBankConnection, setShowBankConnection] = useState(false)
  const [isBankConnected, setIsBankConnected] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Step 1: Trip Type & Goal Type
  const [tripType, setTripType] = useState('')
  const [goalType, setGoalType] = useState<'solo' | 'group' | 'agency'>('solo')
  const [groupSize, setGroupSize] = useState(2)

  // Step 2: Destination & Travel Details + Title/Description
  const [destination, setDestination] = useState('')
  const [currentCountry, setCurrentCountry] = useState('')
  const [targetDate, setTargetDate] = useState('')
  const [duration, setDuration] = useState('')
  const [tripTitle, setTripTitle] = useState('')
  const [tripDescription, setTripDescription] = useState('')

  // Step 3: AI Research Results + Budget Selection
  const [destinationData, setDestinationData] = useState<any>(null)
  const [selectedTier, setSelectedTier] = useState<'budget' | 'midRange' | 'luxury'>('midRange')
  const [miscellaneousAmount, setMiscellaneousAmount] = useState('')
  const [researchLoading, setResearchLoading] = useState(false)

  // Step 4: Activity Selection & Itinerary
  const [availableActivities, setAvailableActivities] = useState<Activity[]>([])
  const [selectedActivities, setSelectedActivities] = useState<Activity[]>([])
  const [activitiesLoading, setActivitiesLoading] = useState(false)
  const [showMoreActivities, setShowMoreActivities] = useState(false)
  const [draggedActivity, setDraggedActivity] = useState<Activity | null>(null)
  const [dragOverDay, setDragOverDay] = useState<number | null>(null)

  // Step 5: Auto-save Settings
  const [autoSaveAmount, setAutoSaveAmount] = useState('')
  const [autoSaveFrequency, setAutoSaveFrequency] = useState<'daily' | 'weekly' | 'monthly'>('monthly')

  const getCurrencySymbol = (currencyCode: string) => {
    const symbols: { [key: string]: string } = {
      'NGN': '₦', 'USD': '$', 'EUR': '€', 'GBP': '£', 'CAD': 'C$', 'AUD': 'A$', 'JPY': '¥', 'CNY': '¥'
    }
    return symbols[currencyCode] || '₦'
  }

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount)
  }

  // Check if user is first-time planner
  useEffect(() => {
    const hasConnectedBank = localStorage.getItem('kudaAccount')
    setIsBankConnected(!!hasConnectedBank)
    
    if (!hasConnectedBank && currentStep === 1) {
      setShowBankConnection(true)
    }
  }, [])

  // Load activities when step 4 is reached
  useEffect(() => {
    if (currentStep === 4 && destination && duration && availableActivities.length === 0) {
      loadActivities()
    }
  }, [currentStep, destination, duration])

  const loadActivities = async () => {
    setActivitiesLoading(true)
    try {
      const activities = await generateActivitiesForDestination(destination, parseInt(duration) || 7)
      setAvailableActivities(activities)
    } catch (error) {
      console.error('Failed to load activities:', error)
      toast.error('Failed to load activities')
    } finally {
      setActivitiesLoading(false)
    }
  }

  const loadMoreActivities = async () => {
    setActivitiesLoading(true)
    try {
      const moreActivities = await generateMoreActivities(destination, availableActivities.length)
      setAvailableActivities(prev => [...prev, ...moreActivities])
      toast.success('More activities loaded!')
    } catch (error) {
      toast.error('Failed to load more activities')
    } finally {
      setActivitiesLoading(false)
    }
  }

  const generateActivitiesForDestination = async (dest: string, days: number): Promise<Activity[]> => {
    // Try to get activities from Gemini API first
    try {
      const result = await GeminiTravelSearch.getActivities(dest)
      if (result && result.length > 0) {
        return result.slice(0, Math.min(days * 3, 12)).map((activity: any, index: number) => ({
          id: `gemini-${index}`,
          name: activity.name,
          description: activity.description,
          price: activity.price * 1520, // Convert USD to NGN
          duration: '2-3 hours',
          category: 'sightseeing',
          rating: 4.5,
          image: getDestinationImage(dest),
          bookingUrl: activity.bookingUrl || 'https://www.viator.com/',
          day: Math.floor(index / 2) + 1
        }))
      }
    } catch (error) {
      console.warn('Gemini activities failed, using fallback:', error)
    }

    // Fallback to mock activities
    return getMockActivities(dest, days)
  }

  const generateMoreActivities = async (dest: string, currentCount: number): Promise<Activity[]> => {
    const moreActivities = [
      {
        id: `more-${currentCount + 1}`,
        name: 'Adventure Experience',
        description: 'Exciting outdoor adventure activity',
        price: 35000,
        duration: '4 hours',
        category: 'adventure',
        rating: 4.6,
        image: getDestinationImage(dest),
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
        image: getDestinationImage(dest),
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
        image: getDestinationImage(dest),
        bookingUrl: 'https://www.viator.com/'
      }
    ]
    
    return moreActivities
  }

  const getMockActivities = (dest: string, days: number): Activity[] => {
    const activityTemplates: { [key: string]: Activity[] } = {
      'London': [
        {
          id: 'london-1',
          name: 'London Eye Experience',
          description: 'Iconic observation wheel with stunning 360° views of London',
          price: 35000,
          duration: '30 minutes',
          category: 'sightseeing',
          rating: 4.6,
          image: 'https://images.pexels.com/photos/460672/pexels-photo-460672.jpeg?auto=compress&cs=tinysrgb&w=400',
          bookingUrl: 'https://www.londoneye.com/tickets/',
          day: 1
        },
        {
          id: 'london-2',
          name: 'Tower of London Tour',
          description: 'Historic castle housing the Crown Jewels and centuries of history',
          price: 40000,
          duration: '2-3 hours',
          category: 'culture',
          rating: 4.7,
          image: 'https://images.pexels.com/photos/726484/pexels-photo-726484.jpeg?auto=compress&cs=tinysrgb&w=400',
          bookingUrl: 'https://www.hrp.org.uk/tower-of-london/tickets/',
          day: 1
        },
        {
          id: 'london-3',
          name: 'West End Theatre Show',
          description: 'World-class musical or play in London\'s famous theatre district',
          price: 60000,
          duration: '2.5 hours',
          category: 'entertainment',
          rating: 4.8,
          image: 'https://images.pexels.com/photos/109669/pexels-photo-109669.jpeg?auto=compress&cs=tinysrgb&w=400',
          bookingUrl: 'https://www.officiallondontheatre.com/',
          day: 2
        },
        {
          id: 'london-4',
          name: 'Thames River Cruise',
          description: 'Scenic boat tour along the historic Thames with commentary',
          price: 25000,
          duration: '1 hour',
          category: 'sightseeing',
          rating: 4.4,
          image: 'https://images.pexels.com/photos/672532/pexels-photo-672532.jpeg?auto=compress&cs=tinysrgb&w=400',
          bookingUrl: 'https://www.thamesclippers.com/',
          day: 2
        }
      ],
      'default': [
        {
          id: 'default-1',
          name: 'City Walking Tour',
          description: 'Guided exploration of local highlights and hidden gems',
          price: 15000,
          duration: '2 hours',
          category: 'sightseeing',
          rating: 4.3,
          image: 'https://images.pexels.com/photos/1008155/pexels-photo-1008155.jpeg?auto=compress&cs=tinysrgb&w=400',
          bookingUrl: 'https://www.viator.com/',
          day: 1
        },
        {
          id: 'default-2',
          name: 'Local Food Tour',
          description: 'Taste authentic regional cuisine and street food',
          price: 25000,
          duration: '3 hours',
          category: 'food',
          rating: 4.5,
          image: 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=400',
          bookingUrl: 'https://www.viator.com/',
          day: 2
        }
      ]
    }

    const destKey = Object.keys(activityTemplates).find(key => 
      dest.toLowerCase().includes(key.toLowerCase())
    )
    
    let activities = activityTemplates[destKey || 'default']
    
    // Distribute activities across days based on duration
    return activities.slice(0, Math.min(days * 2, activities.length)).map((activity, index) => ({
      ...activity,
      day: Math.floor(index / 2) + 1
    }))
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

  const performAIResearch = async () => {
    setResearchLoading(true)
    try {
      const result = await GeminiTravelSearch.getComprehensiveTravelData(
        currentCountry,
        destination,
        targetDate,
        parseInt(duration) || 7
      )

      if (result) {
        // Convert USD to NGN and structure the data
        const convertedData = {
          destination,
          flights: {
            budget: result.flights.economy * 1520,
            midRange: result.flights.business * 1520,
            luxury: result.flights.firstClass * 1520
          },
          accommodation: {
            budget: result.accommodation.budget * 1520 * parseInt(duration),
            midRange: result.accommodation.midRange * 1520 * parseInt(duration),
            luxury: result.accommodation.luxury * 1520 * parseInt(duration)
          },
          dailyExpenses: {
            budget: result.dailyExpenses.budget * 1520 * parseInt(duration),
            midRange: result.dailyExpenses.midRange * 1520 * parseInt(duration),
            luxury: result.dailyExpenses.luxury * 1520 * parseInt(duration)
          },
          visa: {
            cost: result.visa.cost * 1520
          },
          insurance: result.insurance * 1520,
          estimatedTotal: {
            budget: (result.flights.economy + result.accommodation.budget * parseInt(duration) + result.dailyExpenses.budget * parseInt(duration) + result.visa.cost + result.insurance) * 1520,
            midRange: (result.flights.business + result.accommodation.midRange * parseInt(duration) + result.dailyExpenses.midRange * parseInt(duration) + result.visa.cost + result.insurance) * 1520,
            luxury: (result.flights.firstClass + result.accommodation.luxury * parseInt(duration) + result.dailyExpenses.luxury * parseInt(duration) + result.visa.cost + result.insurance) * 1520
          }
        }
        setDestinationData(convertedData)
      } else {
        throw new Error('No data received')
      }
    } catch (error) {
      console.warn('AI research failed, using fallback data:', error)
      // Generate fallback data
      const fallbackData = generateFallbackData()
      setDestinationData(fallbackData)
    } finally {
      setResearchLoading(false)
    }
  }

  const generateFallbackData = () => {
    const days = parseInt(duration) || 7
    const baseMultiplier = getDestinationMultiplier(destination)
    
    return {
      destination,
      flights: {
        budget: 450000 * baseMultiplier,
        midRange: 800000 * baseMultiplier,
        luxury: 1500000 * baseMultiplier
      },
      accommodation: {
        budget: 25000 * days * baseMultiplier,
        midRange: 60000 * days * baseMultiplier,
        luxury: 150000 * days * baseMultiplier
      },
      dailyExpenses: {
        budget: 15000 * days * baseMultiplier,
        midRange: 35000 * days * baseMultiplier,
        luxury: 80000 * days * baseMultiplier
      },
      visa: {
        cost: 50000 * baseMultiplier
      },
      insurance: 25000,
      estimatedTotal: {
        budget: (450000 + 25000 * days + 15000 * days + 50000 + 25000) * baseMultiplier,
        midRange: (800000 + 60000 * days + 35000 * days + 50000 + 25000) * baseMultiplier,
        luxury: (1500000 + 150000 * days + 80000 * days + 50000 + 25000) * baseMultiplier
      }
    }
  }

  const getDestinationMultiplier = (dest: string) => {
    const multipliers: { [key: string]: number } = {
      'london': 1.3,
      'paris': 1.2,
      'dubai': 1.1,
      'tokyo': 1.4,
      'new york': 1.5,
      'default': 1.0
    }
    
    const key = Object.keys(multipliers).find(k => dest.toLowerCase().includes(k))
    return multipliers[key || 'default']
  }

  const calculateTargetAmount = () => {
    if (!destinationData) return 0
    
    const baseAmount = destinationData.estimatedTotal[selectedTier] || 0
    const activitiesTotal = selectedActivities.reduce((sum, activity) => sum + activity.price, 0)
    const misc = parseFloat(miscellaneousAmount) || 0
    
    return baseAmount + activitiesTotal + misc
  }

  const calculateTimeToTarget = () => {
    const targetAmount = calculateTargetAmount()
    const autoSave = parseFloat(autoSaveAmount)
    const targetDateObj = new Date(targetDate)
    const today = new Date()
    const timeDiff = targetDateObj.getTime() - today.getTime()
    const daysToTarget = Math.ceil(timeDiff / (1000 * 3600 * 24))

    if (!autoSave || !targetAmount || !targetDate) return null

    let periodsToTarget = 0
    let timeUnit = ''
    let dailyAmount = 0
    let weeklyAmount = 0
    let monthlyAmount = 0

    switch (autoSaveFrequency) {
      case 'daily':
        periodsToTarget = Math.ceil(targetAmount / autoSave)
        timeUnit = periodsToTarget === 1 ? 'day' : 'days'
        dailyAmount = autoSave
        weeklyAmount = autoSave * 7
        monthlyAmount = autoSave * 30
        break
      case 'weekly':
        periodsToTarget = Math.ceil(targetAmount / autoSave)
        timeUnit = periodsToTarget === 1 ? 'week' : 'weeks'
        dailyAmount = autoSave / 7
        weeklyAmount = autoSave
        monthlyAmount = autoSave * 4
        break
      case 'monthly':
        periodsToTarget = Math.ceil(targetAmount / autoSave)
        timeUnit = periodsToTarget === 1 ? 'month' : 'months'
        dailyAmount = autoSave / 30
        weeklyAmount = autoSave / 4
        monthlyAmount = autoSave
        break
    }

    let daysNeeded = 0
    switch (autoSaveFrequency) {
      case 'daily': daysNeeded = periodsToTarget; break
      case 'weekly': daysNeeded = periodsToTarget * 7; break
      case 'monthly': daysNeeded = periodsToTarget * 30; break
    }

    const willMeetTarget = daysNeeded <= daysToTarget
    
    return { 
      timeToTarget: periodsToTarget, 
      timeUnit, 
      willMeetTarget, 
      daysToTarget,
      dailyAmount,
      weeklyAmount,
      monthlyAmount
    }
  }

  const handleNext = () => {
    if (currentStep === 1 && !isBankConnected) {
      setShowBankConnection(true)
      return
    }
    
    if (currentStep === 3 && !destinationData) {
      performAIResearch()
      return
    }
    
    if (currentStep < 6) {
      setCurrentStep(currentStep + 1)
    }
  }

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
    }
  }

  const handleActivitySelect = (activity: Activity) => {
    const isSelected = selectedActivities.some(a => a.id === activity.id)
    if (isSelected) {
      setSelectedActivities(prev => prev.filter(a => a.id !== activity.id))
      toast.success(`Removed ${activity.name} from itinerary`)
    } else {
      const newActivity = { ...activity, day: 1 }
      setSelectedActivities(prev => [...prev, newActivity])
      toast.success(`Added ${activity.name} to itinerary`)
    }
  }

  const handleActivityRemove = (activityId: string) => {
    setSelectedActivities(prev => prev.filter(a => a.id !== activityId))
    toast.success('Activity removed from itinerary')
  }

  const handleDayChange = (activityId: string, newDay: number) => {
    setSelectedActivities(prev => prev.map(a => 
      a.id === activityId ? { ...a, day: newDay } : a
    ))
  }

  const handleDragStart = (activity: Activity) => {
    setDraggedActivity(activity)
  }

  const handleDragOver = (e: React.DragEvent, day: number) => {
    e.preventDefault()
    setDragOverDay(day)
  }

  const handleDrop = (e: React.DragEvent, day: number) => {
    e.preventDefault()
    if (draggedActivity) {
      handleDayChange(draggedActivity.id, day)
      setDraggedActivity(null)
      setDragOverDay(null)
    }
  }

  const getDaysArray = () => {
    const days = parseInt(duration) || 7
    return Array.from({ length: days }, (_, i) => i + 1)
  }

  const getActivitiesForDay = (day: number) => {
    return selectedActivities.filter(activity => activity.day === day)
  }

  const handleSubmit = async () => {
    if (!user) return

    setIsLoading(true)
    try {
      const targetAmount = calculateTargetAmount()
      
      const { error } = await createTrip({
        title: tripTitle || `${tripType.charAt(0).toUpperCase() + tripType.slice(1)} Trip to ${destination}`,
        description: tripDescription || `${tripType.charAt(0).toUpperCase() + tripType.slice(1)} trip to ${destination} for ${duration} days`,
        target_amount: targetAmount,
        goal_type: goalType,
        category: destination,
        target_date: targetDate,
        auto_save_amount: autoSaveAmount ? parseFloat(autoSaveAmount) : null,
        auto_save_frequency: autoSaveAmount ? autoSaveFrequency : null,
        selected_activities: selectedActivities
      })

      if (error) throw error

      toast.success('Trip created successfully!')
      onBack()
    } catch (error: any) {
      toast.error('Failed to create trip: ' + error.message)
    } finally {
      setIsLoading(false)
    }
  }

  const isStepValid = () => {
    switch (currentStep) {
      case 1: return tripType && goalType
      case 2: return destination.trim() && currentCountry.trim() && targetDate && duration && tripTitle.trim()
      case 3: return destinationData && selectedTier && miscellaneousAmount !== undefined
      case 4: return true // Activities are optional
      case 5: return autoSaveAmount && autoSaveFrequency
      case 6: return true
      default: return false
    }
  }

  const timeToTargetInfo = calculateTimeToTarget()

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <motion.div
            key="step1"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <Card>
              <CardHeader>
                <h3 className="text-lg font-semibold">What type of trip are you planning?</h3>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  {tripTypes.map((type) => (
                    <button
                      key={type.id}
                      onClick={() => setTripType(type.id)}
                      className={`p-4 rounded-lg border-2 transition-all text-center ${
                        tripType === type.id
                          ? 'border-black bg-black text-white'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="text-2xl mb-2">{type.icon}</div>
                      <div className="font-medium text-sm">{type.label}</div>
                      <div className="text-xs opacity-75 mt-1">{type.description}</div>
                    </button>
                  ))}
                </div>

                <h4 className="text-base font-semibold mb-4">Trip Style</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {goalTypes.filter(type => {
                    if (user?.user_metadata?.user_type === 'agency' && type.id === 'solo') {
                      return false
                    }
                    return true
                  }).map((type) => (
                    <button
                      key={type.id}
                      onClick={() => setGoalType(type.id as any)}
                      disabled={type.id === 'agency' && user?.user_metadata?.user_type !== 'agency'}
                      className={`p-4 rounded-lg border-2 transition-all text-left relative ${
                        goalType === type.id
                          ? 'border-black bg-black text-white'
                          : 'border-gray-200 hover:border-gray-300'
                      } ${type.id === 'agency' && user?.user_metadata?.user_type !== 'agency' ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="text-2xl">{type.icon}</div>
                        <div>
                          <div className="font-medium">{type.label}</div>
                          <div className="text-sm opacity-75">{type.description}</div>
                        </div>
                      </div>
                      {type.id === 'agency' && user?.user_metadata?.user_type !== 'agency' && (
                        <div className="absolute inset-0 bg-gray-100 bg-opacity-50 rounded-lg flex items-center justify-center">
                          <span className="bg-gray-600 text-white px-2 py-1 rounded text-xs">
                            Agency Only
                          </span>
                        </div>
                      )}
                    </button>
                  ))}
                </div>

                {goalType === 'group' && (
                  <div className="mt-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Group Size
                    </label>
                    <input
                      type="number"
                      value={groupSize}
                      onChange={(e) => setGroupSize(parseInt(e.target.value) || 2)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                      min="2"
                      max="20"
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )

      case 2:
        return (
          <motion.div
            key="step2"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <Card>
              <CardHeader>
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <Search className="w-5 h-5" />
                  Trip Details
                </h3>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Trip Title *
                    </label>
                    <input
                      type="text"
                      value={tripTitle}
                      onChange={(e) => setTripTitle(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                      placeholder="e.g., Amazing Tokyo Adventure, Paris with Friends"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Trip Description
                    </label>
                    <textarea
                      value={tripDescription}
                      onChange={(e) => setTripDescription(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                      rows={3}
                      placeholder="Describe your trip plans, what you want to experience..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Where are you going? *
                    </label>
                    <LocationSearch
                      value={destination}
                      onChange={(value) => setDestination(value)}
                      placeholder="e.g., Paris, London, Tokyo"
                      error={errors.destination}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Where are you traveling from? *
                    </label>
                    <LocationSearch
                      value={currentCountry}
                      onChange={(value) => setCurrentCountry(value)}
                      placeholder="e.g., Nigeria, Ghana, Kenya"
                      error={errors.currentCountry}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Target Travel Date *
                    </label>
                    <input
                      type="date"
                      value={targetDate}
                      onChange={(e) => setTargetDate(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                      min={new Date().toISOString().split('T')[0]}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Duration (days) *
                    </label>
                    <input
                      type="number"
                      value={duration}
                      onChange={(e) => setDuration(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                      placeholder="How many days?"
                      min="1"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )

      case 3:
        return (
          <motion.div
            key="step3"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            {researchLoading ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
                  <h3 className="text-lg font-semibold mb-2">Researching {destination}...</h3>
                  <p className="text-gray-600">Getting real-time pricing and travel information</p>
                </CardContent>
              </Card>
            ) : destinationData ? (
              <>
                <Card>
                  <CardHeader>
                    <h3 className="text-lg font-semibold">AI Research Results for {destination}</h3>
                    <p className="text-gray-600">Choose your comfort level and budget</p>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                      {(['budget', 'midRange', 'luxury'] as const).map((tier) => (
                        <button
                          key={tier}
                          onClick={() => setSelectedTier(tier)}
                          className={`p-4 border-2 rounded-lg transition-all ${
                            selectedTier === tier
                              ? 'border-purple-500 bg-purple-50'
                              : 'border-gray-200 hover:border-gray-300'
                          }`}
                        >
                          <h4 className="font-semibold text-gray-900 mb-2 capitalize">
                            {tier === 'midRange' ? 'Mid-Range' : tier}
                          </h4>
                          <div className="text-2xl font-bold text-purple-600 mb-4">
                            {getCurrencySymbol(currency)}{formatAmount(destinationData.estimatedTotal[tier])}
                          </div>
                          <div className="space-y-2 text-sm text-left">
                            <div className="flex justify-between">
                              <span>Flights:</span>
                              <span>{getCurrencySymbol(currency)}{formatAmount(destinationData.flights[tier])}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Hotels:</span>
                              <span>{getCurrencySymbol(currency)}{formatAmount(destinationData.accommodation[tier])}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Daily Expenses:</span>
                              <span>{getCurrencySymbol(currency)}{formatAmount(destinationData.dailyExpenses[tier])}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Visa:</span>
                              <span>{getCurrencySymbol(currency)}{formatAmount(destinationData.visa.cost)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Insurance:</span>
                              <span>{getCurrencySymbol(currency)}{formatAmount(destinationData.insurance)}</span>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Miscellaneous Amount
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                          {getCurrencySymbol(currency)}
                        </span>
                        <input
                          type="number"
                          value={miscellaneousAmount}
                          onChange={(e) => setMiscellaneousAmount(e.target.value)}
                          className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                          placeholder="0"
                          min="0"
                        />
                      </div>
                      <p className="text-sm text-gray-500 mt-1">
                        Shopping, emergencies, or unexpected expenses
                      </p>
                    </div>

                    <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                      <h4 className="font-medium text-blue-900 mb-2">Total Trip Budget</h4>
                      <div className="text-2xl font-bold text-blue-900">
                        {getCurrencySymbol(currency)}{formatAmount(calculateTargetAmount())}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </>
            ) : (
              <Card>
                <CardContent className="p-8 text-center">
                  <Globe className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Ready to Research {destination}?</h3>
                  <p className="text-gray-600 mb-4">
                    Get AI-powered insights on costs, requirements, and recommendations
                  </p>
                  <Button onClick={performAIResearch} className="bg-purple-600 hover:bg-purple-700">
                    Start AI Research
                  </Button>
                </CardContent>
              </Card>
            )}
          </motion.div>
        )

      case 4:
        return (
          <motion.div
            key="step4"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <Card>
              <CardHeader>
                <h3 className="text-lg font-semibold">Plan Your Itinerary (Optional)</h3>
                <p className="text-gray-600">Select activities for your {duration}-day trip to {destination}</p>
              </CardHeader>
              <CardContent>
                {/* Selected Activities Itinerary */}
                {selectedActivities.length > 0 && (
                  <div className="mb-8">
                    <h4 className="text-base font-semibold mb-4">Your Itinerary</h4>
                    <div className="grid gap-4">
                      {getDaysArray().map(day => {
                        const dayActivities = getActivitiesForDay(day)
                        return (
                          <div key={day} className="border rounded-lg overflow-hidden">
                            <div className="bg-gray-50 px-4 py-2 border-b">
                              <h5 className="font-semibold text-gray-900">Day {day}</h5>
                            </div>
                            <div 
                              className={`min-h-[80px] p-4 ${dragOverDay === day ? 'bg-purple-50 border-purple-300' : ''}`}
                              onDragOver={(e) => handleDragOver(e, day)}
                              onDrop={(e) => handleDrop(e, day)}
                            >
                              {dayActivities.length === 0 ? (
                                <div className="flex items-center justify-center h-12 text-gray-500 text-sm border-2 border-dashed border-gray-300 rounded-lg">
                                  Drop activities here
                                </div>
                              ) : (
                                <div className="space-y-2">
                                  {dayActivities.map((activity) => (
                                    <div
                                      key={activity.id}
                                      className="bg-white border border-gray-200 rounded-lg p-3 cursor-move hover:shadow-md transition-shadow flex items-center gap-3"
                                      draggable
                                      onDragStart={() => handleDragStart(activity)}
                                    >
                                      <GripVertical className="h-4 w-4 text-gray-400" />
                                      <div className="flex-1">
                                        <div className="flex items-center justify-between">
                                          <h6 className="font-medium text-gray-900 text-sm">{activity.name}</h6>
                                          <div className="flex items-center gap-2">
                                            <span className="text-purple-600 font-semibold text-sm">
                                              {getCurrencySymbol(currency)}{formatAmount(activity.price)}
                                            </span>
                                            <a
                                              href={activity.bookingUrl}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="text-blue-600 hover:text-blue-700 text-xs px-2 py-1 border border-blue-300 rounded"
                                            >
                                              Book
                                            </a>
                                            <button
                                              onClick={() => handleActivityRemove(activity.id)}
                                              className="text-red-500 hover:text-red-700 p-1"
                                            >
                                              <Trash2 className="h-3 w-3" />
                                            </button>
                                          </div>
                                        </div>
                                        <p className="text-gray-600 text-xs">{activity.description}</p>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Available Activities */}
                <div>
                  <h4 className="text-base font-semibold mb-4">
                    {selectedActivities.length > 0 ? 'More Activities' : 'Available Activities'}
                  </h4>
                  
                  {activitiesLoading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="animate-pulse bg-gray-200 rounded-lg h-48"></div>
                      ))}
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                        {availableActivities.map((activity) => {
                          const isSelected = selectedActivities.some(a => a.id === activity.id)
                          
                          return (
                            <div
                              key={activity.id}
                              className={`border-2 rounded-lg overflow-hidden transition-all cursor-pointer ${
                                isSelected 
                                  ? 'border-green-500 bg-green-50' 
                                  : 'border-gray-200 hover:border-gray-300'
                              }`}
                              onClick={() => handleActivitySelect(activity)}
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
                                    {getCurrencySymbol(currency)}{formatAmount(activity.price)}
                                  </span>
                                </div>
                                <p className="text-gray-600 text-xs mb-2 line-clamp-2">
                                  {activity.description}
                                </p>
                                <div className="flex items-center justify-between text-xs text-gray-500">
                                  <span>{activity.duration}</span>
                                  <a
                                    href={activity.bookingUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-1 text-blue-600 hover:text-blue-700"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    View Details
                                    <ExternalLink className="h-3 w-3" />
                                  </a>
                                </div>
                              </div>
                            </div>
                          )
                        })}
                      </div>

                      <div className="text-center">
                        <Button
                          onClick={loadMoreActivities}
                          variant="outline"
                          disabled={activitiesLoading}
                          className="flex items-center gap-2"
                        >
                          {activitiesLoading ? 'Loading...' : 'Load More Activities'}
                        </Button>
                      </div>
                    </>
                  )}
                </div>

                {selectedActivities.length > 0 && (
                  <div className="mt-6 p-4 bg-purple-50 rounded-lg">
                    <h4 className="font-medium text-purple-900 mb-2">Selected Activities Summary</h4>
                    <div className="text-sm text-purple-800">
                      {selectedActivities.length} activities selected • Total cost: {getCurrencySymbol(currency)}{formatAmount(selectedActivities.reduce((sum, a) => sum + a.price, 0))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )

      case 5:
        return (
          <motion.div
            key="step5"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <Card>
              <CardHeader>
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <Clock className="w-5 h-5" />
                  Auto-save Settings
                </h3>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Auto-save Amount
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                        {getCurrencySymbol(currency)}
                      </span>
                      <input
                        type="number"
                        value={autoSaveAmount}
                        onChange={(e) => setAutoSaveAmount(e.target.value)}
                        className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                        placeholder="0.00"
                        min="0"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Frequency
                    </label>
                    <select
                      value={autoSaveFrequency}
                      onChange={(e) => setAutoSaveFrequency(e.target.value as any)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                    >
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                    </select>
                  </div>
                </div>

                {timeToTargetInfo && (
                  <div className={`p-4 rounded-lg border ${timeToTargetInfo.willMeetTarget ? 'bg-green-50 border-green-200' : 'bg-orange-50 border-orange-200'}`}>
                    <div className="flex items-start gap-2">
                      <Lightbulb className={`w-5 h-5 mt-0.5 ${timeToTargetInfo.willMeetTarget ? 'text-green-600' : 'text-orange-600'}`} />
                      <div className="flex-1">
                        <p className={`text-sm ${timeToTargetInfo.willMeetTarget ? 'text-green-800' : 'text-orange-800'}`}>
                          At {getCurrencySymbol(currency)}{formatAmount(parseFloat(autoSaveAmount))} per {autoSaveFrequency.slice(0, -2)}, 
                          you'll reach your goal in <strong>{timeToTargetInfo.timeToTarget} {timeToTargetInfo.timeUnit}</strong>
                        </p>
                        {!timeToTargetInfo.willMeetTarget && (
                          <p className="text-orange-800 text-sm mt-1">
                            ⚠️ You might not reach your goal by {targetDate}
                          </p>
                        )}
                        
                        <div className="mt-3 grid grid-cols-3 gap-4 text-sm">
                          <div className="text-center p-2 bg-white rounded">
                            <div className="font-semibold">{getCurrencySymbol(currency)}{formatAmount(timeToTargetInfo.dailyAmount)}</div>
                            <div className="text-gray-600">Daily</div>
                          </div>
                          <div className="text-center p-2 bg-white rounded">
                            <div className="font-semibold">{getCurrencySymbol(currency)}{formatAmount(timeToTargetInfo.weeklyAmount)}</div>
                            <div className="text-gray-600">Weekly</div>
                          </div>
                          <div className="text-center p-2 bg-white rounded">
                            <div className="font-semibold">{getCurrencySymbol(currency)}{formatAmount(timeToTargetInfo.monthlyAmount)}</div>
                            <div className="text-gray-600">Monthly</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )

      case 6:
        return (
          <motion.div
            key="step6"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <Card>
              <CardHeader>
                <h3 className="text-lg font-semibold">Trip Summary</h3>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">Trip Title:</span>
                      <div className="font-medium">{tripTitle}</div>
                    </div>
                    <div>
                      <span className="text-gray-600">Trip Type:</span>
                      <div className="font-medium">{tripType.charAt(0).toUpperCase() + tripType.slice(1)}</div>
                    </div>
                    <div>
                      <span className="text-gray-600">Goal Type:</span>
                      <div className="font-medium">{goalType.charAt(0).toUpperCase() + goalType.slice(1)}</div>
                    </div>
                    <div>
                      <span className="text-gray-600">Destination:</span>
                      <div className="font-medium">{destination}</div>
                    </div>
                    <div>
                      <span className="text-gray-600">Duration:</span>
                      <div className="font-medium">{duration} days</div>
                    </div>
                    <div>
                      <span className="text-gray-600">Travel Date:</span>
                      <div className="font-medium">{new Date(targetDate).toLocaleDateString()}</div>
                    </div>
                    <div>
                      <span className="text-gray-600">Auto-save:</span>
                      <div className="font-medium">
                        {getCurrencySymbol(currency)}{formatAmount(parseFloat(autoSaveAmount))} {autoSaveFrequency}
                      </div>
                    </div>
                  </div>

                  {tripDescription && (
                    <div>
                      <span className="text-gray-600">Description:</span>
                      <div className="font-medium mt-1">{tripDescription}</div>
                    </div>
                  )}

                  <div className="border-t pt-4">
                    <div className="flex justify-between items-center text-lg font-bold">
                      <span>Total Budget:</span>
                      <span className="text-purple-600">
                        {getCurrencySymbol(currency)}{formatAmount(calculateTargetAmount())}
                      </span>
                    </div>
                  </div>

                  {selectedActivities.length > 0 && (
                    <div>
                      <h4 className="font-medium mb-2">Selected Activities ({selectedActivities.length}):</h4>
                      <div className="space-y-2">
                        {selectedActivities.map((activity) => (
                          <div key={activity.id} className="flex justify-between items-center text-sm p-2 bg-gray-50 rounded">
                            <div>
                              <span className="font-medium">{activity.name}</span>
                              <span className="text-gray-500 ml-2">(Day {activity.day})</span>
                            </div>
                            <span className="font-semibold">{getCurrencySymbol(currency)}{formatAmount(activity.price)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )

      default:
        return null
    }
  }

  // Bank Connection Modal
  if (showBankConnection) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <CreditCard className="w-5 h-5" />
              Connect Your Bank Account
            </h3>
            <p className="text-gray-600 text-sm">
              First-time trip planners need to connect a bank account for automatic savings.
            </p>
          </CardHeader>
          <CardContent>
            <KudaBankIntegration
              onBalanceUpdate={() => {}}
              onTransaction={() => {}}
              currency={currency}
              showAddFunds={false}
            />
            <div className="mt-4 flex gap-2">
              <Button
                variant="outline"
                onClick={() => setShowBankConnection(false)}
                className="flex-1"
              >
                Skip for Now
              </Button>
              <Button
                onClick={() => {
                  setIsBankConnected(true)
                  setShowBankConnection(false)
                }}
                className="flex-1 bg-black hover:bg-gray-800"
              >
                Continue
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Fixed Header */}
      <div className="fixed top-0 left-0 right-0 bg-white border-b border-gray-200 px-4 py-4 z-50">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Dashboard
          </button>
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2">
              {[1, 2, 3, 4, 5, 6].map((step) => (
                <div
                  key={step}
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                    step === currentStep
                      ? 'bg-black text-white'
                      : step < currentStep
                      ? 'bg-green-500 text-white'
                      : 'bg-gray-200 text-gray-600'
                  }`}
                >
                  {step}
                </div>
              ))}
            </div>
            <div className="sm:hidden text-sm text-gray-600">
              Step {currentStep} of 6
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-8 pt-24 pb-24">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            {currentStep === 1 && 'Trip Type & Style'}
            {currentStep === 2 && 'Trip Details & Information'}
            {currentStep === 3 && 'AI Research & Budget Planning'}
            {currentStep === 4 && 'Activities & Itinerary (Optional)'}
            {currentStep === 5 && 'Auto-save Settings'}
            {currentStep === 6 && 'Review & Confirm'}
          </h1>
          <p className="text-gray-600">
            {currentStep === 1 && 'Choose your trip type and travel style'}
            {currentStep === 2 && 'Add trip details and travel information'}
            {currentStep === 3 && 'AI-powered research and budget planning with miscellaneous costs'}
            {currentStep === 4 && 'Plan your daily activities and create your itinerary'}
            {currentStep === 5 && 'Configure your automatic savings plan'}
            {currentStep === 6 && 'Review your trip plan before creating'}
          </p>
        </div>

        <AnimatePresence mode="wait">
          {renderStepContent()}
        </AnimatePresence>
      </main>

      {/* Fixed Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 py-4 z-50">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Button
            variant="outline"
            onClick={handleBack}
            disabled={currentStep === 1}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>

          {currentStep < 6 ? (
            <Button
              onClick={handleNext}
              disabled={!isStepValid()}
              className="flex items-center gap-2 bg-black hover:bg-gray-800"
            >
              Continue
              <ArrowRight className="w-4 h-4" />
            </Button>
          ) : (
            <Button
              onClick={handleSubmit}
              disabled={!isStepValid() || isLoading}
              className="flex items-center gap-2 bg-black hover:bg-gray-800"
            >
              {isLoading ? 'Creating...' : 'Create Trip Plan'}
              <ArrowRight className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}