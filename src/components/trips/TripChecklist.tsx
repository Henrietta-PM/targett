import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Check, ExternalLink, Plane, MapPin, CreditCard, FileText, Shield, Calendar } from 'lucide-react'
import { Button } from '../ui/Button'
import { Card, CardContent, CardHeader } from '../ui/Card'
import { supabase } from '../../lib/supabase'
import { Database } from '../../lib/supabase'
import toast from 'react-hot-toast'

type Trip = Database['public']['Tables']['goals']['Row']

interface ChecklistItem {
  id: string
  title: string
  description: string
  category: 'flights' | 'accommodation' | 'documents' | 'insurance' | 'activities' | 'preparation'
  estimatedCost: number
  isCompleted: boolean
  link: string
  isRequired: boolean
}

interface TripChecklistProps {
  trip: Trip
  onItemComplete: (itemId: string, cost: number) => void
  currency?: string
}

export const TripChecklist: React.FC<TripChecklistProps> = ({ trip, onItemComplete, currency = 'NGN' }) => {
  const [checklist, setChecklist] = useState<ChecklistItem[]>([])
  const [loading, setLoading] = useState(true)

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

  useEffect(() => {
    generateChecklist()
  }, [trip])

  const generateChecklist = async () => {
    setLoading(true)
    
    // Use Gemini API to get real-time data
    const flightCost = await estimateFlightCostWithGemini(trip.category, trip.target_date)
    const visaCost = await estimateVisaCostWithGemini(trip.category)
    const insuranceCost = estimateInsuranceCost(trip.target_date)
    
    const baseChecklist: ChecklistItem[] = [
      {
        id: 'flights',
        title: 'Book Round-trip Flights',
        description: `Flight to ${trip.category}`,
        category: 'flights',
        estimatedCost: flightCost,
        isCompleted: false,
        link: generateFlightSearchUrl(trip.category, trip.target_date),
        isRequired: true
      },
      {
        id: 'visa',
        title: 'Visa Application',
        description: `Tourist visa for ${trip.category}`,
        category: 'documents',
        estimatedCost: visaCost,
        isCompleted: false,
        link: getVisaApplicationUrl(trip.category),
        isRequired: visaCost > 0
      },
      {
        id: 'accommodation',
        title: 'Book Accommodation',
        description: 'Hotels, Airbnb, or hostels',
        category: 'accommodation',
        estimatedCost: Math.round(trip.target_amount * 0.3), // 30% of budget
        isCompleted: false,
        link: `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(trip.category)}&checkin=${trip.target_date}&checkout=${getCheckoutDate(trip.target_date)}`,
        isRequired: true
      },
      {
        id: 'insurance',
        title: 'Travel Insurance',
        description: 'Comprehensive travel coverage',
        category: 'insurance',
        estimatedCost: insuranceCost,
        isCompleted: false,
        link: 'https://www.worldnomads.com/travel-insurance/',
        isRequired: true
      },
      {
        id: 'activities',
        title: 'Book Activities & Tours',
        description: 'Must-see attractions and experiences',
        category: 'activities',
        estimatedCost: Math.round(trip.target_amount * 0.2), // 20% of budget
        isCompleted: false,
        link: `https://www.viator.com/searchResults/all?text=${encodeURIComponent(trip.category)}`,
        isRequired: false
      },
      {
        id: 'vaccinations',
        title: 'Required Vaccinations',
        description: 'Health requirements for destination',
        category: 'preparation',
        estimatedCost: getVaccinationCost(trip.category),
        isCompleted: false,
        link: 'https://www.cdc.gov/travel/destinations/list',
        isRequired: getVaccinationCost(trip.category) > 0
      }
    ]

    setChecklist(baseChecklist)
    setLoading(false)
  }

  const estimateFlightCostWithGemini = async (destination: string, travelDate: string | null): Promise<number> => {
    try {
      const { data, error } = await supabase.functions.invoke('gemini-travel-search', {
        body: {
          destination,
          origin: 'Nigeria', // Default origin
          travelDate,
          searchType: 'flights'
        }
      })

      if (!error && data?.success && data?.data?.economy) {
        // Convert USD to NGN (approximate rate)
        return data.data.economy * 1520
      }
    } catch (error) {
      console.error('Gemini flight search failed:', error)
    }
    
    // Fallback to existing estimation
    return estimateFlightCost(destination, 'Nigeria', travelDate)
  }

  const estimateVisaCostWithGemini = async (destination: string): Promise<number> => {
    try {
      const { data, error } = await supabase.functions.invoke('gemini-travel-search', {
        body: {
          destination,
          origin: 'Nigeria',
          searchType: 'visa'
        }
      })

      if (!error && data?.success && data?.data?.cost) {
        // Convert USD to NGN
        return data.data.cost * 1520
      }
    } catch (error) {
      console.error('Gemini visa search failed:', error)
    }
    
    // Fallback to existing estimation
    return getVisaCost(destination, 'Nigeria')
  }

  const estimateFlightCost = async (destination: string, travelDate: string | null): Promise<number> => {
    // In a real implementation, this would call a flight API
    // For now, we'll use estimated costs based on destination
    const flightCosts: { [key: string]: number } = {
      'London': 450000,
      'Paris': 480000,
      'Dubai': 320000,
      'New York': 650000,
      'Tokyo': 580000,
      'Bangkok': 420000,
      'Cape Town': 380000,
      'default': 500000
    }

    const destination_key = Object.keys(flightCosts).find(key => 
      destination.toLowerCase().includes(key.toLowerCase())
    )
    
    return flightCosts[destination_key || 'default']
  }

  const getVisaCost = (destination: string, origin: string): number => {
    // Visa costs for Nigerian passport holders
    const visaCosts: { [key: string]: number } = {
      'UK': 95000, // £95 converted to Naira
      'USA': 185000, // $185 converted to Naira
      'Canada': 120000,
      'Schengen': 85000, // €85 for Schengen visa
      'Dubai': 0, // Visa on arrival
      'Thailand': 0, // Visa on arrival
      'default': 50000
    }

    if (destination.includes('UK') || destination.includes('London')) return visaCosts['UK']
    if (destination.includes('USA') || destination.includes('New York')) return visaCosts['USA']
    if (destination.includes('Dubai')) return visaCosts['Dubai']
    if (destination.includes('Thailand')) return visaCosts['Thailand']
    if (destination.includes('France') || destination.includes('Germany') || destination.includes('Spain')) return visaCosts['Schengen']
    
    return visaCosts['default']
  }

  const estimateVisaCost = async (destination: string): Promise<number> => {
    // Visa costs for Nigerian passport holders
    const visaCosts: { [key: string]: number } = {
      'UK': 95000, // £95 converted to Naira
      'USA': 185000, // $185 converted to Naira
      'Canada': 120000,
      'Schengen': 85000, // €85 for Schengen visa
      'Dubai': 0, // Visa on arrival
      'Thailand': 0, // Visa on arrival
      'default': 50000
    }

    if (destination.includes('UK') || destination.includes('London')) return visaCosts['UK']
    if (destination.includes('USA') || destination.includes('New York')) return visaCosts['USA']
    if (destination.includes('Dubai')) return visaCosts['Dubai']
    if (destination.includes('Thailand')) return visaCosts['Thailand']
    if (destination.includes('France') || destination.includes('Germany') || destination.includes('Spain')) return visaCosts['Schengen']
    
    return visaCosts['default']
  }

  const estimateInsuranceCost = (travelDate: string | null): number => {
    if (!travelDate) return 25000
    
    const days = Math.ceil((new Date(travelDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
    return Math.max(25000, days * 1500) // ₦1,500 per day minimum ₦25,000
  }

  const getVaccinationCost = (destination: string): number => {
    const highRiskDestinations = ['India', 'Thailand', 'Kenya', 'Tanzania', 'Brazil']
    const isHighRisk = highRiskDestinations.some(country => destination.includes(country))
    return isHighRisk ? 45000 : 0
  }

  const generateFlightSearchUrl = (destination: string, travelDate: string | null): string => {
    const departureDate = travelDate || new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    const returnDate = getCheckoutDate(departureDate)
    
    return `https://www.google.com/flights?f=0&gl=NG&hl=en&curr=NGN&tfs=CBwQAhooEgoyMDI1LTAzLTE1agcIARIDTEFHcgcIARIDTEhSGioSCjIwMjUtMDMtMjJqBwgBEgNMSFJyBwgBEgNMQUdwAYIBCwj___________8BQAFIAZgBAQ&tfu=EgYIARABGAA`
  }

  const getVisaApplicationUrl = (destination: string): string => {
    const visaUrls: { [key: string]: string } = {
      'UK': 'https://www.gov.uk/apply-uk-visa',
      'USA': 'https://travel.state.gov/content/travel/en/us-visas.html',
      'Canada': 'https://www.canada.ca/en/immigration-refugees-citizenship/services/visit-canada.html',
      'Schengen': 'https://visa-info.com/schengen-visa/',
      'default': 'https://www.embassy-finder.com/'
    }

    if (destination.includes('UK') || destination.includes('London')) return visaUrls['UK']
    if (destination.includes('USA') || destination.includes('New York')) return visaUrls['USA']
    if (destination.includes('Canada')) return visaUrls['Canada']
    if (destination.includes('France') || destination.includes('Germany')) return visaUrls['Schengen']
    
    return visaUrls['default']
  }

  const getCheckoutDate = (checkinDate: string): string => {
    const checkin = new Date(checkinDate)
    const checkout = new Date(checkin.getTime() + 7 * 24 * 60 * 60 * 1000) // 7 days later
    return checkout.toISOString().split('T')[0]
  }

  const handleItemToggle = (item: ChecklistItem) => {
    if (item.isCompleted) {
      // Unchecking - add cost back
      onItemComplete(item.id, -item.estimatedCost)
    } else {
      // Checking - deduct cost
      onItemComplete(item.id, item.estimatedCost)
    }

    setChecklist(prev => prev.map(checklistItem => 
      checklistItem.id === item.id 
        ? { ...checklistItem, isCompleted: !checklistItem.isCompleted }
        : checklistItem
    ))

    toast.success(
      item.isCompleted 
        ? `${item.title} unmarked - ${formatAmount(item.estimatedCost)} added back to budget`
        : `${item.title} completed - ${formatAmount(item.estimatedCost)} deducted from budget`
    )
  }

  const getCategoryIcon = (category: ChecklistItem['category']) => {
    switch (category) {
      case 'flights': return Plane
      case 'accommodation': return MapPin
      case 'documents': return FileText
      case 'insurance': return Shield
      case 'activities': return Calendar
      case 'preparation': return CreditCard
      default: return Check
    }
  }

  const getCategoryColor = (category: ChecklistItem['category']) => {
    switch (category) {
      case 'flights': return 'text-blue-600 bg-blue-100'
      case 'accommodation': return 'text-green-600 bg-green-100'
      case 'documents': return 'text-yellow-600 bg-yellow-100'
      case 'insurance': return 'text-red-600 bg-red-100'
      case 'activities': return 'text-purple-600 bg-purple-100'
      case 'preparation': return 'text-indigo-600 bg-indigo-100'
      default: return 'text-gray-600 bg-gray-100'
    }
  }

  const totalEstimatedCost = checklist.reduce((sum, item) => sum + item.estimatedCost, 0)
  const completedCost = checklist.filter(item => item.isCompleted).reduce((sum, item) => sum + item.estimatedCost, 0)

  if (loading) {
    return (
      <Card>
        <CardContent className="p-4 sm:p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-gray-200 rounded w-1/4"></div>
            <div className="space-y-2">
              <div className="h-3 bg-gray-200 rounded"></div>
              <div className="h-3 bg-gray-200 rounded w-5/6"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <h3 className="text-base sm:text-lg font-semibold text-gray-900">Trip Planning Checklist</h3>
          <div className="text-xs sm:text-sm text-gray-600">
            {checklist.filter(item => item.isCompleted).length} of {checklist.length} completed
          </div>
        </div>
        <div className="mt-4 p-3 sm:p-4 bg-blue-50 rounded-lg">
          <div className="flex justify-between text-xs sm:text-sm">
            <span>Total Estimated Cost:</span>
            <span className="font-semibold">{formatAmount(totalEstimatedCost)}</span>
          </div>
          <div className="flex justify-between text-xs sm:text-sm mt-1">
            <span>Completed Items Cost:</span>
            <span className="font-semibold text-green-600">{formatAmount(completedCost)}</span>
          </div>
          <div className="flex justify-between text-xs sm:text-sm mt-1">
            <span>Remaining Budget for Misc:</span>
            <span className="font-semibold text-purple-600">{formatAmount(trip.target_amount - totalEstimatedCost)}</span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3 sm:space-y-4">
          {checklist.map((item) => {
            const Icon = getCategoryIcon(item.category)
            const colorClass = getCategoryColor(item.category)
            
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-3 sm:p-4 rounded-lg border-2 transition-all ${
                  item.isCompleted 
                    ? 'border-green-200 bg-green-50' 
                    : item.isRequired 
                      ? 'border-red-200 bg-red-50' 
                      : 'border-gray-200 bg-white'
                }`}
              >
                <div className="flex items-start gap-3 sm:gap-4">
                  <button
                    onClick={() => handleItemToggle(item)}
                    className={`mt-1 w-5 h-5 sm:w-6 sm:h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                      item.isCompleted
                        ? 'bg-green-500 border-green-500 text-white'
                        : 'border-gray-300 hover:border-green-400'
                    }`}
                  >
                    {item.isCompleted && <Check className="h-3 w-3 sm:h-4 sm:w-4" />}
                  </button>
                  
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <div className={`p-1 rounded ${colorClass}`}>
                        <Icon className="h-3 w-3 sm:h-4 sm:w-4" />
                      </div>
                      <h4 className={`font-medium text-sm sm:text-base ${item.isCompleted ? 'line-through text-gray-500' : 'text-gray-900'}`}>
                        {item.title}
                        {item.isRequired && <span className="text-red-500 ml-1">*</span>}
                      </h4>
                      <span className="text-xs sm:text-sm font-semibold text-gray-600">
                        {formatAmount(item.estimatedCost)}
                      </span>
                    </div>
                    
                    <p className={`text-xs sm:text-sm mb-2 sm:mb-3 ${item.isCompleted ? 'text-gray-400' : 'text-gray-600'}`}>
                      {item.description}
                    </p>
                    
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs sm:text-sm text-blue-600 hover:text-blue-700 font-medium"
                    >
                      Complete this step
                      <ExternalLink className="h-2 w-2 sm:h-3 sm:w-3" />
                    </a>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>
        
        <div className="mt-4 sm:mt-6 p-3 sm:p-4 bg-amber-50 rounded-lg border border-amber-200">
          <h4 className="font-medium text-amber-900 mb-2 text-sm sm:text-base">💡 Pro Tips</h4>
          <ul className="text-xs sm:text-sm text-amber-800 space-y-1">
            <li>• Required items (*) must be completed for your trip</li>
            <li>• Costs are estimates - actual prices may vary</li>
            <li>• Book flights and accommodation early for better rates</li>
            <li>• Check visa processing times - some take weeks</li>
            <li>• Keep digital copies of all documents</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  )
}