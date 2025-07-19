import { supabase } from './supabase'

interface FlightSearchParams {
  origin: string
  destination: string
  departureDate: string
  returnDate?: string
  adults?: number
  children?: number
  infants?: number
  travelClass?: 'ECONOMY' | 'PREMIUM_ECONOMY' | 'BUSINESS' | 'FIRST'
  currencyCode?: string
}

interface FlightOffer {
  id: string
  price: {
    total: number
    currency: string
    originalPrice: string
    originalCurrency: string
  }
  outbound: {
    departure: {
      airport: string
      time: string
      terminal?: string
    }
    arrival: {
      airport: string
      time: string
      terminal?: string
    }
    duration: string
    stops: number
    airline: string
    flightNumber: string
  }
  return?: {
    departure: {
      airport: string
      time: string
      terminal?: string
    }
    arrival: {
      airport: string
      time: string
      terminal?: string
    }
    duration: string
    stops: number
    airline: string
    flightNumber: string
  }
  cabin: string
  bookingClass: string
}

interface FlightSearchResponse {
  success: boolean
  data?: {
    flights: FlightOffer[]
    summary: {
      cheapest: number
      average: number
      mostExpensive: number
      totalResults: number
    }
    searchParams: FlightSearchParams
    timestamp: string
  }
  error?: string
  details?: string
}

export class AmadeusFlightSearch {
  static async searchFlights(params: FlightSearchParams): Promise<FlightSearchResponse> {
    try {
      console.log('Searching flights with Amadeus API:', params)

      const { data, error } = await supabase.functions.invoke('amadeus-flights', {
        body: params
      })

      if (error) {
        console.error('Amadeus flight search error:', error)
        return {
          success: false,
          error: error.message || 'Flight search failed',
          details: error.details
        }
      }

      return data
    } catch (error) {
      console.error('Flight search service error:', error)
      return {
        success: false,
        error: 'Failed to connect to flight search service',
        details: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }

  static async getFlightPrices(origin: string, destination: string, departureDate: string, returnDate?: string) {
    const result = await this.searchFlights({
      origin,
      destination,
      departureDate,
      returnDate,
      adults: 1,
      currencyCode: 'NGN'
    })

    if (result.success && result.data) {
      const flights = result.data.flights
      
      // Categorize flights by cabin class
      const economyFlights = flights.filter(f => f.cabin === 'ECONOMY')
      const businessFlights = flights.filter(f => f.cabin === 'BUSINESS')
      const firstClassFlights = flights.filter(f => f.cabin === 'FIRST')

      return {
        economy: economyFlights.length > 0 ? Math.min(...economyFlights.map(f => f.price.total)) : null,
        business: businessFlights.length > 0 ? Math.min(...businessFlights.map(f => f.price.total)) : null,
        firstClass: firstClassFlights.length > 0 ? Math.min(...firstClassFlights.map(f => f.price.total)) : null,
        currency: 'NGN',
        flights: flights,
        summary: result.data.summary
      }
    }

    // Return fallback data if API fails
    return {
      economy: 500000,
      business: 1200000,
      firstClass: 2500000,
      currency: 'NGN',
      flights: [],
      summary: null,
      error: result.error
    }
  }

  static formatDuration(duration: string): string {
    // Convert ISO 8601 duration (PT2H30M) to readable format
    const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?/)
    if (!match) return duration

    const hours = match[1] ? parseInt(match[1]) : 0
    const minutes = match[2] ? parseInt(match[2]) : 0

    if (hours && minutes) {
      return `${hours}h ${minutes}m`
    } else if (hours) {
      return `${hours}h`
    } else if (minutes) {
      return `${minutes}m`
    }
    
    return duration
  }

  static formatDateTime(dateTime: string): string {
    const date = new Date(dateTime)
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    })
  }

  static getAirlineName(code: string): string {
    const airlines: { [key: string]: string } = {
      'AA': 'American Airlines',
      'BA': 'British Airways',
      'LH': 'Lufthansa',
      'AF': 'Air France',
      'KL': 'KLM',
      'EK': 'Emirates',
      'QR': 'Qatar Airways',
      'TK': 'Turkish Airlines',
      'ET': 'Ethiopian Airlines',
      'MS': 'EgyptAir',
      'AT': 'Royal Air Maroc',
      'UU': 'Air Austral',
      'VS': 'Virgin Atlantic',
      'DL': 'Delta Air Lines',
      'UA': 'United Airlines'
    }

    return airlines[code] || code
  }
}