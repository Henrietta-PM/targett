import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

interface TravelSearchRequest {
  destination: string
  origin: string
  travelDate?: string
  duration?: number
  searchType: 'flights' | 'visa' | 'accommodation' | 'activities' | 'comprehensive' | 'itinerary'
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { destination, origin, travelDate, duration, searchType }: TravelSearchRequest = await req.json()
    
    // Use the API key from environment or fallback
    const GEMINI_API_KEY = Deno.env.get('GEMINI_API_KEY') || 'AIzaSyBeVoIjvpM_KRizUBMZuYrlOLcYmKwAwdo'
    
    console.log(`Processing ${searchType} search for ${destination} from ${origin}`)

    let prompt = generatePrompt(searchType, destination, origin, travelDate, duration)

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: prompt
          }]
        }],
        generationConfig: {
          temperature: 0.2,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 4096,
        },
        safetySettings: [
          {
            category: "HARM_CATEGORY_HARASSMENT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE"
          },
          {
            category: "HARM_CATEGORY_HATE_SPEECH",
            threshold: "BLOCK_MEDIUM_AND_ABOVE"
          }
        ]
      }),
    })

    if (!response.ok) {
      console.error(`Gemini API error: ${response.status} - ${response.statusText}`)
      throw new Error(`Gemini API error: ${response.status}`)
    }

    const data = await response.json()
    const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text

    if (!generatedText) {
      throw new Error('No response from Gemini API')
    }

    console.log('Gemini response received, parsing JSON...')

    // Parse the JSON response
    let parsedData
    try {
      // Clean the response to extract JSON
      const cleanedText = generatedText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
      const jsonMatch = cleanedText.match(/\{[\s\S]*\}/)
      
      if (jsonMatch) {
        parsedData = JSON.parse(jsonMatch[0])
      } else {
        // Try parsing the entire cleaned text
        parsedData = JSON.parse(cleanedText)
      }
    } catch (parseError) {
      console.error('Failed to parse Gemini response:', generatedText)
      console.error('Parse error:', parseError)
      
      // Return fallback data based on search type
      parsedData = getFallbackData(searchType, destination, origin)
    }

    console.log('Successfully processed travel search request')

    return new Response(
      JSON.stringify({
        success: true,
        data: parsedData,
        searchType,
        destination,
        origin,
        timestamp: new Date().toISOString()
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    )

  } catch (error) {
    console.error('Travel search error:', error)
    
    // Return fallback data on error
    const fallbackData = getFallbackData('comprehensive', 'Unknown', 'Unknown')
    
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message,
        fallback: fallbackData,
        timestamp: new Date().toISOString()
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200, // Return 200 with fallback data instead of error
      },
    )
  }
})

