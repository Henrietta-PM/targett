import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

interface FlightSearchRequest {
  origin: string
  destination: string
  departureDate: string
  returnDate?: string
  adults?: number
  children?: number
  infants?: number
  cabinClass?: 'ECONOMY' | 'PREMIUM_ECONOMY' | 'BUSINESS' | 'FIRST'
  currency?: string
}

interface GoogleFlightOffer {
  id: string
  price: {
    total: string
    currency: string
  }
  itineraries: Array<{
    duration: string
    segments: Array<{
      departure: {
        iataCode: string
        at: string
      }
      arrival: {
        iataCode: string
        at: string
      }
      carrierCode: string
      number: string
      duration: string
    }>
  }>
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const searchRequest: FlightSearchRequest = await req.json()
    
    console.log('Google Flights search request:', searchRequest)

    // Get Google Flights API key from Supabase secrets
    const GOOGLE_FLIGHT_KEY = Deno.env.get('GOOGLE_FLIGHT_KEY')
    
    if (!GOOGLE_FLIGHT_KEY) {
      console.error('GOOGLE_FLIGHT_KEY not found in Supabase secrets')
      
      // Return fallback data
      const fallbackData = generateFallbackFlightData(searchRequest)
      return new Response(
        JSON.stringify({
          success: true,
          data: fallbackData,
          source: 'fallback',
          message: 'Using fallback data - Google Flights API key not configured'
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200,
        },
      )
    }

    // Validate required parameters
    if (!searchRequest.origin || !searchRequest.destination || !searchRequest.departureDate) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Missing required parameters: origin, destination, and departureDate are required' 
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 400,
        },
      )
    }

    // Build Google Flights API request
    const flightData = await searchGoogleFlights(searchRequest, GOOGLE_FLIGHT_KEY)
    
    console.log(`Successfully processed Google Flights search. Found ${flightData.flights.length} flights.`)

    return new Response(
      JSON.stringify({
        success: true,
        data: flightData,
        source: 'google-flights',
        timestamp: new Date().toISOString()
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    )

  } catch (error) {
    console.error('Google Flights search error:', error)
    
    // Return fallback data on error
    const { origin, destination, departureDate } = await req.json().catch(() => ({ origin: '', destination: '', departureDate: '' }))
    const fallbackData = generateFallbackFlightData({ origin, destination, departureDate })
    
    return new Response(
      JSON.stringify({ 
        success: true,
        data: fallbackData,
        source: 'fallback',
        error: error.message,
        timestamp: new Date().toISOString()
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    )
  }
})

async function searchGoogleFlights(searchParams: FlightSearchRequest, apiKey: string) {
  try {
    // Google Flights API endpoint (Travel Partner API)
    const url = `https://www.googleapis.com/travel/v1/trips/search?key=${apiKey}`
    
    const requestBody = {
      request: {
        slice: [
          {
            origin: searchParams.origin,
            destination: searchParams.destination,
            date: searchParams.departureDate
          }
        ],
        passengers: {
          adultCount: searchParams.adults || 1,
          childCount: searchParams.children || 0,
          infantInLapCount: searchParams.infants || 0
        },
        solutions: 20,
        refundableOnly: false
      }
    }

    // Add return slice for round-trip
    if (searchParams.returnDate) {
      requestBody.request.slice.push({
        origin: searchParams.destination,
        destination: searchParams.origin,
        date: searchParams.returnDate
      })
    }

    console.log('Calling Google Flights API...')
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody)
    })

    if (!response.ok) {
      console.error(`Google Flights API error: ${response.status}`)
      throw new Error(`Google Flights API error: ${response.status}`)
    }

    const data = await response.json()
    
    // Process and format the response
    const flights = data.trips?.tripOption || []
    const formattedFlights = formatGoogleFlightResponse(flights, searchParams.currency || 'NGN')
    
    // Calculate summary
    const prices = formattedFlights.map(f => f.price.total)
    const summary = prices.length > 0 ? {
      cheapest: Math.min(...prices),
      average: Math.round(prices.reduce((a, b) => a + b, 0) / prices.length),
      mostExpensive: Math.max(...prices),
      totalResults: formattedFlights.length
    } : {
      cheapest: 0,
      average: 0,
      mostExpensive: 0,
      totalResults: 0
    }

    return {
      flights: formattedFlights,
      summary,
      searchParams: searchParams
    }
  } catch (error) {
    console.error('Google Flights API call failed:', error)
    throw error
  }
}

