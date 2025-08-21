const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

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

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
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
    // Use Booking.com API or Hotels.com API for hotel search
    const url = `https://booking-com.p.rapidapi.com/v1/hotels/search?key=${apiKey}`
    
    const requestBody = {
      dest_id: await getDestinationId(searchRequest.destination),
      dest_type: 'city',
      checkin_date: searchRequest.checkIn,
      checkout_date: searchRequest.checkOut,
      adults_number: searchRequest.adults || 2,
      children_number: searchRequest.children || 0,
      room_number: searchRequest.rooms || 1,
      currency: searchRequest.currency || 'NGN',
      locale: 'en-gb',
      order_by: 'popularity',
      filter_by_currency: searchRequest.currency || 'NGN',
      include_adjacency: true,
      page_number: 0,
      units: 'metric'
    }

    console.log('Calling Hotel Search API...')
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'X-RapidAPI-Key': apiKey,
        'X-RapidAPI-Host': 'booking-com.p.rapidapi.com'
      }
    })

    if (!response.ok) {
      console.error(`Hotel Search API error: ${response.status}`)
      const errorText = await response.text()
      console.error('API error details:', errorText)
      throw new Error(`Hotel Search API error: ${response.status}`)
    }

    const data = await response.json()
    
    // Process and format the response
    const hotels = data.result || []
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

async function getDestinationId(destination: string): Promise<string> {
  // In a real implementation, this would call Booking.com's destination API
  // For now, return a mock destination ID
  const destinationIds: { [key: string]: string } = {
    'london': '-2601889',
    'paris': '-1456928',
    'dubai': '-782831',
    'new york': '-2092174',
    'tokyo': '-246227',
    'bangkok': '-3414440',
    'singapore': '-73635',
    'sydney': '-1603135',
    'rome': '-126693',
    'barcelona': '-372490',
    'amsterdam': '-2140479',
    'istanbul': '-755070',
    'cairo': '-290692',
    'mumbai': '-2092174',
    'lagos': '-394733',
    'accra': '-394733',
    'nairobi': '-1003668',
    'cape town': '-1217916',
    'casablanca': '-290692',
    'marrakech': '-290692'
  }

  const destKey = Object.keys(destinationIds).find(key => 
    destination.toLowerCase().includes(key.toLowerCase())
  )
  
  return destinationIds[destKey || 'london'] || '-2601889'
}

