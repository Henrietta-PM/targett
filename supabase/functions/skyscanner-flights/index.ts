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
  cabinClass?: 'economy' | 'premium_economy' | 'business' | 'first'
  currency?: string
}

interface SkyscannerFlightOffer {
  id: string
  price: {
    amount: number
    currency: string
  }
  legs: Array<{
    origin: {
      id: string
      name: string
      displayCode: string
    }
    destination: {
      id: string
      name: string
      displayCode: string
    }
    departure: string
    arrival: string
    duration: number
    carriers: Array<{
      id: string
      name: string
      imageUrl: string
    }>
    segments: Array<{
      origin: {
        flightPlaceId: string
        displayCode: string
        name: string
      }
      destination: {
        flightPlaceId: string
        displayCode: string
        name: string
      }
      departure: string
      arrival: string
      duration: number
      flightNumber: string
      marketingCarrier: {
        id: string
        name: string
      }
    }>
  }>
}

// Cache for access tokens
let cachedToken: { token: string; expiresAt: number } | null = null

async function getSkyscannerAccessToken(): Promise<string> {
  const SKYSCANNER_API_KEY = Deno.env.get('SKYSCANNER_API_KEY')
  
  if (!SKYSCANNER_API_KEY) {
    throw new Error('Skyscanner API key not configured. Please set SKYSCANNER_API_KEY in Supabase secrets.')
  }

  // Check if we have a valid cached token
  if (cachedToken && cachedToken.expiresAt > Date.now()) {
    console.log('Using cached Skyscanner token')
    return cachedToken.token
  }

  console.log('Requesting new Skyscanner access token...')

  const tokenResponse = await fetch('https://partners.api.skyscanner.net/apiservices/v3/authn/oauth/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: SKYSCANNER_API_KEY,
      scope: 'flights'
    }),
  })

  if (!tokenResponse.ok) {
    const errorText = await tokenResponse.text()
    console.error(`Skyscanner token request failed: ${tokenResponse.status} - ${errorText}`)
    throw new Error(`Failed to get Skyscanner access token: ${tokenResponse.status}`)
  }

  const tokenData = await tokenResponse.json()
  
  // Cache the token (expires in seconds, convert to milliseconds and subtract 5 minutes for safety)
  cachedToken = {
    token: tokenData.access_token,
    expiresAt: Date.now() + (tokenData.expires_in - 300) * 1000
  }

  console.log('New Skyscanner access token obtained and cached')
  return tokenData.access_token
}

async function searchFlights(searchParams: FlightSearchRequest): Promise<SkyscannerFlightOffer[]> {
  const accessToken = await getSkyscannerAccessToken()

  // Build the search request body
  const searchBody = {
    query: {
      market: 'NG', // Nigeria market
      locale: 'en-US',
      currency: searchParams.currency || 'NGN',
      queryLegs: [
        {
          originPlaceId: { iata: searchParams.origin },
          destinationPlaceId: { iata: searchParams.destination },
          date: {
            year: parseInt(searchParams.departureDate.split('-')[0]),
            month: parseInt(searchParams.departureDate.split('-')[1]),
            day: parseInt(searchParams.departureDate.split('-')[2])
          }
        }
      ],
      cabinClass: searchParams.cabinClass?.toUpperCase() || 'ECONOMY',
      adults: searchParams.adults || 1,
      children: searchParams.children || 0,
      infants: searchParams.infants || 0
    }
  }

  // Add return leg for round-trip
  if (searchParams.returnDate) {
    searchBody.query.queryLegs.push({
      originPlaceId: { iata: searchParams.destination },
      destinationPlaceId: { iata: searchParams.origin },
      date: {
        year: parseInt(searchParams.returnDate.split('-')[0]),
        month: parseInt(searchParams.returnDate.split('-')[1]),
        day: parseInt(searchParams.returnDate.split('-')[2])
      }
    })
  }

  console.log('Searching flights with Skyscanner API...')

  const flightResponse = await fetch(
    'https://partners.api.skyscanner.net/apiservices/v3/flights/live/search/create',
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(searchBody)
    }
  )

  if (!flightResponse.ok) {
    const errorText = await flightResponse.text()
    console.error(`Skyscanner flight search failed: ${flightResponse.status} - ${errorText}`)
    
    // Handle specific error codes
    if (flightResponse.status === 401) {
      // Token might be expired, clear cache and retry once
      cachedToken = null
      console.log('Token expired, retrying with new token...')
      return await searchFlights(searchParams) // Recursive retry
    }
    
    throw new Error(`Flight search failed: ${flightResponse.status} - ${errorText}`)
  }

  const flightData = await flightResponse.json()
  console.log(`Found ${flightData.content?.results?.itineraries?.length || 0} flight offers`)
  
  return flightData.content?.results?.itineraries || []
}

