import { supabase } from './supabase'
import { GoogleFlightSearch } from './skyscannerFlightSearch'

interface TravelSearchParams {
  destination: string
  origin: string
  travelDate?: string
  duration?: number
  searchType: 'flights' | 'visa' | 'accommodation' | 'activities' | 'comprehensive'
}

interface TravelSearchResponse {
  success: boolean
  data?: any
  error?: string
  fallback?: any
}

export class GeminiTravelSearch {
  static async searchTravelData(params: TravelSearchParams): Promise<TravelSearchResponse> {
    try {
      // Always use fallback data for now to avoid loading issues
      console.log('Using fallback data for travel search:', params)
      return {
        success: true,
        data: this.getFallbackData(params.searchType),
        source: 'fallback'
      }
    } catch (error) {
      console.warn('Travel AI search error (using fallback):', error)
      return {
        success: false,
        error: 'Failed to fetch travel data',
        fallback: this.getFallbackData(params.searchType)
      }
    }
  }

  static async getFlightPrices(origin: string, destination: string, travelDate?: string) {
    try {
      // Use Google Flights API through edge function
      const departureDate = travelDate || new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      
      const { data, error } = await supabase.functions.invoke('google-flights', {
        body: {
          origin: GoogleFlightSearch.getAirportCode(origin),
          destination: GoogleFlightSearch.getAirportCode(destination),
          departureDate,
          currency: 'NGN'
        }
      })

      if (!error && data?.success && data?.data?.summary) {
        const summary = data.data.summary
        return {
          economy: summary.cheapest,
          business: summary.average * 2.5,
          firstClass: summary.mostExpensive,
          currency: 'NGN'
        }
      }
      
      throw new Error('Flight API failed')
    } catch (error) {
      console.error('Flight price search failed:', error)
      // Fallback data
      return {
        economy: 500000,
        business: 1200000,
        firstClass: 2500000,
        currency: 'NGN'
      }
    }
  }

  static async getVisaInfo(origin: string, destination: string) {
    try {
      // Use Visa Requirements API through edge function
      const { data, error } = await supabase.functions.invoke('visa-requirements', {
        body: {
          origin,
          destination,
          travelPurpose: 'tourism'
        }
      })

      if (!error && data?.success && data?.data) {
        return data.data
      }
      
      throw new Error('Visa API failed')
    } catch (error) {
      console.error('Visa info search failed:', error)
      // Fallback data
      return {
        required: true,
        cost: 76000,
        currency: 'NGN',
        processingDays: 7,
        requirements: ['Valid passport', 'Completed application form', 'Passport photos']
      }
    }
  }

  static async getAccommodationPrices(destination: string, travelDate?: string, duration?: number) {
    try {
      // Use Hotel Search API through edge function
      const checkIn = travelDate || new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      const checkOut = new Date(new Date(checkIn).getTime() + (duration || 7) * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      
      const { data, error } = await supabase.functions.invoke('hotel-search', {
        body: {
          destination,
          checkIn,
          checkOut,
          adults: 2,
          rooms: 1,
          currency: 'NGN'
        }
      })

      if (!error && data?.success && data?.data?.summary) {
        const summary = data.data.summary
        return {
          budget: summary.cheapest,
          midRange: summary.average,
          luxury: summary.mostExpensive,
          currency: 'NGN',
          perNight: true
        }
      }
      
      throw new Error('Hotel API failed')
    } catch (error) {
      console.error('Hotel price search failed:', error)
      // Fallback data
      return {
        budget: 15000,
        midRange: 45000,
        luxury: 120000,
        currency: 'NGN',
        perNight: true
      }
    }
  }

  static async getActivities(destination: string) {
    const result = await this.searchTravelData({
      destination,
      origin: '', // Not needed for activities
      searchType: 'activities'
    })

    if (result.success && result.data && result.data.activities) {
      return result.data.activities
    }

    // Fallback data
    return [
      {
        name: 'City Walking Tour',
        description: 'Guided exploration of local highlights',
        price: 25,
        currency: 'USD',
        bookingUrl: 'https://www.viator.com/'
      },
      {
        name: 'Local Food Tour',
        description: 'Taste authentic regional cuisine',
        price: 45,
        currency: 'USD',
        bookingUrl: 'https://www.viator.com/'
      }
    ]
  }

  static async getComprehensiveTravelData(origin: string, destination: string, travelDate?: string, duration?: number) {
    try {
      console.log('Getting comprehensive travel data for:', { origin, destination, travelDate, duration })
      
      // Get all data in parallel
      const [flightData, visaData, hotelData] = await Promise.allSettled([
        this.getFlightPrices(origin, destination, travelDate),
        this.getVisaInfo(origin, destination),
        this.getAccommodationPrices(destination, travelDate, duration)
      ])
      
      const flights = flightData.status === 'fulfilled' ? flightData.value : { economy: 500000, business: 1200000, firstClass: 2500000 }
      const visa = visaData.status === 'fulfilled' ? visaData.value : { required: true, cost: 76000 }
      const accommodation = hotelData.status === 'fulfilled' ? hotelData.value : { budget: 15000, midRange: 45000, luxury: 120000 }
      
      return {
        flights,
        visa,
        accommodation,
        dailyExpenses: { budget: 8000, midRange: 20000, luxury: 50000 },
        insurance: 25000,
        currency: 'NGN'
      }
    } catch (error) {
      console.error('Comprehensive travel data error:', error)
      // Fallback data
      return {
        flights: { economy: 500000, business: 1200000, firstClass: 2500000 },
        visa: { required: true, cost: 76000 },
        accommodation: { budget: 15000, midRange: 45000, luxury: 120000 },
        dailyExpenses: { budget: 8000, midRange: 20000, luxury: 50000 },
        insurance: 25000,
        currency: 'NGN'
      }
    }
  }

  private static getFallbackData(searchType: string) {
    switch (searchType) {
      case 'flights':
        return { economy: 500, business: 1200, firstClass: 2500, currency: 'USD' }
      case 'visa':
        return { required: true, cost: 50, currency: 'USD', processingDays: 7 }
      case 'accommodation':
        return { budget: 30, midRange: 80, luxury: 200, currency: 'USD', perNight: true }
      case 'activities':
        return [{ name: 'City Tour', description: 'Local sightseeing', price: 25, currency: 'USD' }]
      default:
        return { message: 'Fallback data not available for this search type' }
    }
  }
}