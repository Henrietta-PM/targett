import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, MapPin, Calendar, Users, DollarSign, Plane, Car, Home, Camera, Mountain, Utensils, Search, Globe } from 'lucide-react'
import { Card, CardContent } from '../ui/Card'
import { Button } from '../ui/Button'
import { SuggestiveDropdown } from '../ui/SuggestiveDropdown'
import { DestinationResearch } from './DestinationResearch'
import { GuidedTourSearch } from './GuidedTourSearch'
import { TripItinerary } from './TripItinerary'
import { useTrips } from '../../hooks/useTrips'
import toast from 'react-hot-toast'

interface CreateTripPageProps {
  onBack: () => void
  currency?: string
}

const tripTypes = [
  { id: 'vacation', label: 'Vacation', icon: Plane, color: 'bg-blue-500' },
  { id: 'business', label: 'Business', icon: Car, color: 'bg-gray-500' },
  { id: 'family', label: 'Family Visit', icon: Home, color: 'bg-green-500' },
  { id: 'adventure', label: 'Adventure', icon: Mountain, color: 'bg-orange-500' },
  { id: 'cultural', label: 'Cultural', icon: Camera, color: 'bg-purple-500' },
  { id: 'food', label: 'Food Tour', icon: Utensils, color: 'bg-red-500' }
]

const goalTypes = [
  { id: 'solo', label: 'Solo Trip', description: 'Plan and save for your personal adventure' },
  { id: 'group', label: 'Group Trip', description: 'Invite friends to save together for a shared experience' },
  { id: 'agency', label: 'Guided Tour', description: 'Join professionally planned tours by verified agencies' }
]

