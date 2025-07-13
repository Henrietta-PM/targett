import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, ArrowRight, MapPin, Calendar, DollarSign, Users, Plane, Globe, Clock, AlertTriangle, Lightbulb } from 'lucide-react'
import { Card, CardContent, CardHeader } from '../ui/Card'
import { Button } from '../ui/Button'
import { TripItinerary } from './TripItinerary'
import { useAuth } from '../../hooks/useAuth'
import { supabase } from '../../lib/supabase'

interface CreateTripPageProps {
  onBack: () => void
  currency: string
}

const currencies = [
  { code: 'NGN', symbol: '₦', name: 'Nigerian Naira' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen' },
  { code: 'CNY', symbol: '¥', name: 'Chinese Yuan' },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'ZAR', symbol: 'R', name: 'South African Rand' }
]

const countries = [
  'Nigeria', 'United States', 'United Kingdom', 'Canada', 'Australia', 'Germany', 'France', 'Italy', 'Spain', 'Netherlands',
  'Switzerland', 'Austria', 'Belgium', 'Sweden', 'Norway', 'Denmark', 'Finland', 'Japan', 'South Korea', 'China',
  'India', 'Thailand', 'Singapore', 'Malaysia', 'Indonesia', 'Philippines', 'Vietnam', 'Brazil', 'Argentina', 'Chile',
  'Mexico', 'South Africa', 'Egypt', 'Morocco', 'Kenya', 'Ghana', 'UAE', 'Saudi Arabia', 'Turkey', 'Greece', 'Other'
]

const destinations = [
  'Lagos', 'Abuja', 'New York', 'London', 'Paris', 'Tokyo', 'Dubai', 'Sydney', 'Toronto', 'Berlin',
  'Rome', 'Barcelona', 'Amsterdam', 'Zurich', 'Vienna', 'Stockholm', 'Copenhagen', 'Seoul', 'Bangkok', 'Singapore',
  'Kuala Lumpur', 'Jakarta', 'Manila', 'Ho Chi Minh City', 'São Paulo', 'Buenos Aires', 'Santiago', 'Mexico City',
  'Cape Town', 'Cairo', 'Marrakech', 'Nairobi', 'Accra', 'Istanbul', 'Athens', 'Mumbai', 'Delhi', 'Other'
]