function convertToNGN(amount: number, currency: string): number {
  // Exchange rates (in a real app, fetch from a currency API)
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

  const rate = exchangeRates[currency] || exchangeRates['USD']
  return Math.round(amount * rate)
}

function formatFlightResponse(flights: SkyscannerFlightOffer[]) {
  return flights.map(flight => {
    const price = flight.price
    const priceInNGN = convertToNGN(price.amount, price.currency)
    
    // Get outbound and return legs
    const outbound = flight.legs[0]
    const returnFlight = flight.legs[1]
    
    return {
      id: flight.id,
      price: {
        total: priceInNGN,
        currency: 'NGN',
        originalPrice: price.amount,
        originalCurrency: price.currency
      },
      outbound: {
        departure: {
          airport: outbound.origin.displayCode,
          time: outbound.departure,
          name: outbound.origin.name
        },
        arrival: {
          airport: outbound.destination.displayCode,
          time: outbound.arrival,
          name: outbound.destination.name
        },
        duration: outbound.duration,
        stops: outbound.segments.length - 1,
        airline: outbound.carriers[0]?.name || 'Unknown',
        segments: outbound.segments
      },
      return: returnFlight ? {
        departure: {
          airport: returnFlight.origin.displayCode,
          time: returnFlight.departure,
          name: returnFlight.origin.name
        },
        arrival: {
          airport: returnFlight.destination.displayCode,
          time: returnFlight.arrival,
          name: returnFlight.destination.name
        },
        duration: returnFlight.duration,
        stops: returnFlight.segments.length - 1,
        airline: returnFlight.carriers[0]?.name || 'Unknown',
        segments: returnFlight.segments
      } : null
    }
  })
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const searchRequest: FlightSearchRequest = await req.json()
    
    console.log('Skyscanner flight search request:', searchRequest)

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

    // Validate date format (YYYY-MM-DD)
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/
    if (!dateRegex.test(searchRequest.departureDate)) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Invalid departure date format. Use YYYY-MM-DD' 
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 400,
        },
      )
    }

    if (searchRequest.returnDate && !dateRegex.test(searchRequest.returnDate)) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Invalid return date format. Use YYYY-MM-DD' 
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 400,
        },
      )
    }

    // Search flights using Skyscanner API
    const flights = await searchFlights(searchRequest)
    
    // Format response for frontend consumption
    const formattedFlights = formatFlightResponse(flights)
    
    // Calculate summary statistics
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

    console.log(`Successfully processed Skyscanner flight search. Found ${formattedFlights.length} flights.`)

    return new Response(
      JSON.stringify({
        success: true,
        data: {
          flights: formattedFlights,
          summary,
          searchParams: searchRequest,
          timestamp: new Date().toISOString()
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    )

  } catch (error) {
    console.error('Skyscanner flight search error:', error)
    
    let errorMessage = 'Flight search failed'
    let statusCode = 500

    if (error.message.includes('API key not configured')) {
      errorMessage = 'Flight search service not configured'
      statusCode = 503
    } else if (error.message.includes('Failed to get Skyscanner access token')) {
      errorMessage = 'Authentication failed with flight search service'
      statusCode = 503
    } else if (error.message.includes('Flight search failed: 400')) {
      errorMessage = 'Invalid search parameters'
      statusCode = 400
    } else if (error.message.includes('Flight search failed: 429')) {
      errorMessage = 'Too many requests. Please try again later.'
      statusCode = 429
    }

    return new Response(
      JSON.stringify({ 
        success: false, 
        error: errorMessage,
        details: error.message,
        timestamp: new Date().toISOString()
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: statusCode,
      },
    )
  }
})