const currencies = [
  { code: 'NGN', symbol: '₦', name: 'Nigerian Naira' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' }
]

const countries = [
  'Nigeria', 'Ghana', 'Kenya', 'South Africa', 'Egypt', 'Morocco', 'United States', 'United Kingdom', 
  'Canada', 'France', 'Germany', 'Spain', 'Italy', 'Netherlands', 'Switzerland', 'Australia', 
  'Japan', 'China', 'India', 'Thailand', 'Singapore', 'Malaysia', 'Indonesia', 'Philippines',
  'Brazil', 'Argentina', 'Mexico', 'Chile', 'Colombia', 'Peru', 'Other'
]

const destinations = [
  'London, UK', 'Paris, France', 'New York, USA', 'Tokyo, Japan', 'Dubai, UAE', 'Bangkok, Thailand',
  'Sydney, Australia', 'Rome, Italy', 'Barcelona, Spain', 'Amsterdam, Netherlands', 'Berlin, Germany',
  'Istanbul, Turkey', 'Cairo, Egypt', 'Cape Town, South Africa', 'Marrakech, Morocco', 'Lagos, Nigeria',
  'Accra, Ghana', 'Nairobi, Kenya', 'Mumbai, India', 'Singapore', 'Hong Kong', 'Seoul, South Korea',
  'Beijing, China', 'Los Angeles, USA', 'Miami, USA', 'Toronto, Canada', 'Vancouver, Canada',
  'Rio de Janeiro, Brazil', 'Buenos Aires, Argentina', 'Mexico City, Mexico', 'Other'
]

export const CreateTripPage: React.FC<CreateTripPageProps> = ({ onBack, currency = 'NGN' }) => {
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  
  // Form data
  const [goalType, setGoalType] = useState('')
  const [tripType, setTripType] = useState('')
  const [currentCountry, setCurrentCountry] = useState('')
  const [customCurrentCountry, setCustomCurrentCountry] = useState('')
  const [destination, setDestination] = useState('')
  const [customDestination, setCustomDestination] = useState('')
  const [targetDate, setTargetDate] = useState('')
  const [duration, setDuration] = useState('')
  const [targetAmount, setTargetAmount] = useState('')
  const [autoSaveAmount, setAutoSaveAmount] = useState('')
  const [autoSaveFrequency, setAutoSaveFrequency] = useState<'daily' | 'weekly' | 'monthly'>('monthly')
  const [selectedCurrency, setSelectedCurrency] = useState(currency)
  const [selectedTour, setSelectedTour] = useState<any>(null)
  const [destinationData, setDestinationData] = useState<any>(null)
  const [selectedActivities, setSelectedActivities] = useState<any[]>([])
  const [activitiesBudget, setActivitiesBudget] = useState(0)
  const [miscellaneousAmount, setMiscellaneousAmount] = useState('')

  const { createTrip } = useTrips()

  const getCurrencySymbol = (currencyCode: string) => {
    return currencies.find(c => c.code === currencyCode)?.symbol || '₦'
  }

  const formatAmount = (amount: number) => {
    return `${getCurrencySymbol(selectedCurrency)}${amount.toLocaleString()}`
  }

  const calculateSavingsPlan = () => {
    if (!targetAmount || !targetDate) return null

    const target = parseFloat(targetAmount)
    const today = new Date()
    const goalDate = new Date(targetDate)
    const daysUntilGoal = Math.ceil((goalDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
    
    if (daysUntilGoal <= 0) return null

    const dailyAmount = target / daysUntilGoal
    const weeklyAmount = target / (daysUntilGoal / 7)
    const monthlyAmount = target / (daysUntilGoal / 30)

    let willMeetTarget = true
    if (autoSaveAmount) {
      const autoAmount = parseFloat(autoSaveAmount)
      const totalSavings = autoSaveFrequency === 'daily' 
        ? autoAmount * daysUntilGoal
        : autoSaveFrequency === 'weekly'
        ? autoAmount * (daysUntilGoal / 7)
        : autoAmount * (daysUntilGoal / 30)
      
      willMeetTarget = totalSavings >= target
    }

    return {
      daysUntilGoal,
      dailyAmount,
      weeklyAmount,
      monthlyAmount,
      willMeetTarget
    }
  }

  const validateStep = (currentStep: number) => {
    const newErrors: Record<string, string> = {}

    if (currentStep === 1) {
      if (!goalType) newErrors.goalType = 'Please select a goal type'
      if (!tripType) newErrors.tripType = 'Please select a trip type'
    }

    if (currentStep === 2) {
      if (!currentCountry) newErrors.currentCountry = 'Current country is required'
      if (currentCountry === 'Other' && !customCurrentCountry.trim()) {
        newErrors.customCurrentCountry = 'Please specify your current country'
      }
      if (!destination) newErrors.destination = 'Destination is required'
      if (destination === 'Other' && !customDestination.trim()) {
        newErrors.customDestination = 'Please specify your destination'
      }
      if (!targetDate) newErrors.targetDate = 'Travel date is required'
      if (!duration) newErrors.duration = 'Duration is required'
      else if (parseInt(duration) < 1) newErrors.duration = 'Duration must be at least 1 day'
    }

    if (currentStep === 3) {
      if (goalType === 'agency' && !selectedTour) {
        newErrors.selectedTour = 'Please select a guided tour'
      } else if (goalType !== 'agency') {
        if (!targetAmount) newErrors.targetAmount = 'Target amount is required'
        else if (parseFloat(targetAmount) <= 0) newErrors.targetAmount = 'Target amount must be greater than 0'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async () => {
    if (!validateStep(4)) return

    setLoading(true)
    try {
      const finalDestination = destination === 'Other' ? customDestination : destination
      const finalCurrentCountry = currentCountry === 'Other' ? customCurrentCountry : currentCountry
      
      let tripData: any = {
        title: goalType === 'agency' && selectedTour 
          ? selectedTour.title 
          : `${finalDestination} Trip`,
        description: goalType === 'agency' && selectedTour
          ? selectedTour.description
          : `${tripType.charAt(0).toUpperCase() + tripType.slice(1)} trip to ${finalDestination}`,
        target_amount: goalType === 'agency' && selectedTour 
          ? selectedTour.price 
          : parseFloat(targetAmount),
        goal_type: goalType,
        category: finalDestination,
        target_date: targetDate,
        auto_save_amount: autoSaveAmount ? parseFloat(autoSaveAmount) : null,
        auto_save_frequency: autoSaveAmount ? autoSaveFrequency : null,
        selected_activities: selectedActivities
      }

      await createTrip(tripData)
      
      toast.success('Trip plan created successfully! 🎉')
      onBack()
    } catch (error) {
      console.error('Error creating trip:', error)
      toast.error('Failed to create trip plan')
    } finally {
      setLoading(false)
    }
  }

  const handleDestinationResearchComplete = (data: any) => {
    setDestinationData(data)
    if (goalType !== 'agency') {
      const baseAmount = data.estimatedTotal?.midRange || 0
      const miscAmount = parseFloat(miscellaneousAmount) || 0
      const totalWithActivities = baseAmount + activitiesBudget + miscAmount
      setTargetAmount(totalWithActivities.toString())
    }
  }

  const handleActivitySelect = (activity: any, isSelected: boolean) => {
    const activityCost = parseFloat(activity.cost) || 0
    
    if (isSelected) {
      setSelectedActivities(prev => [...prev, activity])
      setActivitiesBudget(prev => prev + activityCost)
    } else {
      setSelectedActivities(prev => prev.filter(a => a.id !== activity.id))
      setActivitiesBudget(prev => prev - activityCost)
    }
    
    // Update target amount with activities budget
    if (destinationData && goalType !== 'agency') {
      const baseAmount = destinationData.estimatedTotal?.midRange || 0
      const miscAmount = parseFloat(miscellaneousAmount) || 0
      const newActivitiesBudget = isSelected ? activitiesBudget + activityCost : activitiesBudget - activityCost
      const newTotal = baseAmount + newActivitiesBudget + miscAmount
      setTargetAmount(newTotal.toString())
    }
  }

  const handleMiscellaneousChange = (value: string) => {
    setMiscellaneousAmount(value)
    
    // Update target amount with miscellaneous
    if (destinationData && goalType !== 'agency') {
      const baseAmount = destinationData.estimatedTotal?.midRange || 0
      const miscAmount = parseFloat(value) || 0
      const newTotal = baseAmount + activitiesBudget + miscAmount
      setTargetAmount(newTotal.toString())
    }
  }

  const calculateTimeToTarget = () => {
    if (!targetAmount || !autoSaveAmount) return null

    const target = parseFloat(targetAmount)
    const autoAmount = parseFloat(autoSaveAmount)
    
    if (autoAmount <= 0) return null

    let timeToTarget = 0
    let timeUnit = ''

    switch (autoSaveFrequency) {
      case 'daily':
        timeToTarget = Math.ceil(target / autoAmount)
        timeUnit = timeToTarget === 1 ? 'day' : 'days'
        break
      case 'weekly':
        timeToTarget = Math.ceil(target / autoAmount)
        timeUnit = timeToTarget === 1 ? 'week' : 'weeks'
        break
      case 'monthly':
        timeToTarget = Math.ceil(target / autoAmount)
        timeUnit = timeToTarget === 1 ? 'month' : 'months'
        break
    }

    return { timeToTarget, timeUnit }
  }

  const savingsPlan = calculateSavingsPlan()
  const timeToTarget = calculateTimeToTarget()

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 lg:h-20">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={onBack}
                className="flex items-center gap-2"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Dashboard
              </Button>
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Plan Your Trip</h1>
              <p className="text-sm text-gray-600">Step {step} of 4</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex space-x-2">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className={`flex-1 h-2 rounded-full ${
                  i <= step ? 'bg-black' : 'bg-gray-200'
                }`}
              />
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              <Card>
                <CardContent className="p-6 sm:p-8">
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">What type of trip are you planning?</h2>
                  
                  {/* Goal Type Selection */}
                  <div className="mb-8">
                    <h3 className="text-lg font-semibold mb-4">Trip Goal Type</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {goalTypes.map((type) => (
                        <button
                          key={type.id}
                          onClick={() => {
                            // Check user type and goal type restrictions
                            const userType = user?.user_metadata?.user_type
                            
                            if (userType === 'agency' && type.id !== 'agency') {
                              toast.error('Agencies can only create guided tour trips')
                              return
                            }
                            
                            if (userType !== 'agency' && type.id === 'agency') {
                              toast.error('Guided tours are coming soon for travelers!')
                              return
                            }
                            
                            setGoalType(type.id)
                          }}
                          className={`p-4 rounded-lg border-2 transition-all text-left ${
                            goalType === type.id
                              ? 'border-black bg-gray-50'
                              : user?.user_metadata?.user_type === 'agency' && type.id !== 'agency'
                                ? 'border-gray-200 opacity-50 cursor-not-allowed'
                                : user?.user_metadata?.user_type !== 'agency' && type.id === 'agency'
                                  ? 'border-gray-200 opacity-50 cursor-not-allowed'
                                  : 'border-gray-200 hover:border-gray-300'
                          }`}
                          disabled={
                            (user?.user_metadata?.user_type === 'agency' && type.id !== 'agency') ||
                            (user?.user_metadata?.user_type !== 'agency' && type.id === 'agency')
                          }
                        >
                          <h4 className="font-semibold text-gray-900 mb-2">{type.label}</h4>
                          <p className="text-sm text-gray-600">{type.description}</p>
                          {user?.user_metadata?.user_type !== 'agency' && type.id === 'agency' && (
                            <div className="mt-2 text-xs text-orange-600 font-medium">Coming Soon</div>
                          )}
                        </button>
                      ))}
                    </div>
                    {errors.goalType && (
                      <p className="text-red-500 text-sm mt-2">{errors.goalType}</p>
                    )}
                  </div>

                  {/* Trip Type Selection */}
                  <div>
                    <h3 className="text-lg font-semibold mb-4">Trip Category</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {tripTypes.map((type) => {
                        const Icon = type.icon
                        return (
                          <button
                            key={type.id}
                            onClick={() => setTripType(type.id)}
                            className={`p-4 rounded-lg border-2 transition-all ${
                              tripType === type.id
                                ? 'border-black bg-gray-50'
                                : 'border-gray-200 hover:border-gray-300'
                            }`}
                          >
                            <div className={`w-8 h-8 rounded-full ${type.color} flex items-center justify-center mb-2 mx-auto`}>
                              <Icon className="w-4 h-4 text-white" />
                            </div>
                            <span className="text-sm font-medium">{type.label}</span>
                          </button>
                        )
                      })}
                    </div>
                    {errors.tripType && (
                      <p className="text-red-500 text-sm mt-2">{errors.tripType}</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              <Card>
                <CardContent className="p-6 sm:p-8">
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">Trip Details</h2>
                  
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="space-y-4 sm:space-y-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Current Country *
                        </label>
                        <SuggestiveDropdown
                          options={countries}
                          value={currentCountry}
                          onChange={setCurrentCountry}
                          placeholder="Search for your current country"
                          error={errors.currentCountry}
                        />
                        {currentCountry === 'Other' && (
                          <input
                            type="text"
                            value={customCurrentCountry}
                            onChange={(e) => setCustomCurrentCountry(e.target.value)}
                            className="mt-2 w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                            placeholder="Enter your current country"
                          />
                        )}
                        {errors.customCurrentCountry && (
                          <p className="text-red-500 text-xs mt-1">{errors.customCurrentCountry}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Destination *
                        </label>
                        <SuggestiveDropdown
                          options={destinations}
                          value={destination}
                          onChange={setDestination}
                          placeholder="Search for your destination"
                          error={errors.destination}
                        />
                        {destination === 'Other' && (
                          <input
                            type="text"
                            value={customDestination}
                            onChange={(e) => setCustomDestination(e.target.value)}
                            className="mt-2 w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                            placeholder="Enter your destination"
                          />
                        )}
                        {errors.customDestination && (
                          <p className="text-red-500 text-xs mt-1">{errors.customDestination}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Travel Date *
                        </label>
                        <div className="relative">
                          <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                          <input
                            type="date"
                            value={targetDate}
                            onChange={(e) => setTargetDate(e.target.value)}
                            min={new Date().toISOString().split('T')[0]}
                            className={`w-full pl-10 pr-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-black ${
                              errors.targetDate ? 'border-red-500' : 'border-gray-300'
                            }`}
                          />
                        </div>
                        {errors.targetDate && (
                          <p className="text-red-500 text-xs mt-1">{errors.targetDate}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Duration (days) *
                        </label>
                        <input
                          type="number"
                          value={duration}
                          onChange={(e) => setDuration(e.target.value)}
                          className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-black ${
                            errors.duration ? 'border-red-500' : 'border-gray-300'
                          }`}
                          placeholder="How many days?"
                          min="1"
                        />
                        {errors.duration && (
                          <p className="text-red-500 text-xs mt-1">{errors.duration}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Currency
                        </label>
                        <select
                          value={selectedCurrency}
                          onChange={(e) => setSelectedCurrency(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                        >
                          {currencies.map((curr) => (
                            <option key={curr.code} value={curr.code}>
                              {curr.symbol} {curr.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Destination Research */}
                    {currentCountry && destination && destination !== 'Other' && (
                      <div className="mt-6 lg:mt-0">
                        <DestinationResearch
                          destination={destination === 'Other' ? customDestination : destination}
                          currentCountry={currentCountry === 'Other' ? customCurrentCountry : currentCountry}
                          travelDate={targetDate}
                          duration={parseInt(duration) || 7}
                          onBudgetCalculated={handleDestinationResearchComplete}
                          currency={selectedCurrency}
                        />
                      </div>
                    )}
                    
                    {/* Trip Itinerary for Activity Selection */}
                    {currentCountry && destination && targetDate && duration && (
                      <div className="mt-6 col-span-1 lg:col-span-2">
                        <h4 className="text-lg font-semibold mb-4">Plan Your Itinerary & Activities</h4>
                        <p className="text-gray-600 mb-4 text-sm sm:text-base">
                          Explore your itinerary and select activities you'd like to include in your trip budget.
                        </p>
                        <TripItinerary
                          trip={{
                            id: 'temp',
                            user_id: 'temp',
                            title: `${destination} Trip`,
                            description: '',
                            target_amount: parseFloat(targetAmount) || 0,
                            current_amount: 0,
                            goal_type: goalType as any,
                            category: destination === 'Other' ? customDestination : destination,
                            target_date: targetDate,
                            status: 'active',
                            auto_save_amount: null,
                            auto_save_frequency: null,
                            created_at: new Date().toISOString(),
                            updated_at: new Date().toISOString()
                          }}
                          currency={selectedCurrency}
                          onActivitySelect={handleActivitySelect}
                          isPlanning={true}
                          selectedActivities={selectedActivities}
                          showItineraryAndActivities={true}
                        />
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              <Card>
                <CardContent className="p-6 sm:p-8">
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">
                    {goalType === 'agency' ? 'Select Guided Tour' : 'Budget & Savings Plan'}
                  </h2>
                  
                  {goalType === 'agency' ? (
                    <GuidedTourSearch
                      searchQuery={destination === 'Other' ? customDestination : destination}
                      onTourSelect={setSelectedTour}
                      selectedTour={selectedTour}
                    />
                  ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        {savingsPlan && (
                          <div className="bg-gray-50 p-4 rounded-lg">
                            <h4 className="font-medium text-gray-900 mb-2">Suggested Savings Plan</h4>
                            <div className="space-y-2 text-sm">
                              <div className="flex justify-between">
                                <span className="text-gray-600">Days until trip:</span>
                                <span className="font-medium">{savingsPlan.daysUntilGoal}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-600">Save daily:</span>
                                <span className="font-medium">{formatAmount(savingsPlan.dailyAmount)}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-600">Save weekly:</span>
                                <span className="font-medium">{formatAmount(savingsPlan.weeklyAmount)}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-600">Save monthly:</span>
                                <span className="font-medium">{formatAmount(savingsPlan.monthlyAmount)}</span>
                              </div>
                            </div>
                            
                            {autoSaveAmount && (
                              <div className="mt-3 p-3 rounded-lg bg-white border border-black">
                                <div className={`flex items-center gap-2 ${
                                  savingsPlan.willMeetTarget ? 'text-green-600' : 'text-red-600'
                                }`}>
                                  {savingsPlan.willMeetTarget ? (
                                    <>✅ You'll reach your goal in time!</>
                                  ) : (
                                    <>⚠️ You might not reach your goal in time</>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Target Amount *
                          </label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                              {getCurrencySymbol(selectedCurrency)}
                            </span>
                            <input
                              type="number"
                              value={targetAmount}
                              onChange={(e) => setTargetAmount(e.target.value)}
                              className={`w-full pl-8 pr-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-black ${
                                errors.targetAmount ? 'border-red-500' : 'border-gray-300'
                              }`}
                              placeholder="0.00"
                              min="0"
                            />
                          </div>
                          {errors.targetAmount && (
                            <p className="text-red-500 text-xs mt-1">{errors.targetAmount}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Auto-save Amount
                          </label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                              {getCurrencySymbol(selectedCurrency)}
                            </span>
                            <input
                              type="number"
                              value={autoSaveAmount}
                              onChange={(e) => setAutoSaveAmount(e.target.value)}
                              className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                              placeholder="0.00"
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                              {getCurrencySymbol(selectedCurrency)}
                            </span>
                            <input
                              type="number"
                              value={miscellaneousAmount}
                              onChange={(e) => handleMiscellaneousChange(e.target.value)}
                              className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                              placeholder="0.00"
                              min="0"
                            />
                          </div>
                          <p className="text-xs text-gray-500 mt-1">
                            Add extra budget for shopping, emergencies, or unexpected expenses
                          </p>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Auto-save Frequency
                          </label>
                    </div>
                    
                    <div className="mt-6 pt-4 border-t border-gray-200">
                      <h5 className="font-medium text-gray-900 mb-3">Budget Breakdown</h5>
                      <div className="space-y-2 text-sm">
                            value={autoSaveFrequency}
                            onChange={(e) => setAutoSaveFrequency(e.target.value as 'daily' | 'weekly' | 'monthly')}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                          >
                            <option value="daily">Daily</option>
                            <option value="weekly">Weekly</option>
                            <option value="monthly">Monthly</option>
                          </select>
                        </div>

                        {timeToTarget && (
                          <div className="mt-4 p-3 bg-green-50 rounded-lg border border-green-200">
                            <p className="text-green-800 text-sm">
                              💡 At {formatAmount(parseFloat(autoSaveAmount))} per {autoSaveFrequency.slice(0, -2)}, 
                              you'll reach your goal in <strong>{timeToTarget.timeToTarget} {timeToTarget.timeUnit}</strong>
                            </p>
                          </div>
                        )}
                        <div className="flex justify-between pt-2 border-t border-gray-200">
                          <span className="text-gray-900 font-semibold">Total Target Amount:</span>
                          <span className="font-bold text-lg text-purple-600">
                            {goalType === 'agency' && selectedTour 
                              ? formatAmount(selectedTour.price)
                              : formatAmount(parseFloat(targetAmount || '0'))
                            }
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {errors.selectedTour && (
                    <p className="text-red-500 text-sm mt-4">{errors.selectedTour}</p>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}

          {step === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              <Card>
                <CardContent className="p-6 sm:p-8">
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">Review & Confirm</h2>
                  
                  <div className="space-y-6">
                    <div className="bg-gray-50 p-6 rounded-lg">
                      <h4 className="font-medium text-gray-900 mb-4">Trip Summary</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span className="text-gray-600">Goal Type:</span>
                            <span className="font-medium">{goalTypes.find(g => g.id === goalType)?.label}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Trip Type:</span>
                            <span className="font-medium">{tripTypes.find(t => t.id === tripType)?.label}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">From:</span>
                            <span className="font-medium">{currentCountry === 'Other' ? customCurrentCountry : currentCountry}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Destination:</span>
                            <span className="font-medium">{destination === 'Other' ? customDestination : destination}</span>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span className="text-gray-600">Travel Date:</span>
                            <span className="font-medium">{new Date(targetDate).toLocaleDateString()}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Duration:</span>
                            <span className="font-medium">{duration} days</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Target Amount:</span>
                            <span className="font-medium">
                              {goalType === 'agency' && selectedTour 
                                ? formatAmount(selectedTour.price)
                                : formatAmount(parseFloat(targetAmount || '0'))
                              }
                            </span>
                          </div>
                          {selectedActivities.length > 0 && (
                            <div className="flex justify-between">
                              <span className="text-gray-600">Selected Activities:</span>
                              <span className="font-medium">{selectedActivities.length} activities</span>
                            </div>
                          )}
                          {parseFloat(miscellaneousAmount) > 0 && (
                            <div className="flex justify-between">
                              <span className="text-gray-600">Miscellaneous:</span>
                              <span className="font-medium">{formatAmount(parseFloat(miscellaneousAmount))}</span>
                            </div>
                          )}
                          {autoSaveAmount && (
                            <div className="flex justify-between">
                              <span className="text-gray-600">Auto-save Plan:</span>
                              <span className="font-medium">
                                {formatAmount(parseFloat(autoSaveAmount))} {autoSaveFrequency}
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="grid grid-cols-1 gap-4 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-600">Base Trip Cost:</span>
                            <span className="font-medium">
                              {destinationData ? formatAmount(destinationData.estimatedTotal?.midRange || 0) : 'Calculating...'}
                            </span>
                          </div>
                          {activitiesBudget > 0 && (
                            <div className="flex justify-between">
                              <span className="text-gray-600">Activities Budget:</span>
                              <span className="font-medium">{formatAmount(activitiesBudget)}</span>
                            </div>
                          )}
                          {parseFloat(miscellaneousAmount) > 0 && (
                            <div className="flex justify-between">
                              <span className="text-gray-600">Miscellaneous:</span>
                              <span className="font-medium">{formatAmount(parseFloat(miscellaneousAmount))}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {goalType === 'agency' && selectedTour && (
                      <div className="bg-blue-50 p-6 rounded-lg">
                        <h4 className="font-medium text-blue-900 mb-4">Selected Tour Details</h4>
                        <div className="text-sm text-blue-800">
                          <p className="font-medium mb-2">{selectedTour.title}</p>
                          <p className="mb-3">{selectedTour.description}</p>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <span className="text-blue-600">Duration:</span>
                              <span className="ml-2 font-medium">{selectedTour.duration} days</span>
                            </div>
                            <div>
                              <span className="text-blue-600">Group Size:</span>
                              <span className="ml-2 font-medium">{selectedTour.groupSize}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Navigation Buttons */}
        <div className="flex justify-between mt-8">
          <Button
            variant="outline"
            onClick={step === 1 ? onBack : () => setStep(step - 1)}
            className="border-gray-300 text-gray-700 hover:bg-gray-50"
          >
            {step === 1 ? 'Cancel' : 'Back'}
          </Button>

          <Button
            onClick={step === 4 ? handleSubmit : () => {
              if (validateStep(step)) {
                setStep(step + 1)
              }
            }}
            isLoading={loading}
            className="bg-black hover:bg-gray-800 text-white"
          >
            {step === 4 ? 'Create Trip Plan' : 'Continue'}
          </Button>
        </div>
      </main>
    </div>
  )
}