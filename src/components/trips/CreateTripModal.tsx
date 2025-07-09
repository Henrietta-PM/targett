import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, MapPin, Plane, Users, Building, Calendar, DollarSign, Camera, CreditCard, Banknote, Search, Filter } from 'lucide-react'
import { Button } from '../ui/Button'
import { Card, CardContent, CardHeader } from '../ui/Card'
import { DestinationResearch } from './DestinationResearch'
import { GuidedTourSearch } from './GuidedTourSearch'
import { useTrips } from '../../hooks/useTrips'
import toast from 'react-hot-toast'

interface CreateTripModalProps {
  isOpen: boolean
  onClose: () => void
  currency?: string
}

export const CreateTripModal: React.FC<CreateTripModalProps> = ({ isOpen, onClose, currency = 'NGN' }) => {
  const [step, setStep] = useState(1)
  const [tripType, setTripType] = useState<'solo' | 'group' | 'agency'>('solo')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [destination, setDestination] = useState('')
  const [targetAmount, setTargetAmount] = useState('')
  const [targetDate, setTargetDate] = useState('')
  const [duration, setDuration] = useState(7)
  const [maxMembers, setMaxMembers] = useState(4)
  const [autoSaveAmount, setAutoSaveAmount] = useState('')
  const [autoSaveFrequency, setAutoSaveFrequency] = useState<'daily' | 'weekly' | 'monthly'>('monthly')
  const [currentCountry, setCurrentCountry] = useState('Nigeria')
  const [customCurrentCountry, setCustomCurrentCountry] = useState('')
  const [customDestination, setCustomDestination] = useState('')
  const [miscellaneousAmount, setMiscellaneousAmount] = useState('')
  const [destinationData, setDestinationData] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedTour, setSelectedTour] = useState<any>(null)
  
  const { createTrip } = useTrips()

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

  const countries = [
    'Nigeria', 'Ghana', 'Kenya', 'South Africa', 'Egypt', 'Morocco', 'Tanzania', 'Uganda',
    'United States', 'United Kingdom', 'Canada', 'Australia', 'Germany', 'France', 'Italy',
    'Spain', 'Netherlands', 'Sweden', 'Norway', 'Denmark', 'Japan', 'South Korea', 'China',
    'India', 'Thailand', 'Singapore', 'Malaysia', 'Indonesia', 'Philippines', 'Vietnam',
    'Brazil', 'Argentina', 'Chile', 'Mexico', 'Colombia', 'Peru', 'Other'
  ]

  const destinations = [
    // Africa
    'Cape Town, South Africa', 'Marrakech, Morocco', 'Cairo, Egypt', 'Nairobi, Kenya', 'Lagos, Nigeria',
    'Casablanca, Morocco', 'Tunis, Tunisia', 'Addis Ababa, Ethiopia', 'Accra, Ghana', 'Zanzibar, Tanzania',
    
    // Asia
    'Tokyo, Japan', 'Seoul, South Korea', 'Bangkok, Thailand', 'Singapore', 'Hong Kong',
    'Mumbai, India', 'Delhi, India', 'Beijing, China', 'Shanghai, China', 'Manila, Philippines',
    'Jakarta, Indonesia', 'Kuala Lumpur, Malaysia', 'Ho Chi Minh City, Vietnam', 'Hanoi, Vietnam',
    'Bali, Indonesia', 'Phuket, Thailand', 'Maldives', 'Sri Lanka', 'Nepal', 'Bhutan',
    
    // Europe
    'Paris, France', 'London, UK', 'Rome, Italy', 'Barcelona, Spain', 'Amsterdam, Netherlands',
    'Berlin, Germany', 'Vienna, Austria', 'Prague, Czech Republic', 'Budapest, Hungary',
    'Stockholm, Sweden', 'Copenhagen, Denmark', 'Oslo, Norway', 'Helsinki, Finland',
    'Zurich, Switzerland', 'Brussels, Belgium', 'Dublin, Ireland', 'Edinburgh, Scotland',
    'Athens, Greece', 'Lisbon, Portugal', 'Warsaw, Poland', 'Reykjavik, Iceland',
    
    // North America
    'New York, USA', 'Los Angeles, USA', 'San Francisco, USA', 'Las Vegas, USA', 'Miami, USA',
    'Chicago, USA', 'Boston, USA', 'Seattle, USA', 'Toronto, Canada', 'Vancouver, Canada',
    'Montreal, Canada', 'Mexico City, Mexico', 'Cancun, Mexico', 'Tulum, Mexico',
    
    // South America
    'Rio de Janeiro, Brazil', 'São Paulo, Brazil', 'Buenos Aires, Argentina', 'Lima, Peru',
    'Santiago, Chile', 'Bogotá, Colombia', 'Cartagena, Colombia', 'Quito, Ecuador',
    'La Paz, Bolivia', 'Montevideo, Uruguay', 'Caracas, Venezuela', 'Georgetown, Guyana',
    
    // Oceania
    'Sydney, Australia', 'Melbourne, Australia', 'Brisbane, Australia', 'Perth, Australia',
    'Auckland, New Zealand', 'Wellington, New Zealand', 'Fiji', 'Tahiti, French Polynesia',
    'Vanuatu', 'New Caledonia', 'Papua New Guinea',
    
    // Middle East
    'Dubai, UAE', 'Abu Dhabi, UAE', 'Doha, Qatar', 'Kuwait City, Kuwait', 'Riyadh, Saudi Arabia',
    'Tel Aviv, Israel', 'Jerusalem, Israel', 'Amman, Jordan', 'Beirut, Lebanon', 'Istanbul, Turkey',
    
    // Caribbean
    'Barbados', 'Jamaica', 'Bahamas', 'Trinidad and Tobago', 'Aruba', 'Curacao',
    'Dominican Republic', 'Puerto Rico', 'Cuba', 'Saint Lucia', 'Grenada',
    
    'Other Destination'
  ]

  const tripTypes = [
    {
      type: 'solo' as const,
      title: 'Solo Adventure',
      description: 'Plan and save for your personal journey',
      icon: MapPin,
      color: 'from-purple-500 to-purple-600'
    },
    {
      type: 'group' as const,
      title: 'Group Trip',
      description: 'Save together with friends or family',
      icon: Users,
      color: 'from-violet-500 to-violet-600'
    },
    {
      type: 'agency' as const,
      title: 'Guided Tour',
      description: 'Professional travel planning assistance',
      icon: Building,
      color: 'from-indigo-500 to-indigo-600'
    }
  ]

  const calculateSavingsPlan = () => {
    if (!autoSaveAmount || !targetAmount || !targetDate) return null

    const amount = parseFloat(autoSaveAmount)
    const target = parseFloat(targetAmount)
    const targetDateObj = new Date(targetDate)
    const today = new Date()
    
    const daysUntilTrip = Math.ceil((targetDateObj.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
    const monthsUntilTrip = Math.ceil(daysUntilTrip / 30)

    let periodsNeeded = 0
    let periodType = ''

    switch (autoSaveFrequency) {
      case 'daily':
        periodsNeeded = Math.ceil(target / amount)
        periodType = 'days'
        break
      case 'weekly':
        periodsNeeded = Math.ceil(target / amount)
        periodType = 'weeks'
        break
      case 'monthly':
        periodsNeeded = Math.ceil(target / amount)
        periodType = 'months'
        break
    }

    const willMeetTarget = periodsNeeded <= (autoSaveFrequency === 'daily' ? daysUntilTrip : 
                                           autoSaveFrequency === 'weekly' ? Math.ceil(daysUntilTrip / 7) : 
                                           monthsUntilTrip)

    return {
      daysUntilTrip,
      monthsUntilTrip,
      periodsNeeded,
      periodType,
      willMeetTarget,
      totalToSave: periodsNeeded * amount
    }
  }

  const savingsPlan = calculateSavingsPlan()

  const handleSubmit = async () => {
    const finalDestination = destination === 'Other Destination' ? customDestination : destination
    const finalCurrentCountry = currentCountry === 'Other' ? customCurrentCountry : currentCountry
    const finalTargetAmount = parseFloat(targetAmount) + (miscellaneousAmount ? parseFloat(miscellaneousAmount) : 0)
    
    if (!title || !targetAmount || !finalDestination) {
      toast.error('Please fill in all required fields')
      return
    }

    setLoading(true)
    try {
      const { error } = await createTrip({
        title,
        description,
        category: finalDestination,
        target_amount: finalTargetAmount,
        goal_type: tripType,
        target_date: targetDate || null,
        auto_save_amount: autoSaveAmount ? parseFloat(autoSaveAmount) : null,
        auto_save_frequency: autoSaveAmount ? autoSaveFrequency : null,
        current_amount: 0,
        status: 'active'
      })

      if (error) throw error

      toast.success('Trip plan created successfully! 🎉')
      onClose()
      resetForm()
    } catch (error: any) {
      toast.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  const resetForm = () => {
    setStep(1)
    setTripType('solo')
    setTitle('')
    setDescription('')
    setDestination('')
    setCustomDestination('')
    setCustomCurrentCountry('')
    setMiscellaneousAmount('')
    setTargetAmount('')
    setTargetDate('')
    setDuration(7)
    setMaxMembers(4)
    setAutoSaveAmount('')
    setAutoSaveFrequency('monthly')
    setCurrentCountry('Nigeria')
    setDestinationData(null)
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto"
          >
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-2">
                      <Plane className="h-5 w-5 sm:h-6 sm:w-6 text-purple-600" />
                      Plan Your Trip
                    </h2>
                    <p className="text-gray-600 mt-1 text-sm sm:text-base">Step {step} of 4</p>
                  </div>
                  <button
                    onClick={onClose}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <X className="h-4 w-4 sm:h-5 sm:w-5" />
                  </button>
                </div>
                
                {/* Progress bar */}
                <div className="mt-4 sm:mt-6 bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-gradient-to-r from-purple-500 to-violet-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${(step / 4) * 100}%` }}
                  />
                </div>
              </CardHeader>

              <CardContent>
                {step === 1 && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-semibold mb-4">What Type of Trip?</h3>
                      <div className="grid gap-4">
                        {tripTypes.map((type) => {
                          const Icon = type.icon
                          return (
                            <motion.button
                              key={type.type}
                              onClick={() => setTripType(type.type)}
                              className={`p-4 rounded-xl border-2 transition-all text-left ${
                                tripType === type.type
                                  ? 'border-purple-500 bg-purple-50'
                                  : 'border-gray-200 hover:border-gray-300'
                              }`}
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.98 }}
                            >
                              <div className="flex items-center gap-4">
                                <div className={`p-3 rounded-lg bg-gradient-to-r ${type.color} text-white`}>
                                  <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
                                </div>
                                <div>
                                  <h4 className="font-semibold text-gray-900 text-sm sm:text-base">{type.title}</h4>
                                  <p className="text-gray-600 text-xs sm:text-sm">{type.description}</p>
                                </div>
                              </div>
                            </motion.button>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                        <Camera className="h-5 w-5 text-purple-600" />
                        Trip Details
                      </h3>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Current Country *
                          </label>
                          <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                            {currentCountry === 'Other' ? (
                              <div className="relative">
                                <input
                                  type="text"
                                  value={customCurrentCountry}
                                  onChange={(e) => setCustomCurrentCountry(e.target.value)}
                                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm sm:text-base"
                                  placeholder="Type your country..."
                                />
                                <button
                                  onClick={() => setCurrentCountry('Nigeria')}
                                  className="absolute right-2 top-1/2 transform -translate-y-1/2 text-xs text-purple-600 hover:text-purple-700"
                                >
                                  Back to list
                                </button>
                              </div>
                            ) : (
                              <select
                                value={currentCountry}
                                onChange={(e) => setCurrentCountry(e.target.value)}
                                className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm sm:text-base appearance-none"
                              >
                                {countries.map((country) => (
                                  <option key={country} value={country}>{country}</option>
                                ))}
                              </select>
                            )}
                          </div>
                          <p className="text-xs text-gray-500 mt-1">This helps us calculate accurate flight costs</p>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Destination *
                          </label>
                          <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                            {destination === 'Other Destination' ? (
                            <div className="relative">
                              <input
                                type="text"
                                value={customDestination}
                                onChange={(e) => setCustomDestination(e.target.value)}
                                className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm sm:text-base"
                                placeholder="Type your destination..."
                              />
                              <button
                                onClick={() => setDestination('')}
                                className="absolute right-2 top-1/2 transform -translate-y-1/2 text-xs text-purple-600 hover:text-purple-700"
                              >
                                Back to list
                              </button>
                            </div>
                          ) : (
                            <select
                              value={destination}
                              onChange={(e) => setDestination(e.target.value)}
                              className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm sm:text-base appearance-none"
                            >
                              <option value="">Select destination</option>
                              {destinations.map((dest) => (
                                <option key={dest} value={dest}>{dest}</option>
                              ))}
                            </select>
                          )}
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Trip Name *
                          </label>
                          <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm sm:text-base"
                            placeholder="e.g., Summer in Paris, Tokyo Adventure"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Destination *
                          </label>
                          {tripType === 'agency' ? (
                            <div className="space-y-4">
                              <div className="relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                <input
                                  type="text"
                                  value={searchQuery}
                                  onChange={(e) => setSearchQuery(e.target.value)}
                                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm sm:text-base"
                                  placeholder="Search guided tours by destination, activity, or country..."
                                />
                              </div>
                              <GuidedTourSearch 
                                searchQuery={searchQuery}
                                onTourSelect={(tour) => {
                                  setSelectedTour(tour)
                                  setDestination(tour.destination)
                                  setTitle(tour.title)
                                  setDescription(tour.description)
                                  setTargetAmount(tour.price.toString())
                                  setDuration(tour.duration)
                                }}
                                selectedTour={selectedTour}
                              />
                            </div>
                          ) : destination === 'Other Destination' ? (
                            <div className="relative">
                              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                              <input
                                type="text"
                                value={customDestination}
                                onChange={(e) => setCustomDestination(e.target.value)}
                                className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm sm:text-base"
                                placeholder="Type your destination..."
                              />
                              <button
                                onClick={() => setDestination('')}
                                className="absolute right-2 top-1/2 transform -translate-y-1/2 text-xs text-purple-600 hover:text-purple-700"
                              >
                                Back to list
                              </button>
                            </div>
                          ) : (
                            <select
                              value={destination}
                              onChange={(e) => setDestination(e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm sm:text-base"
                            >
                              <option value="">Select destination</option>
                              {destinations.map((dest) => (
                                <option key={dest} value={dest}>{dest}</option>
                              ))}
                            </select>
                          )}
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Trip Description
                          </label>
                          <textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm sm:text-base"
                            rows={3}
                            placeholder="What makes this trip special? Activities, experiences..."
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Travel Date
                            </label>
                            <input
                              type="date"
                              value={targetDate}
                              onChange={(e) => setTargetDate(e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm sm:text-base"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Duration (days)
                            </label>
                            <input
                              type="number"
                              value={duration}
                              onChange={(e) => setDuration(parseInt(e.target.value) || 7)}
                              min="1"
                              max="365"
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm sm:text-base"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Currency
                            </label>
                            <select
                              value={currency}
                              disabled
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-500 text-sm sm:text-base"
                            >
                              <option value={currency}>{getCurrencySymbol(currency)} {currency}</option>
                            </select>
                            <p className="text-xs text-gray-500 mt-1">Set in Settings</p>
                          </div>
                        </div>

                        {tripType === 'group' && (
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Maximum Group Size
                            </label>
                            <select
                              value={maxMembers}
                              onChange={(e) => setMaxMembers(parseInt(e.target.value))}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm sm:text-base"
                            >
                              {[2, 3, 4, 5, 6, 8, 10].map(num => (
                                <option key={num} value={num}>{num} people</option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    </div>

                    {destination && tripType !== 'agency' && (
                      <DestinationResearch
                        destination={destination}
                        currentCountry={currentCountry}
                        travelDate={targetDate}
                        duration={duration}
                        currency={currency}
                        onBudgetCalculated={(data) => {
                          setDestinationData(data)
                          setTargetAmount(data.estimatedTotal.midRange.toString())
                        }}
                      />
                    )}
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-semibold mb-4">Savings Plan</h3>
                      <p className="text-gray-600 mb-6 text-sm sm:text-base">
                        {tripType === 'group' 
                          ? `Set up savings plan for ${maxMembers} people (${formatAmount(Math.ceil(parseFloat(targetAmount || '0') / maxMembers))} per person)`
                          : 'Set up automatic savings to reach your trip budget faster'
                        }
                      </p>
                      
                      <div className="space-y-4">
                        <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                          <h4 className="font-semibold text-purple-900 mb-2">💰 Budget Breakdown</h4>
                          <div className="text-sm text-purple-800 space-y-1">
                            <div className="flex justify-between">
                              <span>Total Budget:</span>
                              <span className="font-semibold">{formatAmount(parseFloat(targetAmount || '0'))}</span>
                            </div>
                            {tripType === 'group' && (
                              <div className="flex justify-between">
                                <span>Per Person:</span>
                                <span className="font-semibold">{formatAmount(Math.ceil(parseFloat(targetAmount || '0') / maxMembers))}</span>
                              </div>
                            )}
                            {targetDate && (
                              <div className="flex justify-between">
                                <span>Days until trip:</span>
                                <span className="font-semibold">
                                  {Math.ceil((new Date(targetDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))} days
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Amount per deposit
                            </label>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm">
                                {getCurrencySymbol(currency)}
                              </span>
                              <input
                                type="number"
                                value={autoSaveAmount}
                                onChange={(e) => setAutoSaveAmount(e.target.value)}
                                className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm sm:text-base"
                                placeholder="200"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Frequency
                            </label>
                            <select
                              value={autoSaveFrequency}
                              onChange={(e) => setAutoSaveFrequency(e.target.value as 'daily' | 'weekly' | 'monthly')}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm sm:text-base"
                            >
                              <option value="daily">Daily</option>
                              <option value="weekly">Weekly</option>
                              <option value="monthly">Monthly</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Miscellaneous Budget (Optional)
                          </label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm">
                              {getCurrencySymbol(currency)}
                            </span>
                            <input
                              type="number"
                              value={miscellaneousAmount}
                              onChange={(e) => setMiscellaneousAmount(e.target.value)}
                              className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm sm:text-base"
                              placeholder="50000"
                            />
                          </div>
                          <p className="text-xs text-gray-500 mt-1">Extra budget for shopping, emergencies, etc.</p>
                        </div>

                        {savingsPlan && (
                          <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                            <h4 className="font-semibold text-purple-900 mb-3">📊 Savings Analysis</h4>
                            <div className="space-y-2 text-sm">
                              <div className="flex justify-between">
                                <span className="text-purple-700">Trip planned for:</span>
                                <span className="font-medium text-purple-900">
                                  {savingsPlan.daysUntilTrip} days ({savingsPlan.monthsUntilTrip} months)
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-purple-700">Time needed to save:</span>
                                <span className="font-medium text-purple-900">
                                  {savingsPlan.periodsNeeded} {savingsPlan.periodType}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-purple-700">Total you'll save:</span>
                                <span className="font-medium text-purple-900">
                                  {formatAmount(savingsPlan.totalToSave)}
                                </span>
                              </div>
                              <div className="mt-3 p-3 rounded-lg bg-white border border-purple-200">
                                {savingsPlan.willMeetTarget ? (
                                  <div className="flex items-center gap-2 text-green-700">
                                    <span className="text-lg">✅</span>
                                    <span className="font-medium">Perfect! You'll reach your goal before your trip date.</span>
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-2 text-orange-700">
                                    <span className="text-lg">⚠️</span>
                                    <span className="font-medium">You might need to increase your savings amount to meet your trip date.</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        )}

                        <div className="bg-gray-50 p-4 rounded-lg">
                          <h4 className="font-medium text-gray-900 mb-2">💡 Smart Saving Tips</h4>
                          <ul className="text-sm text-gray-600 space-y-1">
                            <li>• Set up automatic transfers to avoid missing deposits</li>
                            <li>• Consider increasing savings during bonus months</li>
                            <li>• Track flight prices early for better deals</li>
                            <li>• Book accommodations 2-3 months in advance</li>
                            <li>• Research free activities at your destination</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {step === 4 && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                        <CreditCard className="h-5 w-5 text-purple-600" />
                        Payment Setup
                      </h3>
                      <p className="text-gray-600 mb-6 text-sm sm:text-base">Choose how you'd like to fund your trip savings</p>
                      
                      <div className="space-y-4">
                        <div className="grid gap-4">
                          <div className="p-4 border-2 border-purple-200 rounded-xl bg-purple-50">
                            <div className="flex items-center gap-3 mb-3">
                              <Banknote className="h-5 w-5 sm:h-6 sm:w-6 text-purple-600" />
                              <h4 className="font-semibold text-purple-900 text-sm sm:text-base">Bank Account Connection</h4>
                            </div>
                            <p className="text-purple-700 text-xs sm:text-sm mb-4">
                              Connect your bank account for automatic transfers based on your savings plan.
                            </p>
                            <Button variant="outline" className="w-full border-purple-300 text-purple-700 hover:bg-purple-100 text-xs sm:text-sm">
                              Connect Bank Account (Coming Soon)
                            </Button>
                          </div>

                          <div className="p-4 border-2 border-violet-200 rounded-xl bg-violet-50">
                            <div className="flex items-center gap-3 mb-3">
                              <CreditCard className="h-5 w-5 sm:h-6 sm:w-6 text-violet-600" />
                              <h4 className="font-semibold text-violet-900 text-sm sm:text-base">Paystack Integration</h4>
                            </div>
                            <p className="text-violet-700 text-xs sm:text-sm mb-4">
                              Add funds manually using cards, bank transfers, or mobile money through Paystack.
                            </p>
                            <Button variant="outline" className="w-full border-violet-300 text-violet-700 hover:bg-violet-100 text-xs sm:text-sm">
                              Setup Paystack (Coming Soon)
                            </Button>
                          </div>
                        </div>

                        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                          <h4 className="font-medium text-blue-900 mb-2 text-sm sm:text-base">🔒 Security & Privacy</h4>
                          <ul className="text-xs sm:text-sm text-blue-800 space-y-1">
                            <li>• Bank-level encryption for all transactions</li>
                            <li>• Your financial data is never stored on our servers</li>
                            <li>• Automatic savings can be paused or modified anytime</li>
                            <li>• Full transaction history and receipts available</li>
                          </ul>
                        </div>

                        <div className="bg-amber-50 p-4 rounded-lg border border-amber-200">
                          <h4 className="font-medium text-amber-900 mb-2 text-sm sm:text-base">📝 Note</h4>
                          <p className="text-xs sm:text-sm text-amber-800">
                            Payment integrations are currently in development. For now, you can manually add funds to your trip savings through the dashboard.
                          </p>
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
                    onClick={step === 4 ? handleSubmit : () => setStep(step + 1)}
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