import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

interface HotelSearchRequest {
  destination: string
  checkIn: string
  checkOut: string
  adults?: number
  children?: number
  rooms?: number
  currency?: string
  priceRange?: 'budget' | 'midrange' | 'luxury' | 'all'
}

interface HotelOffer {
  id: string
  name: string
  rating: number
  price: {
    total: number
    currency: string
    perNight: number
  }
  location: {
    address: string
    distance: string
  }
  amenities: string[]
  images: string[]
  description: string
  cancellationPolicy: string
  bookingUrl: string
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const searchRequest: HotelSearchRequest = await req.json()
    
    console.log('Hotel search request:', searchRequest)

    // Get Hotel Requirements API key from Supabase secrets
    const HOTEL_REQUIREMENT_KEY = Deno.env.get('HOTEL_REQUIREMENT_KEY')
    
    if (!HOTEL_REQUIREMENT_KEY) {
      console.error('HOTEL_REQUIREMENT_KEY not found in Supabase secrets')
      
      // Return fallback data
      const fallbackData = generateFallbackHotelData(searchRequest)
      return new Response(
        JSON.stringify({
          success: true,
          data: fallbackData,
          source: 'fallback',
          message: 'Using fallback data - Hotel Requirements API key not configured'
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200,
        },
      )
    }

    // Validate required parameters
    if (!searchRequest.destination || !searchRequest.checkIn || !searchRequest.checkOut) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Missing required parameters: destination, checkIn, and checkOut are required' 
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 400,
        },
      )
    }

    // Search hotels using external API
    const hotelData = await searchHotels(searchRequest, HOTEL_REQUIREMENT_KEY)
    
    console.log(`Successfully processed hotel search. Found ${hotelData.hotels.length} hotels.`)

    return new Response(
      JSON.stringify({
        success: true,
        data: hotelData,
        source: 'hotel-api',
        timestamp: new Date().toISOString()
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    )

  } catch (error) {
    console.error('Hotel search error:', error)
    
    // Return fallback data on error
    const searchRequest = await req.json().catch(() => ({ destination: '', checkIn: '', checkOut: '' }))
    const fallbackData = generateFallbackHotelData(searchRequest)
    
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

async function searchHotels(searchRequest: HotelSearchRequest, apiKey: string) {
  try {
    // Example API call to hotel booking service (like Booking.com API or Hotels.com API)
    const url = `https://api.booking.com/v1/hotels/search?key=${apiKey}`
    
    const requestBody = {
      destination: searchRequest.destination,
      checkin: searchRequest.checkIn,
      checkout: searchRequest.checkOut,
      adults: searchRequest.adults || 2,
      children: searchRequest.children || 0,
      rooms: searchRequest.rooms || 1,
      currency: searchRequest.currency || 'NGN',
      limit: 20
    }

    console.log('Calling Hotel Search API...')
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify(requestBody)
    })

    if (!response.ok) {
      console.error(`Hotel Search API error: ${response.status}`)
      throw new Error(`Hotel Search API error: ${response.status}`)
    }

    const data = await response.json()
    
    // Process and format the response
    const hotels = data.hotels || []
    const formattedHotels = formatHotelResponse(hotels, searchRequest)
    
    // Calculate summary
    const prices = formattedHotels.map(h => h.price.perNight)
    const summary = prices.length > 0 ? {
      cheapest: Math.min(...prices),
      average: Math.round(prices.reduce((a, b) => a + b, 0) / prices.length),
      mostExpensive: Math.max(...prices),
      totalResults: formattedHotels.length
    } : {
      cheapest: 0,
      average: 0,
      mostExpensive: 0,
      totalResults: 0
    }

    return {
      hotels: formattedHotels,
      summary,
      searchParams: searchRequest
    }
  } catch (error) {
    console.error('Hotel Search API call failed:', error)
    throw error
  }
}

function formatHotelResponse(hotels: any[], searchRequest: HotelSearchRequest): HotelOffer[] {
  return hotels.map((hotel, index) => {
    const nights = calculateNights(searchRequest.checkIn, searchRequest.checkOut)
    const pricePerNight = convertToNGN(hotel.price?.amount || 50, hotel.price?.currency || 'USD')
    
    return {
      id: hotel.id || `hotel-${index}`,
      name: hotel.name || `Hotel ${index + 1}`,
      rating: hotel.rating || 4.0,
      price: {
        total: pricePerNight * nights,
        currency: 'NGN',
        perNight: pricePerNight
      },
      location: {
        address: hotel.address || `${searchRequest.destination} City Center`,
        distance: hotel.distance || '0.5 km from city center'
      },
      amenities: hotel.amenities || [
        'Free WiFi',
        'Air Conditioning',
        'Restaurant',
        '24-hour Reception'
      ],
      images: hotel.images || [
        'https://images.pexels.com/photos/164595/pexels-photo-164595.jpeg?auto=compress&cs=tinysrgb&w=400'
      ],
      description: hotel.description || 'Comfortable accommodation with modern amenities',
      cancellationPolicy: hotel.cancellationPolicy || 'Free cancellation up to 24 hours before check-in',
      bookingUrl: hotel.bookingUrl || `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(searchRequest.destination)}`
    }
  })
}

function calculateNights(checkIn: string, checkOut: string): number {
  const checkInDate = new Date(checkIn)
  const checkOutDate = new Date(checkOut)
  const diffTime = checkOutDate.getTime() - checkInDate.getTime()
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  return Math.max(1, diffDays)
}

