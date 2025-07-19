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
  travelClass?: 'ECONOMY' | 'PREMIUM_ECONOMY' | 'BUSINESS' | 'FIRST'
  currencyCode?: string
}

interface AmadeusTokenResponse {
  access_token: string
  token_type: string
  expires_in: number
}

interface FlightOffer {
  id: string
  price: {
    currency: string
    total: string
    base: string
    fees: Array<{
      amount: string
      type: string
    }>
  }
  itineraries: Array<{
    duration: string
    segments: Array<{
      departure: {
        iataCode: string
        terminal?: string
        at: string
      }
      arrival: {
        iataCode: string
        terminal?: string
        at: string
      }
      carrierCode: string
      number: string
      aircraft: {
        code: string
      }
      duration: string
    }>
  }>
  travelerPricings: Array<{
    travelerId: string
    fareOption: string
    travelerType: string
    price: {
      currency: string
      total: string
      base: string
    }
    fareDetailsBySegment: Array<{
      segmentId: string
      cabin: string
      fareBasis: string
      class: string
    }>
  }>
}

// Cache for access tokens
let cachedToken: { token: string; expiresAt: number } | null = null

async function getAmadeusAccessToken(): Promise<string> {
  const AMADEUS_CLIENT_ID = Deno.env.get('AMADEUS_CLIENT_ID')
  const AMADEUS_CLIENT_SECRET = Deno.env.get('AMADEUS_CLIENT_SECRET')
  const AMADEUS_BASE_URL = Deno.env.get('AMADEUS_BASE_URL') || 'https://test.api.amadeus.com'

  if (!AMADEUS_CLIENT_ID || !AMADEUS_CLIENT_SECRET) {
    throw new Error('Amadeus API credentials not configured. Please set AMADEUS_CLIENT_ID and AMADEUS_CLIENT_SECRET in Supabase secrets.')
  }

  // Check if we have a valid cached token
  if (cachedToken && cachedToken.expiresAt > Date.now()) {
    console.log('Using cached Amadeus token')
    return cachedToken.token
  }

  console.log('Requesting new Amadeus access token...')

  const tokenResponse = await fetch(`${AMADEUS_BASE_URL}/v1/security/oauth2/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: AMADEUS_CLIENT_ID,
      client_secret: AMADEUS_CLIENT_SECRET,
    }),
  })

  if (!tokenResponse.ok) {
    const errorText = await tokenResponse.text()
    console.error(`Amadeus token request failed: ${tokenResponse.status} - ${errorText}`)
    throw new Error(`Failed to get Amadeus access token: ${tokenResponse.status}`)
  }

  const tokenData: AmadeusTokenResponse = await tokenResponse.json()
  
  // Cache the token (expires in seconds, convert to milliseconds and subtract 5 minutes for safety)
  cachedToken = {
    token: tokenData.access_token,
    expiresAt: Date.now() + (tokenData.expires_in - 300) * 1000
  }

  console.log('New Amadeus access token obtained and cached')
  return tokenData.access_token
}

async function searchFlights(searchParams: FlightSearchRequest): Promise<FlightOffer[]> {
  const accessToken = await getAmadeusAccessToken()
  const AMADEUS_BASE_URL = Deno.env.get('AMADEUS_BASE_URL') || 'https://test.api.amadeus.com'

  // Build query parameters
  const params = new URLSearchParams({
    originLocationCode: searchParams.origin,
    destinationLocationCode: searchParams.destination,
    departureDate: searchParams.departureDate,
    adults: (searchParams.adults || 1).toString(),
    currencyCode: searchParams.currencyCode || 'USD',
    max: '10' // Limit results for performance
  })

  // Add return date for round-trip
  if (searchParams.returnDate) {
    params.append('returnDate', searchParams.returnDate)
  }

  // Add optional parameters
  if (searchParams.children) {
    params.append('children', searchParams.children.toString())
  }
  if (searchParams.infants) {
    params.append('infants', searchParams.infants.toString())
  }
  if (searchParams.travelClass) {
    params.append('travelClass', searchParams.travelClass)
  }

  console.log('Searching flights with params:', params.toString())

  const flightResponse = await fetch(
    `${AMADEUS_BASE_URL}/v2/shopping/flight-offers?${params.toString()}`,
    {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    }
  )

  if (!flightResponse.ok) {
    const errorText = await flightResponse.text()
    console.error(`Amadeus flight search failed: ${flightResponse.status} - ${errorText}`)
    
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
  console.log(`Found ${flightData.data?.length || 0} flight offers`)
  
  return flightData.data || []
}

function convertToNGN(amount: string, currency: string): number {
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
  return Math.round(parseFloat(amount) * rate)
}

function formatFlightResponse(flights: FlightOffer[]) {
  return flights.map(flight => {
    const price = flight.price
    const priceInNGN = convertToNGN(price.total, price.currency)
    
    // Get outbound and return segments
    const outbound = flight.itineraries[0]
    const returnFlight = flight.itineraries[1]
    
    // Get airline info from first segment
    const firstSegment = outbound.segments[0]
    const lastSegment = outbound.segments[outbound.segments.length - 1]
    
    return {
      id: flight.id,
      price: {
        total: priceInNGN,
        currency: 'NGN',
        originalPrice: price.total,
        originalCurrency: price.currency
      },
      outbound: {
        departure: {
          airport: firstSegment.departure.iataCode,
          time: firstSegment.departure.at,
          terminal: firstSegment.departure.terminal
        },
        arrival: {
          airport: lastSegment.arrival.iataCode,
          time: lastSegment.arrival.at,
          terminal: lastSegment.arrival.terminal
        },
        duration: outbound.duration,
        stops: outbound.segments.length - 1,
        airline: firstSegment.carrierCode,
        flightNumber: firstSegment.number
      },
      return: returnFlight ? {
        departure: {
          airport: returnFlight.segments[0].departure.iataCode,
          time: returnFlight.segments[0].departure.at,
          terminal: returnFlight.segments[0].departure.terminal
        },
        arrival: {
          airport: returnFlight.segments[returnFlight.segments.length - 1].arrival.iataCode,
          time: returnFlight.segments[returnFlight.segments.length - 1].arrival.at,
          terminal: returnFlight.segments[returnFlight.segments.length - 1].arrival.terminal
        },
        duration: returnFlight.duration,
        stops: returnFlight.segments.length - 1,
        airline: returnFlight.segments[0].carrierCode,
        flightNumber: returnFlight.segments[0].number
      } : null,
      cabin: flight.travelerPricings[0]?.fareDetailsBySegment[0]?.cabin || 'ECONOMY',
      bookingClass: flight.travelerPricings[0]?.fareDetailsBySegment[0]?.class || 'Y'
    }
  })
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const searchRequest: FlightSearchRequest = await req.json()
    
    console.log('Flight search request:', searchRequest)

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

    // Search flights using Amadeus API
    const flights = await searchFlights(searchRequest)
    
    // Format response for frontend consumption
    const formattedFlights = formatFlightResponse(flights)
    
    // Calculate summary statistics
    const prices = formattedFlights.map(f => f.price.total)
    const summary = {
      cheapest: Math.min(...prices),
      average: Math.round(prices.reduce((a, b) => a + b, 0) / prices.length),
      mostExpensive: Math.max(...prices),
      totalResults: formattedFlights.length
    }

    console.log(`Successfully processed flight search. Found ${formattedFlights.length} flights.`)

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
    console.error('Amadeus flight search error:', error)
    
    let errorMessage = 'Flight search failed'
    let statusCode = 500

    if (error.message.includes('credentials not configured')) {
      errorMessage = 'Flight search service not configured'
      statusCode = 503
    } else if (error.message.includes('Failed to get Amadeus access token')) {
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