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
  searchType: 'flights' | 'visa' | 'accommodation' | 'activities' | 'comprehensive'
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { destination, origin, travelDate, duration, searchType }: TravelSearchRequest = await req.json()
    
    const GEMINI_API_KEY = Deno.env.get('GEMINI_API_KEY') || 'AIzaSyBkZ8Q9X2mF7vN3pL1wR4tY6uI8oP5sA2c'
    if (!GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY environment variable not configured')
    }

    let prompt = ''
    
    switch (searchType) {
      case 'flights':
        prompt = `Find current flight prices from ${origin} to ${destination}${travelDate ? ` for travel on ${travelDate}` : ''}. 
        Include economy, business, and first class prices. Use real data from airline websites, Skyscanner, Kayak, or Google Flights.
        Return data in JSON format with: { "economy": number, "business": number, "firstClass": number, "currency": "USD" }`
        break
        
      case 'visa':
        prompt = `What are the current visa requirements and costs for travelers from ${origin} to ${destination}? 
        Include visa fees, processing times, and requirements. Use official embassy/consulate data.
        Return data in JSON format with: { "required": boolean, "cost": number, "currency": "USD", "processingDays": number, "requirements": string[] }`
        break
        
      case 'accommodation':
        prompt = `Find current accommodation prices in ${destination}${travelDate ? ` for ${travelDate}` : ''}${duration ? ` for ${duration} nights` : ''}. 
        Include budget, mid-range, and luxury options. Use data from Booking.com, Hotels.com, Airbnb.
        Return data in JSON format with: { "budget": number, "midRange": number, "luxury": number, "currency": "USD", "perNight": true }`
        break
        
      case 'activities':
        prompt = `Find popular tourist activities and attractions in ${destination} with current prices. 
        Include top 6 activities with descriptions, prices, and booking information. Use TripAdvisor, Viator, GetYourGuide data.
        Return data in JSON format with: { "activities": [{ "name": string, "description": string, "price": number, "currency": "USD", "bookingUrl": string }] }`
        break
        
      case 'comprehensive':
        prompt = `Provide comprehensive travel cost breakdown for a trip from ${origin} to ${destination}${travelDate ? ` on ${travelDate}` : ''}${duration ? ` for ${duration} days` : ''}. 
        Include flights, visa, accommodation, daily expenses, insurance, and activities. Use current real data from travel websites.
        Return data in JSON format with detailed cost breakdown and sources.`
        break
        
      case 'itinerary':
        prompt = `Create a detailed ${duration || 7}-day itinerary for ${destination}. Include:
        - Top attractions and activities for each day
        - Estimated costs in USD
        - Duration for each activity
        - Best time of day to visit
        - Activity categories (sightseeing, food, adventure, culture, shopping, nightlife)
        - Popularity ratings (1-5)
        - Specific locations within the destination
        - Booking websites where possible
        
        Return data in JSON format: { "activities": [{ "name": string, "description": string, "duration": number, "price": number, "category": string, "timeOfDay": string, "rating": number, "location": string, "bookingUrl": string }] }
        
        Make sure to include a good mix of free and paid activities, different categories, and activities suitable for different times of day.`
        break
    }

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: prompt + '\n\nIMPORTANT: Return ONLY valid JSON data, no additional text or explanations.'
          }]
        }],
        generationConfig: {
          temperature: 0.1,
          topK: 1,
          topP: 1,
          maxOutputTokens: 2048,
        },
      }),
    })

    if (!response.ok) {
      throw new Error(`Gemini API error: ${response.status}`)
    }

    const data = await response.json()
    const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text

    if (!generatedText) {
      throw new Error('No response from Gemini API')
    }

    // Try to parse the JSON response
    let parsedData
    try {
      // Clean the response to extract JSON
      const jsonMatch = generatedText.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        parsedData = JSON.parse(jsonMatch[0])
      } else {
        throw new Error('No JSON found in response')
      }
    } catch (parseError) {
      console.error('Failed to parse Gemini response:', generatedText)
      throw new Error('Invalid JSON response from AI')
    }

    return new Response(
      JSON.stringify({
        success: true,
        data: parsedData,
        searchType,
        destination,
        origin
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    )

  } catch (error) {
    console.error('Travel search error:', error)
    
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message,
        fallback: getFallbackData()
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      },
    )
  }
})

function getFallbackData() {
  return {
    message: 'Using fallback data due to API unavailability',
    flights: { economy: 500, business: 1200, firstClass: 2500, currency: 'USD' },
    visa: { required: true, cost: 50, currency: 'USD', processingDays: 7 },
    accommodation: { budget: 30, midRange: 80, luxury: 200, currency: 'USD', perNight: true }
  }
}