function convertToNGN(amount: number, currency: string): number {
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

function generateFallbackHotelData(searchRequest: HotelSearchRequest) {
  const destination = searchRequest.destination || 'Unknown Destination'
  const nights = searchRequest.checkIn && searchRequest.checkOut 
    ? calculateNights(searchRequest.checkIn, searchRequest.checkOut)
    : 1

  // Base prices per night in NGN based on destination
  const basePrices = getBasePricesForDestination(destination)
  
  const hotels: HotelOffer[] = [
    {
      id: 'fallback-budget-1',
      name: `Budget Inn ${destination}`,
      rating: 3.5,
      price: {
        total: basePrices.budget * nights,
        currency: 'NGN',
        perNight: basePrices.budget
      },
      location: {
        address: `${destination} City Center`,
        distance: '1.2 km from city center'
      },
      amenities: ['Free WiFi', 'Air Conditioning', '24-hour Reception'],
      images: ['https://images.pexels.com/photos/164595/pexels-photo-164595.jpeg?auto=compress&cs=tinysrgb&w=400'],
      description: 'Clean and comfortable budget accommodation with essential amenities',
      cancellationPolicy: 'Free cancellation up to 24 hours before check-in',
      bookingUrl: `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(destination)}`
    },
    {
      id: 'fallback-midrange-1',
      name: `${destination} Plaza Hotel`,
      rating: 4.2,
      price: {
        total: basePrices.midrange * nights,
        currency: 'NGN',
        perNight: basePrices.midrange
      },
      location: {
        address: `${destination} Business District`,
        distance: '0.8 km from city center'
      },
      amenities: ['Free WiFi', 'Air Conditioning', 'Restaurant', 'Fitness Center', 'Room Service'],
      images: ['https://images.pexels.com/photos/271624/pexels-photo-271624.jpeg?auto=compress&cs=tinysrgb&w=400'],
      description: 'Modern hotel with excellent service and convenient location',
      cancellationPolicy: 'Free cancellation up to 48 hours before check-in',
      bookingUrl: `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(destination)}`
    },
    {
      id: 'fallback-luxury-1',
      name: `Grand ${destination} Resort`,
      rating: 4.8,
      price: {
        total: basePrices.luxury * nights,
        currency: 'NGN',
        perNight: basePrices.luxury
      },
      location: {
        address: `${destination} Premium District`,
        distance: '0.3 km from city center'
      },
      amenities: [
        'Free WiFi', 'Air Conditioning', 'Restaurant', 'Spa', 'Pool', 
        'Concierge', 'Room Service', 'Valet Parking', 'Business Center'
      ],
      images: ['https://images.pexels.com/photos/338504/pexels-photo-338504.jpeg?auto=compress&cs=tinysrgb&w=400'],
      description: 'Luxury accommodation with world-class amenities and exceptional service',
      cancellationPolicy: 'Free cancellation up to 72 hours before check-in',
      bookingUrl: `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(destination)}`
    }
  ]

  const prices = hotels.map(h => h.price.perNight)
  
  return {
    hotels,
    summary: {
      cheapest: Math.min(...prices),
      average: Math.round(prices.reduce((a, b) => a + b, 0) / prices.length),
      mostExpensive: Math.max(...prices),
      totalResults: hotels.length
    },
    searchParams: searchRequest
  }
}

function getBasePricesForDestination(destination: string): { budget: number; midrange: number; luxury: number } {
  const destLower = destination.toLowerCase()
  
  // Price multipliers based on destination cost of living
  const priceMultipliers: { [key: string]: number } = {
    // Expensive destinations
    'london': 2.5,
    'paris': 2.3,
    'new york': 3.0,
    'tokyo': 2.8,
    'sydney': 2.6,
    'zurich': 3.2,
    'singapore': 2.4,
    'hong kong': 2.7,
    
    // Moderate destinations
    'dubai': 1.8,
    'barcelona': 1.6,
    'rome': 1.5,
    'amsterdam': 2.0,
    'berlin': 1.4,
    'prague': 1.2,
    'budapest': 1.0,
    'istanbul': 1.1,
    
    // Budget-friendly destinations
    'bangkok': 0.6,
    'mumbai': 0.4,
    'cairo': 0.5,
    'marrakech': 0.7,
    'budapest': 0.8,
    'prague': 0.9,
    'krakow': 0.7,
    'lisbon': 1.1,
    
    // African destinations
    'lagos': 1.0,
    'accra': 0.8,
    'nairobi': 0.7,
    'cape town': 0.9,
    'casablanca': 0.6,
    'tunis': 0.5,
    'addis ababa': 0.4,
    'kampala': 0.5,
    'dar es salaam': 0.6,
    'kigali': 0.7
  }
  
  const multiplier = Object.keys(priceMultipliers).find(key => 
    destLower.includes(key)
  ) ? priceMultipliers[Object.keys(priceMultipliers).find(key => destLower.includes(key))!] : 1.0
  
  // Base prices in NGN per night
  const baseBudget = 15000
  const baseMidrange = 45000
  const baseLuxury = 120000
  
  return {
    budget: Math.round(baseBudget * multiplier),
    midrange: Math.round(baseMidrange * multiplier),
    luxury: Math.round(baseLuxury * multiplier)
  }
}