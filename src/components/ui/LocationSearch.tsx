import React, { useState, useEffect, useRef } from 'react'
import { Search, MapPin, Loader2 } from 'lucide-react'
import { supabase } from '../../lib/supabase'

interface LocationSearchProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  error?: string
  className?: string
}

interface GooglePlacePrediction {
  place_id: string
  description: string
  structured_formatting: {
    main_text: string
    secondary_text: string
  }
}

export const LocationSearch: React.FC<LocationSearchProps> = ({
  value,
  onChange,
  placeholder = "Search for a location...",
  error,
  className = ""
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [predictions, setPredictions] = useState<GooglePlacePrediction[]>([])
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const dropdownRef = useRef<HTMLDivElement>(null)
  const timeoutRef = useRef<NodeJS.Timeout>()

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const searchPlaces = async (query: string) => {
    if (!query || query.length < 2) {
      setPredictions([])
      setLoading(false)
      return
    }

    setLoading(true)
    
    try {
      console.log('Searching for places:', query)
      
      // Call Supabase function for Google Places API
      const { data, error } = await supabase.functions.invoke('places-autocomplete', {
        body: { input: query }
      })

      console.log('Places API response:', data, error)

      if (error) {
        console.error('Places API error:', error)
        // Use fallback mock data
        const mockPredictions = getMockPredictions(query)
        setPredictions(mockPredictions)
      } else if (data && data.predictions) {
        setPredictions(data.predictions)
      } else {
        // Use fallback mock data
        const mockPredictions = getMockPredictions(query)
        setPredictions(mockPredictions)
      }
    } catch (error) {
      console.error('Places search error:', error)
      // Use fallback mock data
      const mockPredictions = getMockPredictions(query)
      setPredictions(mockPredictions)
    } finally {
      setLoading(false)
    }
  }

  const getMockPredictions = (query: string): GooglePlacePrediction[] => {
    const mockLocations = [
      { main: 'London', secondary: 'United Kingdom', country: 'UK' },
      { main: 'Paris', secondary: 'France', country: 'France' },
      { main: 'Tokyo', secondary: 'Japan', country: 'Japan' },
      { main: 'New York', secondary: 'NY, USA', country: 'USA' },
      { main: 'Dubai', secondary: 'United Arab Emirates', country: 'UAE' },
      { main: 'Bangkok', secondary: 'Thailand', country: 'Thailand' },
      { main: 'Sydney', secondary: 'NSW, Australia', country: 'Australia' },
      { main: 'Rome', secondary: 'Italy', country: 'Italy' },
      { main: 'Barcelona', secondary: 'Spain', country: 'Spain' },
      { main: 'Amsterdam', secondary: 'Netherlands', country: 'Netherlands' },
      { main: 'Singapore', secondary: 'Singapore', country: 'Singapore' },
      { main: 'Istanbul', secondary: 'Turkey', country: 'Turkey' },
      { main: 'Cairo', secondary: 'Egypt', country: 'Egypt' },
      { main: 'Mumbai', secondary: 'Maharashtra, India', country: 'India' },
      { main: 'Lagos', secondary: 'Nigeria', country: 'Nigeria' },
      { main: 'Accra', secondary: 'Ghana', country: 'Ghana' },
      { main: 'Cape Town', secondary: 'South Africa', country: 'South Africa' },
      { main: 'Nairobi', secondary: 'Kenya', country: 'Kenya' },
      { main: 'Marrakech', secondary: 'Morocco', country: 'Morocco' },
      { main: 'Casablanca', secondary: 'Morocco', country: 'Morocco' },
      { main: 'Abuja', secondary: 'Nigeria', country: 'Nigeria' },
      { main: 'Kano', secondary: 'Nigeria', country: 'Nigeria' },
      { main: 'Port Harcourt', secondary: 'Nigeria', country: 'Nigeria' },
      { main: 'Ibadan', secondary: 'Nigeria', country: 'Nigeria' },
      { main: 'Kumasi', secondary: 'Ghana', country: 'Ghana' },
      { main: 'Tamale', secondary: 'Ghana', country: 'Ghana' },
      { main: 'Mombasa', secondary: 'Kenya', country: 'Kenya' },
      { main: 'Kisumu', secondary: 'Kenya', country: 'Kenya' },
      { main: 'Dar es Salaam', secondary: 'Tanzania', country: 'Tanzania' },
      { main: 'Kampala', secondary: 'Uganda', country: 'Uganda' }
    ]

    return mockLocations
      .filter(location => 
        location.main.toLowerCase().includes(query.toLowerCase()) ||
        location.secondary.toLowerCase().includes(query.toLowerCase()) ||
        location.country.toLowerCase().includes(query.toLowerCase())
      )
      .slice(0, 8)
      .map((location, index) => ({
        place_id: `mock_${index}`,
        description: `${location.main}, ${location.secondary}`,
        structured_formatting: {
          main_text: location.main,
          secondary_text: location.secondary
        }
      }))
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value
    setSearchTerm(newValue)
    onChange(newValue) // Update the parent component immediately
    setIsOpen(true)

    // Clear existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }

    // Debounce search
    timeoutRef.current = setTimeout(() => {
      searchPlaces(newValue)
    }, 300)
  }

  const handleSelect = (prediction: GooglePlacePrediction) => {
    onChange(prediction.description)
    setSearchTerm('')
    setIsOpen(false)
    setPredictions([])
  }

  const displayValue = searchTerm || value

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
        <input
          type="text"
          value={displayValue}
          onChange={handleInputChange}
          onFocus={() => {
            setIsOpen(true)
            setSearchTerm(value) // Set search term to current value when focused
            if (searchTerm && predictions.length === 0) {
              searchPlaces(searchTerm)
            }
          }}
          onBlur={() => {
            // Allow time for selection before closing
            setTimeout(() => {
              if (!searchTerm && value) {
                setSearchTerm('')
              }
            }, 200)
          }}
          className={`w-full pl-10 pr-10 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm sm:text-base ${
            error ? 'border-red-500' : 'border-gray-300'
          }`}
          placeholder={placeholder}
        />
        {loading && (
          <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 animate-spin" />
        )}
      </div>

      {error && (
        <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
          {error}
        </p>
      )}

      {isOpen && (searchTerm.length >= 2 || predictions.length > 0) && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
          {loading && predictions.length === 0 ? (
            <div className="px-3 py-4 text-center text-gray-500 text-sm">
              <Loader2 className="h-4 w-4 animate-spin mx-auto mb-2" />
              Searching locations...
            </div>
          ) : predictions.length === 0 && searchTerm.length >= 2 ? (
            <div className="px-3 py-4 text-center text-gray-500 text-sm">
              No locations found for "{searchTerm}"
            </div>
          ) : (
            predictions.map((prediction) => (
              <button
                key={prediction.place_id}
                onClick={() => handleSelect(prediction)}
                className="w-full px-3 py-3 text-left hover:bg-purple-50 focus:bg-purple-50 focus:outline-none border-b border-gray-100 last:border-b-0"
              >
                <div className="flex items-center gap-3">
                  <MapPin className="h-4 w-4 text-gray-400 flex-shrink-0" />
                  <div>
                    <div className="font-medium text-gray-900 text-sm">
                      {prediction.structured_formatting.main_text}
                    </div>
                    <div className="text-xs text-gray-500">
                      {prediction.structured_formatting.secondary_text}
                    </div>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  )
}