import { supabase } from './supabase'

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
      const { data, error } = await supabase.functions.invoke('travel-ai-search', {
        body: {
          destination: params.destination,
          origin: params.origin,
          travelDate: params.travelDate,
          duration: params.duration,
          searchType: params.searchType
        }
      })

      if (error) {
        console.error('Travel AI search error:', error)
        return {
          success: false,
          error: error.message || 'Failed to fetch travel data',
          fallback: this.getFallbackData(params.searchType)
        }
      }

      return {
        success: data.success,
        data: data.data,
        source: data.source
      }
    } catch (error) {
      console.error('Travel AI search error:', error)
      return {
        success: false,
        error: 'Failed to fetch travel data',
        fallback: this.getFallbackData(params.searchType)
      }
    }
  }

  static async getFlightPrices(origin: string, destination: string, travelDate?: string) {
    const result = await this.searchTravelData({
      origin,
      destination,
      travelDate,
      searchType: 'flights'
    })

    if (result.success && result.data) {
      return result.data
    }

    // Fallback data
    return {
      economy: 500,
      business: 1200,
      firstClass: 2500,
      currency: 'USD'
    }
  }

  static async getVisaInfo(origin: string, destination: string) {
    const result = await this.searchTravelData({
      origin,
      destination,
      searchType: 'visa'
    })

    if (result.success && result.data) {
      return result.data
    }

    // Fallback data
    return {
      required: true,
      cost: 50,
      currency: 'USD',
      processingDays: 7,
      requirements: ['Valid passport', 'Completed application form', 'Passport photos']
    }
  }

  static async getAccommodationPrices(destination: string, travelDate?: string, duration?: number) {
    const result = await this.searchTravelData({
      destination,
      origin: '', // Not needed for accommodation
      travelDate,
      duration,
      searchType: 'accommodation'
    })

    if (result.success && result.data) {
      return result.data
    }

    // Fallback data
    return {
      budget: 30,
      midRange: 80,
      luxury: 200,
      currency: 'USD',
      perNight: true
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
    const result = await this.searchTravelData({
      origin,
      destination,
      travelDate,
      duration,
      searchType: 'comprehensive'
    })

    if (result.success && result.data) {
      return result.data
    }

    return {
      flights: { economy: 500, business: 1200, firstClass: 2500 },
      visa: { required: true, cost: 50 },
      accommodation: { budget: 30, midRange: 80, luxury: 200 },
      dailyExpenses: { budget: 25, midRange: 60, luxury: 150 },
      insurance: 25,
      currency: 'USD'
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