function generatePrompt(searchType: string, destination: string, origin: string, travelDate?: string, duration?: number): string {
  const dateInfo = travelDate ? ` for travel on ${travelDate}` : ''
  const durationInfo = duration ? ` for ${duration} days` : ''
  
  switch (searchType) {
    case 'flights':
      return `Find current flight prices from ${origin} to ${destination}${dateInfo}. 
      Search real data from Skyscanner, Google Flights, Kayak, and major airlines.
      Include economy, business, and first class prices in USD.
      
      Return ONLY valid JSON in this exact format:
      {
        "economy": 500,
        "business": 1200,
        "firstClass": 2500,
        "currency": "USD",
        "source": "Real flight data",
        "lastUpdated": "${new Date().toISOString()}"
      }`
      
    case 'visa':
      return `Find current visa requirements and costs for travelers from ${origin} to ${destination}.
      Check official embassy websites and visa service providers.
      Include processing times and requirements.
      
      Return ONLY valid JSON in this exact format:
      {
        "required": true,
        "cost": 50,
        "currency": "USD",
        "processingDays": 7,
        "requirements": ["Valid passport", "Application form", "Photos"],
        "source": "Official embassy data"
      }`
      
    case 'accommodation':
      return `Find current accommodation prices in ${destination}${dateInfo}${durationInfo}.
      Search Booking.com, Hotels.com, Airbnb for budget, mid-range, and luxury options.
      Prices should be per night in USD.
      
      Return ONLY valid JSON in this exact format:
      {
        "budget": 30,
        "midRange": 80,
        "luxury": 200,
        "currency": "USD",
        "perNight": true,
        "source": "Hotel booking sites"
      }`
      
    case 'activities':
      return `Find popular tourist activities and attractions in ${destination} with current prices.
      Search TripAdvisor, Viator, GetYourGuide for top 6 activities.
      Include descriptions, prices in USD, and booking information.
      
      Return ONLY valid JSON in this exact format:
      {
        "activities": [
          {
            "name": "City Tour",
            "description": "Guided city exploration",
            "price": 25,
            "currency": "USD",
            "duration": 3,
            "category": "sightseeing",
            "rating": 4.5,
            "bookingUrl": "https://www.viator.com/"
          }
        ]
      }`
      
    case 'itinerary':
      return `Create a detailed ${duration || 7}-day itinerary for ${destination}.
      Include top attractions, activities, estimated costs, duration, and timing.
      Mix free and paid activities across different categories.
      
      Return ONLY valid JSON in this exact format:
      {
        "activities": [
          {
            "name": "Museum Visit",
            "description": "Explore local history",
            "duration": 3,
            "price": 15,
            "category": "culture",
            "timeOfDay": "morning",
            "rating": 4.5,
            "location": "City Center",
            "bookingUrl": "https://www.viator.com/"
          }
        ]
      }`
      
    case 'comprehensive':
      return `Provide comprehensive travel cost breakdown for a trip from ${origin} to ${destination}${dateInfo}${durationInfo}.
      Include flights, visa, accommodation, daily expenses, insurance.
      Use current real data from travel websites and official sources.
      
      Return ONLY valid JSON in this exact format:
      {
        "flights": {"economy": 500, "business": 1200, "firstClass": 2500},
        "visa": {"required": true, "cost": 50},
        "accommodation": {"budget": 30, "midRange": 80, "luxury": 200},
        "dailyExpenses": {"budget": 25, "midRange": 60, "luxury": 150},
        "insurance": 25,
        "currency": "USD",
        "source": "Multiple travel sites"
      }`
      
    default:
      return `Provide general travel information for ${destination} from ${origin}.`
  }
}

function getFallbackData(searchType: string, destination: string, origin: string) {
  switch (searchType) {
    case 'flights':
      return {
        economy: 500,
        business: 1200,
        firstClass: 2500,
        currency: 'USD',
        source: 'Fallback data'
      }
      
    case 'visa':
      return {
        required: true,
        cost: 50,
        currency: 'USD',
        processingDays: 7,
        requirements: ['Valid passport', 'Application form', 'Photos'],
        source: 'Fallback data'
      }
      
    case 'accommodation':
      return {
        budget: 30,
        midRange: 80,
        luxury: 200,
        currency: 'USD',
        perNight: true,
        source: 'Fallback data'
      }
      
    case 'activities':
      return {
        activities: [
          {
            name: 'City Walking Tour',
            description: 'Explore the city highlights',
            price: 25,
            currency: 'USD',
            duration: 3,
            category: 'sightseeing',
            rating: 4.0,
            bookingUrl: 'https://www.viator.com/'
          },
          {
            name: 'Local Food Experience',
            description: 'Taste authentic local cuisine',
            price: 45,
            currency: 'USD',
            duration: 2,
            category: 'food',
            rating: 4.5,
            bookingUrl: 'https://www.viator.com/'
          }
        ]
      }
      
    case 'itinerary':
      return {
        activities: [
          {
            name: 'Morning City Tour',
            description: 'Start your day exploring the city',
            duration: 3,
            price: 25,
            category: 'sightseeing',
            timeOfDay: 'morning',
            rating: 4.0,
            location: 'City Center',
            bookingUrl: 'https://www.viator.com/'
          },
          {
            name: 'Afternoon Museum Visit',
            description: 'Learn about local culture and history',
            duration: 2,
            price: 15,
            category: 'culture',
            timeOfDay: 'afternoon',
            rating: 4.2,
            location: 'Museum District',
            bookingUrl: 'https://www.viator.com/'
          }
        ]
      }
      
    default:
      return {
        flights: { economy: 500, business: 1200, firstClass: 2500 },
        visa: { required: true, cost: 50 },
        accommodation: { budget: 30, midRange: 80, luxury: 200 },
        dailyExpenses: { budget: 25, midRange: 60, luxury: 150 },
        insurance: 25,
        currency: 'USD',
        source: 'Fallback data'
      }
  }
}