function formatHotelResponse(hotels: any[], searchRequest: HotelSearchRequest): HotelOffer[] {
  return hotels.slice(0, 20).map((hotel, index) => {
    const nights = calculateNights(searchRequest.checkIn, searchRequest.checkOut)
    const pricePerNight = hotel.min_total_price ? 
      convertToNGN(hotel.min_total_price / nights, hotel.currency_code || 'USD') :
      convertToNGN(hotel.price_breakdown?.gross_price || 50, hotel.currency_code || 'USD')
    
    return {
      id: hotel.hotel_id || `hotel-${index}`,
      name: hotel.hotel_name || `Hotel ${index + 1}`,
      rating: hotel.review_score || 4.0,
      price: {
        total: pricePerNight * nights,
        currency: 'NGN',
        perNight: pricePerNight
      },
      location: {
        address: hotel.address || `${searchRequest.destination} City Center`,
        distance: hotel.distance_to_cc ? `${hotel.distance_to_cc} km from city center` : '0.5 km from city center'
      },
      amenities: hotel.hotel_facilities?.slice(0, 6) || [
        'Free WiFi',
        'Air Conditioning',
        'Restaurant',
        '24-hour Reception',
        'Room Service',
        'Parking'
      ],
      images: hotel.max_photo_url ? [hotel.max_photo_url] : [
        'https://images.pexels.com/photos/164595/pexels-photo-164595.jpeg?auto=compress&cs=tinysrgb&w=400'
      ],
      description: hotel.hotel_name_trans || hotel.hotel_name || 'Comfortable accommodation with modern amenities',
      cancellationPolicy: hotel.is_free_cancellable ? 
        'Free cancellation up to 24 hours before check-in' : 
        'Non-refundable rate',
      bookingUrl: hotel.url || `https://www.booking.com/hotel/${hotel.hotel_id || 'search'}.html`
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
    'CNY': 210,
    'AED': 414,
    'THB': 44,
    'SGD': 1130,
    'ZAR': 85,
    'KES': 12,
    'GHS': 95,
    'MAD': 155, // Moroccan Dirham
    'EGP': 48   // Egyptian Pound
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
      amenities: ['Free WiFi', 'Air Conditioning', '24-hour Reception', 'Breakfast'],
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
      amenities: ['Free WiFi', 'Air Conditioning', 'Restaurant', 'Fitness Center', 'Room Service', 'Pool'],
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
        'Concierge', 'Room Service', 'Valet Parking', 'Business Center', 'Gym'
      ],
      images: ['https://images.pexels.com/photos/338504/pexels-photo-338504.jpeg?auto=compress&cs=tinysrgb&w=400'],
      description: 'Luxury accommodation with world-class amenities and exceptional service',
      cancellationPolicy: 'Free cancellation up to 72 hours before check-in',
      bookingUrl: `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(destination)}`
    },
    {
      id: 'fallback-boutique-1',
      name: `${destination} Boutique Hotel`,
      rating: 4.5,
      price: {
        total: Math.round((basePrices.midrange + basePrices.luxury) / 2) * nights,
        currency: 'NGN',
        perNight: Math.round((basePrices.midrange + basePrices.luxury) / 2)
      },
      location: {
        address: `${destination} Historic Quarter`,
        distance: '0.6 km from city center'
      },
      amenities: ['Free WiFi', 'Air Conditioning', 'Restaurant', 'Bar', 'Concierge', 'Unique Design'],
      images: ['https://images.pexels.com/photos/271639/pexels-photo-271639.jpeg?auto=compress&cs=tinysrgb&w=400'],
      description: 'Stylish boutique hotel with personalized service and unique character',
      cancellationPolicy: 'Free cancellation up to 48 hours before check-in',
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
  
  // Price multipliers based on destination cost of living and tourism level
  const priceMultipliers: { [key: string]: number } = {
    // Very expensive destinations
    'london': 3.0,
    'paris': 2.8,
    'new york': 3.5,
    'tokyo': 3.2,
    'sydney': 3.0,
    'zurich': 4.0,
    'singapore': 2.6,
    'hong kong': 3.1,
    'dubai': 2.4,
    
    // Expensive destinations
    'barcelona': 2.0,
    'rome': 1.8,
    'amsterdam': 2.5,
    'berlin': 1.7,
    'madrid': 1.6,
    'vienna': 1.9,
    'stockholm': 2.3,
    'copenhagen': 2.7,
    
    // Moderate destinations
    'prague': 1.2,
    'budapest': 1.0,
    'istanbul': 1.1,
    'athens': 1.3,
    'lisbon': 1.4,
    'warsaw': 1.0,
    'krakow': 0.9,
    'bucharest': 0.8,
    
    // Budget-friendly destinations
    'bangkok': 0.6,
    'mumbai': 0.4,
    'cairo': 0.5,
    'marrakech': 0.7,
    'tunis': 0.5,
    'casablanca': 0.6,
    'ho chi minh': 0.5,
    'hanoi': 0.5,
    'phnom penh': 0.4,
    'vientiane': 0.4,
    
    // African destinations
    'lagos': 1.0,
    'abuja': 1.1,
    'accra': 0.8,
    'nairobi': 0.7,
    'cape town': 0.9,
    'johannesburg': 0.8,
    'addis ababa': 0.4,
    'kampala': 0.5,
    'dar es salaam': 0.6,
    'kigali': 0.7,
    'lusaka': 0.6,
    'harare': 0.5,
    'maputo': 0.6,
    'luanda': 1.5,
    'kinshasa': 0.8,
    'libreville': 1.2,
    'douala': 0.9,
    'yaounde': 0.8,
    'bamako': 0.6,
    'ouagadougou': 0.5,
    'niamey': 0.6,
    'ndjamena': 0.7,
    'bangui': 0.8,
    'malabo': 1.0,
    'sao tome': 0.9,
    'praia': 0.8,
    'bissau': 0.5,
    'conakry': 0.6,
    'freetown': 0.5,
    'monrovia': 0.6,
    'banjul': 0.5,
    'dakar': 0.8,
    'nouakchott': 0.6,
    'rabat': 0.7,
    'algiers': 0.6,
    'tripoli': 0.8,
    'khartoum': 0.4,
    'asmara': 0.5,
    'djibouti': 0.9,
    'mogadishu': 0.6,
    'antananarivo': 0.5,
    'port louis': 1.2,
    'victoria': 2.0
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