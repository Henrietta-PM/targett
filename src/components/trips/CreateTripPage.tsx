import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, ArrowRight, MapPin, Calendar, DollarSign, Users, Plane, Globe, Clock, AlertTriangle, Lightbulb, Search, CreditCard } from 'lucide-react'
import { Card, CardContent, CardHeader } from '../ui/Card'
import { Button } from '../ui/Button'
import { DestinationResearch } from './DestinationResearch'
import { KudaBankIntegration } from './KudaBankIntegration'
import { useAuth } from '../../hooks/useAuth'
import { useTrips } from '../../hooks/useTrips'
import toast from 'react-hot-toast'

interface CreateTripPageProps {
  onBack: () => void
  currency: string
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

  // Step 1: Trip Type & Goal Type
  const [tripType, setTripType] = useState('')
  const [goalType, setGoalType] = useState<'solo' | 'group' | 'agency'>('solo')
  const [groupSize, setGroupSize] = useState(2)

  // Step 2: Destination & Travel Details
  const [destination, setDestination] = useState('')
  const [currentCountry, setCurrentCountry] = useState('')
  const [targetDate, setTargetDate] = useState('')
  const [duration, setDuration] = useState('')

  // Step 3: AI Research Results
  const [destinationData, setDestinationData] = useState<any>(null)
  const [selectedTier, setSelectedTier] = useState<'budget' | 'midRange' | 'luxury'>('midRange')
  const [selectedActivities, setSelectedActivities] = useState<any[]>([])
  const [miscellaneousAmount, setMiscellaneousAmount] = useState('')

  // Step 4: Auto-save Settings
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
    
