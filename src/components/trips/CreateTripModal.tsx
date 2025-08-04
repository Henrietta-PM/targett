import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, MapPin, Calendar, Users, DollarSign, Plane, Car, Home, Camera, Mountain, Utensils } from 'lucide-react'
import { Card, CardContent } from '../ui/Card'
import { Button } from '../ui/Button'
import { useTrips } from '../../hooks/useTrips'

interface CreateTripModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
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

const currencies = [
  { code: 'NGN', symbol: '₦', name: 'Nigerian Naira' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' }
]

export function CreateTripModal({ isOpen, onClose, onSuccess, currency: defaultCurrency = 'NGN' }: CreateTripModalProps) {
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  
  // Form data
  const [tripType, setTripType] = useState('')
  const [destination, setDestination] = useState('')
  const [targetDate, setTargetDate] = useState('')
  const [duration, setDuration] = useState('')
  const [targetAmount, setTargetAmount] = useState('')
  const [autoSaveAmount, setAutoSaveAmount] = useState('')
  const [autoSaveFrequency, setAutoSaveFrequency] = useState<'daily' | 'weekly' | 'monthly'>('monthly')
  const [currency, setCurrency] = useState(defaultCurrency)

  const { createTrip } = useTrips()

  const getCurrencySymbol = (currencyCode: string) => {
    return currencies.find(c => c.code === currencyCode)?.symbol || '₦'
  }

  const formatAmount = (amount: number) => {
    return `${getCurrencySymbol(currency)}${amount.toLocaleString()}`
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
      if (!tripType) newErrors.tripType = 'Please select a trip type'
    }

    if (currentStep === 2) {
      if (!destination.trim()) newErrors.destination = 'Destination is required'
      if (!targetDate) newErrors.targetDate = 'Travel date is required'
      if (!duration) newErrors.duration = 'Duration is required'
      else if (parseInt(duration) < 1) newErrors.duration = 'Duration must be at least 1 day'
    }

    if (currentStep === 3) {
      if (!targetAmount) newErrors.targetAmount = 'Target amount is required'
      else if (parseFloat(targetAmount) <= 0) newErrors.targetAmount = 'Target amount must be greater than 0'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async () => {
    if (!validateStep(4)) return

    setLoading(true)
    try {
      await createTrip({
        title: `${destination} Trip`,
        description: `${tripType.charAt(0).toUpperCase() + tripType.slice(1)} trip to ${destination}`,
        target_amount: parseFloat(targetAmount),
        goal_type: 'solo',
        category: 'travel',
        target_date: targetDate,
        auto_save_amount: autoSaveAmount ? parseFloat(autoSaveAmount) : null,
        auto_save_frequency: autoSaveAmount ? autoSaveFrequency : null
      })
      
      onSuccess()
      onClose()
      resetForm()
    } catch (error) {
      console.error('Error creating trip:', error)
    } finally {
      setLoading(false)
    }
  }

  const resetForm = () => {
    setStep(1)
    setTripType('')
    setDestination('')
    setTargetDate('')
    setDuration('')
    setTargetAmount('')
    setAutoSaveAmount('')
    setAutoSaveFrequency('monthly')
    setCurrency('NGN')
    setErrors({})
  }

  useEffect(() => {
    if (!isOpen) {
      resetForm()
    } else {
      // Check for saved trip planning session
      const savedSession = localStorage.getItem('tripPlanningSession')
      if (savedSession) {
        try {
          const session = JSON.parse(savedSession)
          if (session.parsedData) {
            // Pre-fill form with AI-generated data
            setTripType(session.parsedData.tripType || 'vacation')
            setDestination(session.parsedData.destination || '')
            setDuration(session.parsedData.duration?.toString() || '')
            setTargetAmount(session.parsedData.budget?.toString() || '')
            
            // Skip to step 2 if we have basic info
            if (session.parsedData.destination && session.parsedData.duration) {
              setStep(2)
            }
          }
          // Clear the session after using it
          localStorage.removeItem('tripPlanningSession')
        } catch (error) {
          console.error('Error parsing saved session:', error)
        }
      }
    }
  }, [isOpen])

  const savingsPlan = calculateSavingsPlan()

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto"
          >
            <Card>
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-center justify-between mb-4 sm:mb-6">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-bold">Plan Your Trip</h2>
                    <p className="text-gray-600 text-sm">Step {step} of 4</p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={onClose}>
                    <X className="w-5 h-5" />
                  </Button>
                </div>

                <div className="mb-6">
                  <div className="flex space-x-2">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className={`flex-1 h-2 rounded-full ${
                          i <= step ? 'bg-purple-500' : 'bg-gray-200'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {step === 1 && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-semibold mb-4">What type of trip are you planning?</h3>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {tripTypes.map((type) => {
                          const Icon = type.icon
                          return (
                            <button
                              key={type.id}
                              onClick={() => setTripType(type.id)}
                              className={`p-4 rounded-lg border-2 transition-all ${
                                tripType === type.id
                                  ? 'border-purple-500 bg-purple-50'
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
                        <p className="text-red-500 text-xs mt-2">{errors.tripType}</p>
                      )}
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-semibold mb-4">Trip Details</h3>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Destination *
                          </label>
                          <div className="relative">
                            <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                            <input
                              type="text"
                              value={destination}
                              onChange={(e) => setDestination(e.target.value)}
                              className={`w-full pl-10 pr-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 ${
                                errors.destination ? 'border-red-500' : 'border-gray-300'
                              }`}
                              placeholder="Where are you going?"
                            />
                          </div>
                          {errors.destination && (
                            <p className="text-red-500 text-xs mt-1">{errors.destination}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Travel Date *
                          </label>
                          <div className="relative">
                            <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                            <input
                              type="date"
                              value={targetDate}
                              onChange={(e) => setTargetDate(e.target.value)}
                              min={new Date().toISOString().split('T')[0]}
                              className={`w-full pl-10 pr-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 ${
                                errors.targetDate ? 'border-red-500' : 'border-gray-300'
                              }`}
                            />
                          </div>
                          {errors.targetDate && (
                            <p className="text-red-500 text-xs mt-1">{errors.targetDate}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Duration (days) *
                          </label>
                          <input
                            type="number"
                            value={duration}
                            onChange={(e) => setDuration(e.target.value)}
                            className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 ${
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
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Currency
                          </label>
                          <select
                            value={currency}
                            onChange={(e) => setCurrency(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                          >
                            {currencies.map((curr) => (
                              <option key={curr.code} value={curr.code}>
                                {curr.symbol} {curr.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-semibold mb-4">Budget & Savings Plan</h3>
                      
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
                                <div className="mt-3 p-3 rounded-lg bg-white border border-purple-200">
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
                                {getCurrencySymbol(currency)}
                              </span>
                              <input
                                type="number"
                                value={targetAmount}
                                onChange={(e) => setTargetAmount(e.target.value)}
                                className={`w-full pl-8 pr-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 ${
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
                                {getCurrencySymbol(currency)}
                              </span>
                              <input
                                type="number"
                                value={autoSaveAmount}
                                onChange={(e) => setAutoSaveAmount(e.target.value)}
                                className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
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
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                            >
                              <option value="daily">Daily</option>
                              <option value="weekly">Weekly</option>
                              <option value="monthly">Monthly</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {step === 4 && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-semibold mb-4">Review & Confirm</h3>
                      <div className="space-y-4">
                        <div className="bg-purple-50 p-4 rounded-lg">
                          <h4 className="font-medium text-purple-900">Trip Summary</h4>
                          <div className="mt-2 space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span className="text-gray-600">Trip Type:</span>
                              <span className="font-medium">{tripType.charAt(0).toUpperCase() + tripType.slice(1)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">Destination:</span>
                              <span className="font-medium">{destination}</span>
                            </div>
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
                              <span className="font-medium">{formatAmount(parseFloat(targetAmount))}</span>
                            </div>
                            {autoSaveAmount && (
                              <div className="flex justify-between">
                                <span className="text-gray-600">Auto-save Plan:</span>
                                <span className="font-medium">
                                  {formatAmount(parseFloat(autoSaveAmount))} {autoSaveFrequency}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex justify-between mt-6 sm:mt-8">
                  <Button
                    variant="outline"
                    onClick={step === 1 ? onClose : () => setStep(step - 1)}
                    className="text-xs sm:text-sm px-3 py-2 sm:px-4"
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
                    className="text-xs sm:text-sm px-3 py-2 sm:px-4"
                  >
                    {step === 4 ? 'Create Trip Plan' : 'Continue'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}