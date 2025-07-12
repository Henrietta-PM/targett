import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, ArrowRight, MapPin, Calendar, DollarSign, Users, Plane, Globe, Clock, AlertTriangle, Lightbulb } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card'
import { Button } from '../ui/Button'
import { TripItinerary } from './TripItinerary'
import { useAuth } from '../../hooks/useAuth'
import { supabase } from '../../lib/supabase'

interface CreateTripPageProps {
  onClose: () => void
  onTripCreated: () => void
}

interface TimeToTarget {
  timeToTarget: number
  timeUnit: string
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

export function CreateTripPage({ onClose, onTripCreated }: CreateTripPageProps) {
  const { user } = useAuth()
  const [currentStep, setCurrentStep] = useState(1)
  const [isLoading, setIsLoading] = useState(false)

  // Step 1: Basic Info
  const [tripTitle, setTripTitle] = useState('')
  const [destination, setDestination] = useState('')
  const [customDestination, setCustomDestination] = useState('')
  const [targetDate, setTargetDate] = useState('')
  const [selectedCurrency, setSelectedCurrency] = useState('NGN')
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
  const [timeToTarget, setTimeToTarget] = useState<TimeToTarget | null>(null)
  const [goalWarning, setGoalWarning] = useState('')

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

    if (!autoSave || !targetAmount || !targetDate) {
      setTimeToTarget(null)
      setGoalWarning('')
      return
    }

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

    setTimeToTarget({ timeToTarget: periodsToTarget, timeUnit })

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

    if (daysNeeded > daysToTarget) {
      setGoalWarning('You might not reach your goal in time')
    } else {
      setGoalWarning('')
    }
  }

  useEffect(() => {
    calculateTimeToTarget()
  }, [autoSaveAmount, autoSaveFrequency, flightCost, accommodationCost, visaCost, miscellaneousAmount, activitiesTotal, targetDate])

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
      
      const { data: goal, error: goalError } = await supabase
        .from('goals')
        .insert({
          user_id: user.id,
          title: tripTitle,
          description: `Trip to ${destination === 'Other' ? customDestination : destination}`,
          target_amount: targetAmount,
          goal_type: tripType,
          category: 'Travel',
          target_date: targetDate || null,
          auto_save_amount: parseFloat(autoSaveAmount) || null,
          auto_save_frequency: autoSaveFrequency,
          selected_activities: selectedActivities
        })
        .select()
        .single()

      if (goalError) throw goalError

      // If it's a group trip, add the creator as owner
      if (tripType === 'group' && goal) {
        const { error: memberError } = await supabase
          .from('group_members')
          .insert({
            goal_id: goal.id,
            user_id: user.id,
            role: 'owner'
          })

        if (memberError) throw memberError
      }