    // For first-time users, show bank connection requirement
    if (!hasConnectedBank && currentStep === 1) {
      setShowBankConnection(true)
    }
  }, [])

  const calculateTargetAmount = () => {
    if (!destinationData) return 0
    
    const baseAmount = destinationData.estimatedTotal[selectedTier] || 0
    const activitiesTotal = selectedActivities.reduce((sum, activity) => sum + (activity.price || 0), 0)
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

    let daysNeeded = 0
    switch (autoSaveFrequency) {
      case 'daily': daysNeeded = periodsToTarget; break
      case 'weekly': daysNeeded = periodsToTarget * 7; break
      case 'monthly': daysNeeded = periodsToTarget * 30; break
    }

    const willMeetTarget = daysNeeded <= daysToTarget
    
    return { timeToTarget: periodsToTarget, timeUnit, willMeetTarget, daysToTarget }
  }

  const handleNext = () => {
    if (currentStep === 1 && !isBankConnected) {
      setShowBankConnection(true)
      return
    }
    
    if (currentStep < 5) {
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
      
      const { error } = await createTrip({
        title: `${tripType.charAt(0).toUpperCase() + tripType.slice(1)} Trip to ${destination}`,
        description: `${tripType.charAt(0).toUpperCase() + tripType.slice(1)} trip to ${destination} for ${duration} days`,
        target_amount: targetAmount,
        goal_type: goalType,
        category: destination,
        target_date: targetDate,
        auto_save_amount: autoSaveAmount ? parseFloat(autoSaveAmount) : null,
        auto_save_frequency: autoSaveAmount ? autoSaveFrequency : null,
        selected_activities: selectedActivities
      })

      if (error) throw error

      toast.success('Trip plan created successfully! 🎉')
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
      case 2: return destination.trim() && currentCountry.trim() && targetDate && duration
      case 3: return destinationData && selectedTier && miscellaneousAmount
      case 4: return autoSaveAmount && autoSaveFrequency
      case 5: return true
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
                  {goalTypes.map((type) => (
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
                  Search Your Destination
                </h3>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Where are you going?
                    </label>
                    <input
                      type="text"
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                      placeholder="e.g., Paris, London, Tokyo"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Where are you traveling from?
                    </label>
                    <input
                      type="text"
                      value={currentCountry}
                      onChange={(e) => setCurrentCountry(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                      placeholder="e.g., Nigeria, Ghana, Kenya"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Target Travel Date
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
                      Duration (days)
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
            <DestinationResearch
              destination={destination}
              currentCountry={currentCountry}
              travelDate={targetDate}
              duration={parseInt(duration) || 7}
              onBudgetCalculated={setDestinationData}
              currency={currency}
            />

            {destinationData && (
              <Card>
                <CardHeader>
                  <h3 className="text-lg font-semibold">Select Activities & Add Miscellaneous</h3>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-medium mb-3">Popular Activities</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {destinationData.popularActivities?.slice(0, 6).map((activity: string, index: number) => {
                          const activityPrice = Math.round((50 + index * 25) * 1520) // Mock prices in NGN
                          const isSelected = selectedActivities.some(a => a.name === activity)
                          
                          return (
                            <button
                              key={activity}
                              onClick={() => {
                                if (isSelected) {
                                  setSelectedActivities(prev => prev.filter(a => a.name !== activity))
                                } else {
                                  setSelectedActivities(prev => [...prev, { name: activity, price: activityPrice }])
                                }
                              }}
                              className={`p-3 rounded-lg border-2 text-left transition-all ${
                                isSelected
                                  ? 'border-green-500 bg-green-50'
                                  : 'border-gray-200 hover:border-gray-300'
                              }`}
                            >
                              <div className="flex justify-between items-center">
                                <span className="font-medium text-sm">{activity}</span>
                                <span className="text-sm text-purple-600">
                                  {getCurrencySymbol(currency)}{formatAmount(activityPrice)}
                                </span>
                              </div>
                            </button>
                          )
                        })}
                      </div>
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
                          placeholder="0.00"
                          min="0"
                        />
                      </div>
                      <p className="text-sm text-gray-500 mt-1">
                        Shopping, emergencies, or unexpected expenses
                      </p>
                    </div>

                    <div className="p-4 bg-blue-50 rounded-lg">
                      <h4 className="font-medium text-blue-900 mb-2">Total Trip Budget</h4>
                      <div className="text-2xl font-bold text-blue-900">
                        {getCurrencySymbol(currency)}{formatAmount(calculateTargetAmount())}
                      </div>
                    </div>
                  </div>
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
                      <div>
                        <p className={`text-sm ${timeToTargetInfo.willMeetTarget ? 'text-green-800' : 'text-orange-800'}`}>
                          At {getCurrencySymbol(currency)}{formatAmount(parseFloat(autoSaveAmount))} per {autoSaveFrequency.slice(0, -2)}, 
                          you'll reach your goal in <strong>{timeToTargetInfo.timeToTarget} {timeToTargetInfo.timeUnit}</strong>
                        </p>
                        {!timeToTargetInfo.willMeetTarget && (
                          <p className="text-orange-800 text-sm mt-1">
                            ⚠️ You might not reach your goal by {targetDate}
                          </p>
                        )}
                      </div>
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
                <h3 className="text-lg font-semibold">Trip Summary</h3>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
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
                      <h4 className="font-medium mb-2">Selected Activities:</h4>
                      <ul className="text-sm space-y-1">
                        {selectedActivities.map((activity, index) => (
                          <li key={index} className="flex justify-between">
                            <span>{activity.name}</span>
                            <span>{getCurrencySymbol(currency)}{formatAmount(activity.price)}</span>
                          </li>
                        ))}
                      </ul>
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
              {[1, 2, 3, 4, 5].map((step) => (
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
              Step {currentStep} of 5
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-8 pb-24">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            {currentStep === 1 && 'Trip Type & Style'}
            {currentStep === 2 && 'Destination & Travel Details'}
            {currentStep === 3 && 'AI Research & Budget Planning'}
            {currentStep === 4 && 'Auto-save Settings'}
            {currentStep === 5 && 'Review & Confirm'}
          </h1>
          <p className="text-gray-600">
            {currentStep === 1 && 'Choose your trip type and travel style'}
            {currentStep === 2 && 'Search for your destination and set travel details'}
            {currentStep === 3 && 'AI-powered research and activity selection'}
            {currentStep === 4 && 'Configure your automatic savings plan'}
            {currentStep === 5 && 'Review your trip plan before creating'}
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

          {currentStep < 5 ? (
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