function formatGoogleFlightResponse(flights: any[], targetCurrency: string) {
  return flights.map((flight, index) => {
    const pricing = flight.pricing?.[0] || {}
    const price = convertToTargetCurrency(
      parseFloat(pricing.saleTotal?.replace(/[^\d.]/g, '') || '0'),
      pricing.saleTotalCurrency || 'USD',
      targetCurrency
    )

    const slices = flight.slice || []
    const outbound = slices[0]
    const returnFlight = slices[1]

    return {
      id: `google-${index}`,
      price: {
        total: price,
        currency: targetCurrency,
        originalPrice: pricing.saleTotal,
        originalCurrency: pricing.saleTotalCurrency
      },
      outbound: outbound ? {
        departure: {
          airport: outbound.segment?.[0]?.flight?.carrier + outbound.segment?.[0]?.flight?.number,
          time: outbound.segment?.[0]?.leg?.[0]?.departureTime,
          name: outbound.segment?.[0]?.leg?.[0]?.origin
        },
        arrival: {
          airport: outbound.segment?.[outbound.segment.length - 1]?.leg?.[0]?.destination,
          time: outbound.segment?.[outbound.segment.length - 1]?.leg?.[0]?.arrivalTime,
          name: outbound.segment?.[outbound.segment.length - 1]?.leg?.[0]?.destination
        },
        duration: outbound.duration || 0,
        stops: (outbound.segment?.length || 1) - 1,
        airline: outbound.segment?.[0]?.flight?.carrier || 'Unknown'
      } : null,
      return: returnFlight ? {
        departure: {
          airport: returnFlight.segment?.[0]?.flight?.carrier + returnFlight.segment?.[0]?.flight?.number,
          time: returnFlight.segment?.[0]?.leg?.[0]?.departureTime,
          name: returnFlight.segment?.[0]?.leg?.[0]?.origin
        },
        arrival: {
          airport: returnFlight.segment?.[returnFlight.segment.length - 1]?.leg?.[0]?.destination,
          time: returnFlight.segment?.[returnFlight.segment.length - 1]?.leg?.[0]?.arrivalTime,
          name: returnFlight.segment?.[returnFlight.segment.length - 1]?.leg?.[0]?.destination
        },
        duration: returnFlight.duration || 0,
        stops: (returnFlight.segment?.length || 1) - 1,
        airline: returnFlight.segment?.[0]?.flight?.carrier || 'Unknown'
      } : null
    }
  })
}

function convertToTargetCurrency(amount: number, fromCurrency: string, toCurrency: string): number {
  // Exchange rates to NGN (Nigerian Naira)
  const exchangeRates: { [key: string]: number } = {
    'USD': 1520,
    'EUR': 1650,
    'GBP': 1950,
    'NGN': 1,
    'CAD': 1120,
    'AUD': 1050,
    'JPY': 10.5,
    'CNY': 210
  }

  if (fromCurrency === toCurrency) {
    return Math.round(amount)
  }

  // Convert to NGN first, then to target currency
  const amountInNGN = amount * (exchangeRates[fromCurrency] || exchangeRates['USD'])
  const finalAmount = amountInNGN / (exchangeRates[toCurrency] || exchangeRates['NGN'])
  
  return Math.round(finalAmount)
}

function generateFallbackFlightData(searchParams: any) {
  const { origin, destination } = searchParams
  
  // Base prices in NGN
  const basePrice = getBasePriceForRoute(origin, destination)
  
  return {
    flights: [
      {
        id: 'fallback-1',
        price: {
          total: basePrice,
          currency: 'NGN',
          originalPrice: basePrice,
          originalCurrency: 'NGN'
        },
        outbound: {
          departure: {
            airport: origin,
            time: '08:00',
            name: origin
          },
          arrival: {
            airport: destination,
            time: '14:00',
            name: destination
          },
          duration: 360,
          stops: 0,
          airline: 'Major Airline'
        },
        return: searchParams.returnDate ? {
          departure: {
            airport: destination,
            time: '16:00',
            name: destination
          },
          arrival: {
            airport: origin,
            time: '22:00',
            name: origin
          },
          duration: 360,
          stops: 0,
          airline: 'Major Airline'
        } : null
      },
      {
        id: 'fallback-2',
        price: {
          total: Math.round(basePrice * 1.3),
          currency: 'NGN',
          originalPrice: Math.round(basePrice * 1.3),
          originalCurrency: 'NGN'
        },
        outbound: {
          departure: {
            airport: origin,
            time: '12:00',
            name: origin
          },
          arrival: {
            airport: destination,
            time: '19:00',
            name: destination
          },
          duration: 420,
          stops: 1,
          airline: 'Premium Airline'
        },
        return: searchParams.returnDate ? {
          departure: {
            airport: destination,
            time: '10:00',
            name: destination
          },
          arrival: {
            airport: origin,
            time: '17:00',
            name: origin
          },
          duration: 420,
          stops: 1,
          airline: 'Premium Airline'
        } : null
      }
    ],
    summary: {
      cheapest: basePrice,
      average: Math.round(basePrice * 1.15),
      mostExpensive: Math.round(basePrice * 1.3),
      totalResults: 2
    },
    searchParams: searchParams
  }
}

function getBasePriceForRoute(origin: string, destination: string): number {
  const routePrices: { [key: string]: { [key: string]: number } } = {
    'LOS': { // Lagos
      'LHR': 450000, // London
      'CDG': 480000, // Paris
      'DXB': 320000, // Dubai
      'JFK': 650000, // New York
      'NRT': 580000, // Tokyo
      'BKK': 420000, // Bangkok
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
  return originPrices[destination] || originPrices['default']
}