export function CreateTripPage({ onBack, currency }: CreateTripPageProps) {
  const { user } = useAuth()
  const [currentStep, setCurrentStep] = useState(1)
  const [isLoading, setIsLoading] = useState(false)

  // Step 1: Basic Info
  const [tripTitle, setTripTitle] = useState('')
  const [destination, setDestination] = useState('')
  const [customDestination, setCustomDestination] = useState('')
  const [targetDate, setTargetDate] = useState('')
  const [tripType, setTripType] = useState<'solo' | 'group' | 'agency'>('solo')
  const [groupSize, setGroupSize] = useState(2)

  // Step 2: Trip Details
  const [currentCountry, setCurrentCountry] = useState('')
  const [customCurrentCountry, setCustomCurrentCountry] = useState('')
  const [destinationCountry, setDestinationCountry] = useState('')
  const [customDestinationCountry, setCustomDestinationCountry] = useState('')
  const [selectedActivities, setSelectedActivities] = useState<any[]>([])
  const [activitiesTotal, setActivitiesTotal] = useState(0)

  // Step 3: Budget Planning
  const [flightCost, setFlightCost] = useState('')
  const [accommodationCost, setAccommodationCost] = useState('')
  const [visaCost, setVisaCost] = useState('')
  const [miscellaneousAmount, setMiscellaneousAmount] = useState('')

  // Step 4: Auto-save Settings
  const [autoSaveAmount, setAutoSaveAmount] = useState('')
  const [autoSaveFrequency, setAutoSaveFrequency] = useState<'daily' | 'weekly' | 'monthly'>('monthly')

  // Save form state to localStorage
  useEffect(() => {
    const formState = {
      currentStep,
      tripTitle,
      destination,
      customDestination,
      targetDate,
      tripType,
      groupSize,
      currentCountry,
      customCurrentCountry,
      destinationCountry,
      customDestinationCountry,
      selectedActivities,
      activitiesTotal,
      flightCost,
      accommodationCost,
      visaCost,
      miscellaneousAmount,
      autoSaveAmount,
      autoSaveFrequency
    }
    localStorage.setItem('tripFormState', JSON.stringify(formState))
  }, [currentStep, tripTitle, destination, customDestination, targetDate, tripType, groupSize, currentCountry, customCurrentCountry, destinationCountry, customDestinationCountry, selectedActivities, activitiesTotal, flightCost, accommodationCost, visaCost, miscellaneousAmount, autoSaveAmount, autoSaveFrequency])

  // Load form state from localStorage on mount
  useEffect(() => {
    const savedState = localStorage.getItem('tripFormState')
    if (savedState) {
      const state = JSON.parse(savedState)
      setCurrentStep(state.currentStep || 1)
      setTripTitle(state.tripTitle || '')
      setDestination(state.destination || '')
      setCustomDestination(state.customDestination || '')
      setTargetDate(state.targetDate || '')
      setTripType(state.tripType || 'solo')
      setGroupSize(state.groupSize || 2)
      setCurrentCountry(state.currentCountry || '')
      setCustomCurrentCountry(state.customCurrentCountry || '')
      setDestinationCountry(state.destinationCountry || '')
      setCustomDestinationCountry(state.customDestinationCountry || '')
      setSelectedActivities(state.selectedActivities || [])
      setActivitiesTotal(state.activitiesTotal || 0)
      setFlightCost(state.flightCost || '')
      setAccommodationCost(state.accommodationCost || '')
      setVisaCost(state.visaCost || '')
      setMiscellaneousAmount(state.miscellaneousAmount || '')
      setAutoSaveAmount(state.autoSaveAmount || '')
      setAutoSaveFrequency(state.autoSaveFrequency || 'monthly')
    }
  }, [])

  const getCurrencySymbol = (currencyCode: string) => {
    return currencies.find(c => c.code === currencyCode)?.symbol || '₦'
  }

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount)
  }

  const calculateTargetAmount = () => {
    const flight = parseFloat(flightCost) || 0
    const accommodation = parseFloat(accommodationCost) || 0
    const visa = parseFloat(visaCost) || 0
    const misc = parseFloat(miscellaneousAmount) || 0
    return flight + accommodation + visa + misc + activitiesTotal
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

    switch (autoSaveFrequency) {
      case 'daily':
        periodsToTarget = Math.ceil(targetAmount / autoSave)
        timeUnit = periodsToTarget === 1 ? 'day' : 'days'
        break
      case 'weekly':
        periodsToTarget = Math.ceil(targetAmount / autoSave)
        timeUnit = periodsToTarget === 1 ? 'week' : 'weeks'
        break
      case 'monthly':
        periodsToTarget = Math.ceil(targetAmount / autoSave)
        timeUnit = periodsToTarget === 1 ? 'month' : 'months'
        break
    }

    // Check if goal is achievable by target date
    let daysNeeded = 0
    switch (autoSaveFrequency) {
      case 'daily':
        daysNeeded = periodsToTarget
        break
      case 'weekly':
        daysNeeded = periodsToTarget * 7
        break
      case 'monthly':
        daysNeeded = periodsToTarget * 30
        break
    }

    const willMeetTarget = daysNeeded <= daysToTarget
    
    return {
      timeToTarget: periodsToTarget,
      timeUnit,
      willMeetTarget,
      daysToTarget
    }
  }

  const handleMiscellaneousChange = (value: string) => {
    setMiscellaneousAmount(value)
  }

  const handleNext = () => {
    if (currentStep < 4) {
      setCurrentStep(currentStep + 1)
    }
  }

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
    }
  }

  const handleSubmit = async () => {
    if (!user) return

    setIsLoading(true)
    try {
      const targetAmount = calculateTargetAmount()
      
      // Clear saved form state on successful submission
      localStorage.removeItem('tripFormState')
      
      // Navigate back to dashboard
      onBack()
    } catch (error) {
      console.error('Error creating trip:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const isStepValid = () => {
    switch (currentStep) {
      case 1:
        return tripTitle.trim() && (destination !== 'Other' ? destination : customDestination.trim())
      case 2:
        return (currentCountry !== 'Other' ? currentCountry : customCurrentCountry.trim()) && 
               (destinationCountry !== 'Other' ? destinationCountry : customDestinationCountry.trim())
      case 3:
        return flightCost && accommodationCost && visaCost && miscellaneousAmount
      case 4:
        return autoSaveAmount && autoSaveFrequency
      default:
        return false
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
            className="space-y-4 sm:space-y-6"
          >
            <Card>
              <CardHeader>
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <MapPin className="w-4 w-4 sm:w-5 sm:h-5" />
                  Basic Trip Information
                </h3>
              </CardHeader>
              <CardContent className="space-y-4 sm:space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                      Trip Title
                    </label>
                    <input
                      type="text"
                      value={tripTitle}
                      onChange={(e) => setTripTitle(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black text-sm"
                      placeholder="e.g., Summer Vacation to Paris"
                    />
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                      Destination
                    </label>
                    <select
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black text-sm"
                    >
                      <option value="">Select destination</option>
                      {destinations.map((dest) => (
                        <option key={dest} value={dest}>{dest}</option>
                      ))}
                    </select>
                    {destination === 'Other' && (
                      <input
                        type="text"
                        value={customDestination}
                        onChange={(e) => setCustomDestination(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black mt-2 text-sm"
                        placeholder="Enter custom destination"
                      />
                    )}
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                      Target Date
                    </label>
                    <input
                      type="date"
                      value={targetDate}
                      onChange={(e) => setTargetDate(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black text-sm"
                      min={new Date().toISOString().split('T')[0]}
                    />
                  </div>

                  <div></div>
                </div>

                <div>
                  <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-3">
                    Trip Type
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
                    <div
                      onClick={() => setTripType('solo')}
                      className={`p-3 sm:p-4 border-2 rounded-lg cursor-pointer transition-all ${
                        tripType === 'solo'
                          ? 'border-black bg-black text-white'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 sm:gap-3">
                        <Users className="w-4 h-4 sm:w-5 sm:h-5" />
                        <div>
                          <h3 className="font-medium text-sm sm:text-base">Solo Trip</h3>
                          <p className="text-xs sm:text-sm opacity-75">Plan your personal adventure</p>
                        </div>
                      </div>
                    </div>

                    <div
                      onClick={() => setTripType('group')}
                      className={`p-3 sm:p-4 border-2 rounded-lg cursor-pointer transition-all ${
                        tripType === 'group'
                          ? 'border-black bg-black text-white'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 sm:gap-3">
                        <Users className="w-4 h-4 sm:w-5 sm:h-5" />
                        <div>
                          <h3 className="font-medium text-sm sm:text-base">Group Trip</h3>
                          <p className="text-xs sm:text-sm opacity-75">Save together with friends</p>
                        </div>
                      </div>
                    </div>

                    <div
                      className={`p-3 sm:p-4 border-2 rounded-lg transition-all relative ${
                        user?.user_metadata?.user_type === 'agency'
                          ? 'border-gray-200 hover:border-gray-300 cursor-pointer'
                          : 'border-gray-100 bg-gray-50 cursor-not-allowed'
                      }`}
                      onClick={() => {
                        if (user?.user_metadata?.user_type === 'agency') {
                          setTripType('agency')
                        }
                      }}
                    >
                      <div className="flex items-center gap-2 sm:gap-3">
                        <Plane className="w-4 h-4 sm:w-5 sm:h-5" />
                        <div>
                          <h3 className="font-medium text-sm sm:text-base">Guided Tour</h3>
                          <p className="text-xs sm:text-sm opacity-75">
                            {user?.user_metadata?.user_type === 'agency' 
                              ? 'Create guided tour packages'
                              : 'Coming Soon'
                            }
                          </p>
                        </div>
                      </div>
                      {user?.user_metadata?.user_type !== 'agency' && (
                        <div className="absolute inset-0 bg-gray-100 bg-opacity-50 rounded-lg flex items-center justify-center">
                          <span className="bg-gray-600 text-white px-2 py-1 rounded text-xs sm:text-sm">
                            Coming Soon
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {tripType === 'group' && (
                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                      Group Size
                    </label>
                    <input
                      type="number"
                      value={groupSize}
                      onChange={(e) => setGroupSize(parseInt(e.target.value) || 2)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black text-sm"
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
            className="space-y-4 sm:space-y-6"
          >
            <Card>
              <CardHeader>
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <Globe className="w-4 h-4 sm:w-5 sm:h-5" />
                  Trip Details
                </h3>
              </CardHeader>
              <CardContent className="space-y-4 sm:space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                      Current Country
                    </label>
                    <select
                      value={currentCountry}
                      onChange={(e) => setCurrentCountry(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black text-sm"
                    >
                      <option value="">Select current country</option>
                      {countries.map((country) => (
                        <option key={country} value={country}>{country}</option>
                      ))}
                    </select>
                    {currentCountry === 'Other' && (
                      <input
                        type="text"
                        value={customCurrentCountry}
                        onChange={(e) => setCustomCurrentCountry(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black mt-2 text-sm"
                        placeholder="Enter current country"
                      />
                    )}
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                      Destination Country
                    </label>
                    <select
                      value={destinationCountry}
                      onChange={(e) => setDestinationCountry(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black text-sm"
                    >
                      <option value="">Select destination country</option>
                      {countries.map((country) => (
                        <option key={country} value={country}>{country}</option>
                      ))}
                    </select>
                    {destinationCountry === 'Other' && (
                      <input
                        type="text"
                        value={customDestinationCountry}
                        onChange={(e) => setCustomDestinationCountry(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black mt-2 text-sm"
                        placeholder="Enter destination country"
                      />
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-3 sm:mb-4">Plan Your Activities</h3>
                  <TripItinerary
                    trip={{
                      id: 'temp',
                      user_id: user?.id || '',
                      title: tripTitle,
                      description: '',
                      target_amount: 0,
                      current_amount: 0,
                      goal_type: tripType,
                      category: destination === 'Other' ? customDestination : destination,
                      target_date: targetDate,
                      status: 'active',
                      auto_save_amount: null,
                      auto_save_frequency: null,
                      created_at: '',
                      updated_at: '',
                      selected_activities: null
                    }}
                    onActivitySelect={(activity, isSelected) => {
                      if (isSelected) {
                        setSelectedActivities(prev => [...prev, activity])
                        setActivitiesTotal(prev => prev + (activity.price || 0))
                      } else {
                        setSelectedActivities(prev => prev.filter(a => a.name !== activity.name))
                        setActivitiesTotal(prev => prev - (activity.price || 0))
                      }
                    }}
                    currency={currency}
                    isPlanning={true}
                    selectedActivities={selectedActivities}
                  />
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
            className="space-y-4 sm:space-y-6"
          >
            <Card>
              <CardHeader>
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <DollarSign className="w-4 h-4 sm:w-5 sm:h-5" />
                  Budget Planning
                </h3>
              </CardHeader>
              <CardContent className="space-y-4 sm:space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                      Flight Cost
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm">
                        {getCurrencySymbol(currency)}
                      </span>
                      <input
                        type="number"
                        value={flightCost}
                        onChange={(e) => setFlightCost(e.target.value)}
                        className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black text-sm"
                        placeholder="0.00"
                        min="0"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                      Accommodation Cost
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm">
                        {getCurrencySymbol(currency)}
                      </span>
                      <input
                        type="number"
                        value={accommodationCost}
                        onChange={(e) => setAccommodationCost(e.target.value)}
                        className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black text-sm"
                        placeholder="0.00"
                        min="0"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                      Visa Cost
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm">
                        {getCurrencySymbol(currency)}
                      </span>
                      <input
                        type="number"
                        value={visaCost}
                        onChange={(e) => setVisaCost(e.target.value)}
                        className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black text-sm"
                        placeholder="0.00"
                        min="0"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                      Miscellaneous Amount
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm">
                        {getCurrencySymbol(currency)}
                      </span>
                      <input
                        type="number"
                        value={miscellaneousAmount}
                        onChange={(e) => handleMiscellaneousChange(e.target.value)}
                        className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black text-sm"
                        placeholder="0.00"
                        min="0"
                      />
                    </div>
                    <p className="text-xs sm:text-sm text-gray-500 mt-1">
                      Add extra budget for shopping, emergencies, or unexpected expenses
                    </p>
                  </div>
                </div>

                {activitiesTotal > 0 && (
                  <div className="p-3 sm:p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <h4 className="font-medium text-blue-900 mb-2 text-sm sm:text-base">Selected Activities</h4>
                    <p className="text-blue-800 text-sm">
                      Activities Total: {getCurrencySymbol(currency)}{formatAmount(activitiesTotal)}
                    </p>
                  </div>
                )}

                <div className="p-3 sm:p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <h4 className="font-medium text-gray-900 mb-2 text-sm sm:text-base">Budget Summary</h4>
                  <div className="space-y-2 text-xs sm:text-sm">
                    <div className="flex justify-between">
                      <span>Flight:</span>
                      <span>{getCurrencySymbol(currency)}{formatAmount(parseFloat(flightCost) || 0)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Accommodation:</span>
                      <span>{getCurrencySymbol(currency)}{formatAmount(parseFloat(accommodationCost) || 0)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Visa:</span>
                      <span>{getCurrencySymbol(currency)}{formatAmount(parseFloat(visaCost) || 0)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Activities:</span>
                      <span>{getCurrencySymbol(currency)}{formatAmount(activitiesTotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Miscellaneous:</span>
                      <span>{getCurrencySymbol(currency)}{formatAmount(parseFloat(miscellaneousAmount) || 0)}</span>
                    </div>
                    <div className="border-t pt-2 flex justify-between font-medium">
                      <span>Total Target:</span>
                      <span>{getCurrencySymbol(currency)}{formatAmount(calculateTargetAmount())}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )

      case 4:
        return (
          <motion.div
            key="step4"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-4 sm:space-y-6"
          >
            <Card>
              <CardHeader>
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
                  Auto-save Settings
                </h3>
              </CardHeader>
              <CardContent className="space-y-4 sm:space-y-6">
                <div className="p-3 sm:p-4 bg-blue-50 rounded-lg border border-blue-200 mb-4 sm:mb-6">
                  <h4 className="font-medium text-blue-900 mb-2 text-sm sm:text-base">Complete Budget Breakdown</h4>
                  <div className="space-y-2 text-xs sm:text-sm text-blue-800">
                    <div className="flex justify-between">
                      <span>Flight Cost:</span>
                      <span>{getCurrencySymbol(currency)}{formatAmount(parseFloat(flightCost) || 0)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Accommodation:</span>
                      <span>{getCurrencySymbol(currency)}{formatAmount(parseFloat(accommodationCost) || 0)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Visa Cost:</span>
                      <span>{getCurrencySymbol(currency)}{formatAmount(parseFloat(visaCost) || 0)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Selected Activities:</span>
                      <span>{getCurrencySymbol(currency)}{formatAmount(activitiesTotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Miscellaneous:</span>
                      <span>{getCurrencySymbol(currency)}{formatAmount(parseFloat(miscellaneousAmount) || 0)}</span>
                    </div>
                    <div className="border-t pt-2 flex justify-between font-bold text-blue-900">
                      <span>Total Savings Target:</span>
                      <span>{getCurrencySymbol(currency)}{formatAmount(calculateTargetAmount())}</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                      Auto-save Amount
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm">
                        {getCurrencySymbol(currency)}
                      </span>
                      <input
                        type="number"
                        value={autoSaveAmount}
                        onChange={(e) => setAutoSaveAmount(e.target.value)}
                        className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black text-sm"
                        placeholder="0.00"
                        min="0"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                      Auto-save Frequency
                    </label>
                    <select
                      value={autoSaveFrequency}
                      onChange={(e) => setAutoSaveFrequency(e.target.value as 'daily' | 'weekly' | 'monthly')}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black text-sm"
                    >
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                    </select>
                  </div>
                </div>

                {timeToTargetInfo && (
                  <div className="space-y-3">
                    <div className={`p-3 rounded-lg border ${timeToTargetInfo.willMeetTarget ? 'bg-green-50 border-green-200' : 'bg-orange-50 border-orange-200'}`}>
                      <div className="space-y-2">
                        <div className="flex items-start gap-2">
                          <Lightbulb className={`w-4 h-4 mt-0.5 ${timeToTargetInfo.willMeetTarget ? 'text-green-600' : 'text-orange-600'}`} />
                          <p className={`text-sm ${timeToTargetInfo.willMeetTarget ? 'text-green-800' : 'text-orange-800'}`}>
                            💡 At {getCurrencySymbol(currency)}{formatAmount(parseFloat(autoSaveAmount))} per {autoSaveFrequency.slice(0, -2)}, 
                            you'll reach your goal in <strong>{timeToTargetInfo.timeToTarget} {timeToTargetInfo.timeUnit}</strong>
                          </p>
                        </div>
                        {!timeToTargetInfo.willMeetTarget && (
                          <div className="flex items-start gap-2">
                            <AlertTriangle className="w-4 h-4 text-orange-600 mt-0.5" />
                            <p className="text-orange-800 text-sm">
                              ⚠️ You might not reach your goal in time
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )

      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-4 py-4">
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
              {[1, 2, 3, 4].map((step) => (
                <div
                  key={step}
                  className={`w-6 h-6 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs sm:text-sm font-medium ${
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
              Step {currentStep} of 4
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-6 sm:py-8 pb-20 sm:pb-24">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">
            {currentStep === 1 && 'Basic Information'}
            {currentStep === 2 && 'Trip Details'}
            {currentStep === 3 && 'Budget Planning'}
            {currentStep === 4 && 'Auto-save Settings'}
          </h1>
          <p className="text-sm sm:text-base text-gray-600">
            {currentStep === 1 && 'Tell us about your trip destination and preferences'}
            {currentStep === 2 && 'Plan your activities and travel details'}
            {currentStep === 3 && 'Set up your budget for different trip components'}
            {currentStep === 4 && 'Configure your automatic savings plan'}
          </p>
        </div>

        <AnimatePresence mode="wait">
          {renderStepContent()}
        </AnimatePresence>
      </main>

      {/* Fixed Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Button
            variant="outline"
            onClick={handleBack}
            disabled={currentStep === 1}
            className="flex items-center gap-2 text-sm px-3 py-2"
          >
            <ArrowLeft className="w-3 w-3 sm:w-4 sm:h-4" />
            <span className="hidden sm:inline">Back</span>
          </Button>

          {currentStep < 4 ? (
            <Button
              onClick={handleNext}
              disabled={!isStepValid()}
              className="flex items-center gap-2 bg-black hover:bg-gray-800 text-sm px-3 py-2"
            >
              <span className="hidden sm:inline">Continue</span>
              <span className="sm:hidden">Next</span>
              <ArrowRight className="w-3 w-3 sm:w-4 sm:h-4" />
            </Button>
          ) : (
            <Button
              onClick={handleSubmit}
              disabled={!isStepValid() || isLoading}
              className="flex items-center gap-2 bg-black hover:bg-gray-800 text-sm px-3 py-2"
            >
              {isLoading ? 'Creating...' : 'Create'}
              <ArrowRight className="w-3 w-3 sm:w-4 sm:h-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}