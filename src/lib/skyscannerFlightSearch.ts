import { supabase } from './supabase'

interface FlightSearchParams {
  origin: string
  destination: string
  departureDate: string
  returnDate?: string
  adults?: number
  children?: number
  infants?: number
  cabinClass?: 'economy' | 'premium_economy' | 'business' | 'first'
  currency?: string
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
}

interface FlightOffer {
  id: string
  price: {
    total: number
    currency: string
    originalPrice: number
    originalCurrency: string
  }
  outbound: {
    departure: {
      airport: string
      time: string
      name: string
    }
    arrival: {
      airport: string
      time: string
      name: string
    }
    duration: number
    stops: number
    airline: string
    segments: any[]
  }
  return?: {
    departure: {
      airport: string
      time: string
      name: string
    }
    arrival: {
      airport: string
      time: string
      name: string
    }
    duration: number
    stops: number
    airline: string
    segments: any[]
  }
}

export class SkyscannerFlightSearch {
  static async searchFlights(params: FlightSearchParams): Promise<FlightSearchResponse> {
    try {
      console.log('Searching flights with Skyscanner:', params)
      
      const { data, error } = await supabase.functions.invoke('skyscanner-flights', {
        body: params
      })

      if (error) {
        console.error('Skyscanner API error:', error)
        return {
          success: false,
          error: error.message || 'Failed to search flights'
        }
      }

      return data
    } catch (error) {
      console.error('Flight search error:', error)
      return {
        success: false,
        error: 'Failed to search flights'
      }
    }
  }

  static async getFlightPrices(origin: string, destination: string, departureDate: string, returnDate?: string): Promise<{ economy: number; business?: number; firstClass?: number; error?: string }> {
    try {
      // Search for economy flights
      const economyResult = await this.searchFlights({
        origin,
        destination,
        departureDate,
        returnDate,
        cabinClass: 'economy',
        currency: 'NGN'
      })

      if (!economyResult.success || !economyResult.data?.flights.length) {
        return { 
          economy: this.getFallbackPrice(origin, destination, 'economy'),
          error: 'No flights found, using estimated pricing'
        }
      }

      // Get the cheapest economy price
      const economyPrice = economyResult.data.summary.cheapest

      // Search for business class (optional)
      let businessPrice: number | undefined
      try {
        const businessResult = await this.searchFlights({
          origin,
          destination,
          departureDate,
          returnDate,
          cabinClass: 'business',
          currency: 'NGN'
        })
        
        if (businessResult.success && businessResult.data?.flights.length) {
          businessPrice = businessResult.data.summary.cheapest
        }
      } catch (error) {
        console.warn('Business class search failed:', error)
      }

      // Search for first class (optional)
      let firstClassPrice: number | undefined
      try {
        const firstResult = await this.searchFlights({
          origin,
          destination,
          departureDate,
          returnDate,
          cabinClass: 'first',
          currency: 'NGN'
        })
        
        if (firstResult.success && firstResult.data?.flights.length) {
          firstClassPrice = firstResult.data.summary.cheapest
        }
      } catch (error) {
        console.warn('First class search failed:', error)
      }

      return {
        economy: economyPrice,
        business: businessPrice || economyPrice * 2.5,
        firstClass: firstClassPrice || economyPrice * 4
      }
    } catch (error) {
      console.error('Flight price search error:', error)
      return { 
        economy: this.getFallbackPrice(origin, destination, 'economy'),
        error: 'Search failed, using estimated pricing'
      }
    }
  }

  private static getFallbackPrice(origin: string, destination: string, cabinClass: string): number {
    // Fallback pricing based on route popularity and distance
    const routePrices: { [key: string]: { [key: string]: number } } = {
      'LOS': { // Lagos
        'LHR': 450000, // London
        'CDG': 480000, // Paris
        'DXB': 320000, // Dubai
        'JFK': 650000, // New York
        'NRT': 580000, // Tokyo
        'BKK': 420000, // Bangkok
        'CPT': 380000, // Cape Town
        'SYD': 720000, // Sydney
        'default': 500000
      },
      'ABV': { // Abuja
        'LHR': 470000,
        'CDG': 500000,
        'DXB': 340000,
        'JFK': 670000,
        'default': 520000
      },
      'default': {
        'default': 500000
      }
    }

    const originPrices = routePrices[origin] || routePrices['default']
    const basePrice = originPrices[destination] || originPrices['default']

    // Adjust for cabin class
    switch (cabinClass) {
      case 'business': return basePrice * 2.5
      case 'first': return basePrice * 4
      default: return basePrice
    }
  }

  static getAirportCode(destination: string): string {
    const airportCodes: { [key: string]: string } = {
      'London': 'LHR',
      'Paris': 'CDG',
      'Dubai': 'DXB',
      'New York': 'JFK',
      'Tokyo': 'NRT',
      'Bangkok': 'BKK',
      'Sydney': 'SYD',
      'Rome': 'FCO',
      'Barcelona': 'BCN',
      'Amsterdam': 'AMS',
      'Singapore': 'SIN',
      'Istanbul': 'IST',
      'Cairo': 'CAI',
      'Mumbai': 'BOM',
      'Cape Town': 'CPT',
      'Nairobi': 'NBO',
      'Accra': 'ACC',
      'Lagos': 'LOS',
      'Abuja': 'ABV',
      'Kano': 'KAN',
      'Port Harcourt': 'PHC'
    }

    const destKey = Object.keys(airportCodes).find(key => 
      destination.toLowerCase().includes(key.toLowerCase())
    )
    
    return airportCodes[destKey || 'LHR'] || 'LHR'
  }

  static formatFlightDuration(minutes: number): string {
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    return `${hours}h ${mins}m`
  }

  static formatFlightTime(isoString: string): string {
    return new Date(isoString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    })
  }
}