      onTripCreated()
      onClose()
    } catch (error) {
      console.error('Error creating trip:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const isStepValid = () => {
    switch (currentStep) {
      case 1:
        return tripTitle.trim() && (destination !== 'Other' ? destination : customDestination.trim()) && selectedCurrency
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
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="w-5 h-5" />
                  Basic Trip Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Trip Title
                    </label>
                    <input
                      type="text"
                      value={tripTitle}
                      onChange={(e) => setTripTitle(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                      placeholder="e.g., Summer Vacation to Paris"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Destination
                    </label>
                    <select
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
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
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black mt-2"
                        placeholder="Enter custom destination"
                      />
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Target Date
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
                      Currency
                    </label>
                    <select
                      value={selectedCurrency}
                      onChange={(e) => setSelectedCurrency(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                    >
                      {currencies.map((currency) => (
                        <option key={currency.code} value={currency.code}>
                          {currency.symbol} {currency.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Trip Type
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div
                      onClick={() => setTripType('solo')}
                      className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                        tripType === 'solo'
                          ? 'border-black bg-black text-white'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Users className="w-5 h-5" />
                        <div>
                          <h3 className="font-medium">Solo Trip</h3>
                          <p className="text-sm opacity-75">Plan your personal adventure</p>
                        </div>
                      </div>
                    </div>

                    <div
                      onClick={() => setTripType('group')}
                      className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                        tripType === 'group'
                          ? 'border-black bg-black text-white'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Users className="w-5 h-5" />
                        <div>
                          <h3 className="font-medium">Group Trip</h3>
                          <p className="text-sm opacity-75">Save together with friends</p>
                        </div>
                      </div>
                    </div>

                    <div
                      className={`p-4 border-2 rounded-lg transition-all relative ${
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
                      <div className="flex items-center gap-3">
                        <Plane className="w-5 h-5" />
                        <div>
                          <h3 className="font-medium">Guided Tour</h3>
                          <p className="text-sm opacity-75">
                            {user?.user_metadata?.user_type === 'agency' 
                              ? 'Create guided tour packages'
                              : 'Coming Soon'
                            }
                          </p>
                        </div>
                      </div>
                      {user?.user_metadata?.user_type !== 'agency' && (
                        <div className="absolute inset-0 bg-gray-100 bg-opacity-50 rounded-lg flex items-center justify-center">
                          <span className="bg-gray-600 text-white px-2 py-1 rounded text-xs">
                            Coming Soon
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {tripType === 'group' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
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
                <CardTitle className="flex items-center gap-2">
                  <Globe className="w-5 h-5" />
                  Trip Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Current Country
                    </label>
                    <select
                      value={currentCountry}
                      onChange={(e) => setCurrentCountry(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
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
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black mt-2"
                        placeholder="Enter current country"
                      />
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Destination Country
                    </label>
                    <select
                      value={destinationCountry}
                      onChange={(e) => setDestinationCountry(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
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
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black mt-2"
                        placeholder="Enter destination country"
                      />
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Plan Your Activities</h3>
                  <TripItinerary
                    destination={destination === 'Other' ? customDestination : destination}
                    onActivitiesSelected={(activities, total) => {
                      setSelectedActivities(activities)
                      setActivitiesTotal(total)
                    }}
                    currency={selectedCurrency}
                    isPlanning={true}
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
            className="space-y-6"
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="w-5 h-5" />
                  Budget Planning
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Flight Cost
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                        {getCurrencySymbol(selectedCurrency)}
                      </span>
                      <input
                        type="number"
                        value={flightCost}
                        onChange={(e) => setFlightCost(e.target.value)}
                        className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                        placeholder="0.00"
                        min="0"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Accommodation Cost
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                        {getCurrencySymbol(selectedCurrency)}
                      </span>
                      <input
                        type="number"
                        value={accommodationCost}
                        onChange={(e) => setAccommodationCost(e.target.value)}
                        className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                        placeholder="0.00"
                        min="0"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Visa Cost
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                        {getCurrencySymbol(selectedCurrency)}
                      </span>
                      <input
                        type="number"
                        value={visaCost}
                        onChange={(e) => setVisaCost(e.target.value)}
                        className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                        placeholder="0.00"
                        min="0"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Miscellaneous Amount
                    </label>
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
                </div>

                {activitiesTotal > 0 && (
                  <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <h4 className="font-medium text-blue-900 mb-2">Selected Activities</h4>
                    <p className="text-blue-800">
                      Activities Total: {getCurrencySymbol(selectedCurrency)}{formatAmount(activitiesTotal)}
                    </p>
                  </div>
                )}

                <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <h4 className="font-medium text-gray-900 mb-2">Budget Summary</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Flight:</span>
                      <span>{getCurrencySymbol(selectedCurrency)}{formatAmount(parseFloat(flightCost) || 0)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Accommodation:</span>
                      <span>{getCurrencySymbol(selectedCurrency)}{formatAmount(parseFloat(accommodationCost) || 0)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Visa:</span>
                      <span>{getCurrencySymbol(selectedCurrency)}{formatAmount(parseFloat(visaCost) || 0)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Activities:</span>
                      <span>{getCurrencySymbol(selectedCurrency)}{formatAmount(activitiesTotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Miscellaneous:</span>
                      <span>{getCurrencySymbol(selectedCurrency)}{formatAmount(parseFloat(miscellaneousAmount) || 0)}</span>
                    </div>
                    <div className="border-t pt-2 flex justify-between font-medium">
                      <span>Total Target:</span>
                      <span>{getCurrencySymbol(selectedCurrency)}{formatAmount(calculateTargetAmount())}</span>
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
            className="space-y-6"
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="w-5 h-5" />
                  Auto-save Settings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="p-4 bg-blue-50 rounded-lg border border-blue-200 mb-6">
                  <h4 className="font-medium text-blue-900 mb-2">Complete Budget Breakdown</h4>
                  <div className="space-y-2 text-sm text-blue-800">
                    <div className="flex justify-between">
                      <span>Flight Cost:</span>
                      <span>{getCurrencySymbol(selectedCurrency)}{formatAmount(parseFloat(flightCost) || 0)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Accommodation:</span>
                      <span>{getCurrencySymbol(selectedCurrency)}{formatAmount(parseFloat(accommodationCost) || 0)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Visa Cost:</span>
                      <span>{getCurrencySymbol(selectedCurrency)}{formatAmount(parseFloat(visaCost) || 0)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Selected Activities:</span>
                      <span>{getCurrencySymbol(selectedCurrency)}{formatAmount(activitiesTotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Miscellaneous:</span>
                      <span>{getCurrencySymbol(selectedCurrency)}{formatAmount(parseFloat(miscellaneousAmount) || 0)}</span>
                    </div>
                    <div className="border-t pt-2 flex justify-between font-bold text-blue-900">
                      <span>Total Savings Target:</span>
                      <span>{getCurrencySymbol(selectedCurrency)}{formatAmount(calculateTargetAmount())}</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                        min="0"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Auto-save Frequency
                    </label>
                    <select
                      value={autoSaveFrequency}
                      onChange={(e) => setAutoSaveFrequency(e.target.value as 'daily' | 'weekly' | 'monthly')}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                    >
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                    </select>
                  </div>
                </div>

                {(timeToTarget || goalWarning) && (
                  <div className="space-y-3">
                    {timeToTarget && (
                      <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                        <div className="flex items-start gap-2">
                          <Lightbulb className="w-4 h-4 text-green-600 mt-0.5" />
                          <p className="text-green-800 text-sm">
                            At {getCurrencySymbol(selectedCurrency)}{formatAmount(parseFloat(autoSaveAmount))} per {autoSaveFrequency.slice(0, -2)}, 
                            you'll reach your goal in <strong>{timeToTarget.timeToTarget} {timeToTarget.timeUnit}</strong>
                          </p>
                        </div>
                      </div>
                    )}
                    
                    {goalWarning && (
                      <div className="p-3 bg-orange-50 rounded-lg border border-orange-200">
                        <div className="flex items-start gap-2">
                          <AlertTriangle className="w-4 h-4 text-orange-600 mt-0.5" />
                          <p className="text-orange-800 text-sm">
                            {goalWarning}
                          </p>
                        </div>
                      </div>
                    )}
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
            onClick={onClose}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Dashboard
          </button>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4].map((step) => (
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
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-8 pb-24">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            {currentStep === 1 && 'Basic Information'}
            {currentStep === 2 && 'Trip Details'}
            {currentStep === 3 && 'Budget Planning'}
            {currentStep === 4 && 'Auto-save Settings'}
          </h1>
          <p className="text-gray-600">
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
            className="flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>

          {currentStep < 4 ? (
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
              {isLoading ? 'Creating...' : 'Create Trip'}
              <ArrowRight className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}