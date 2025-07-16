import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

interface PlacesRequest {
  input: string
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { input }: PlacesRequest = await req.json()
    
    // Get Google Maps API key from Supabase secrets
    const GOOGLE_MAPS_KEY = Deno.env.get('GOOGLE_MAPS_KEY')
    
    if (!GOOGLE_MAPS_KEY) {
      console.error('GOOGLE_MAPS_KEY not found in Supabase secrets')
      
      // Return fallback mock data
      const mockPredictions = getMockPredictions(input)
      return new Response(
        JSON.stringify({
          predictions: mockPredictions,
          status: 'OK',
          source: 'fallback'
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200,
        },
      )
    }

    // Call Google Places Autocomplete API
    const googleUrl = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(input)}&types=(cities)&key=${GOOGLE_MAPS_KEY}`
    
    const response = await fetch(googleUrl)
    
    if (!response.ok) {
      throw new Error(`Google Places API error: ${response.status}`)
    }

    const data = await response.json()

    return new Response(
      JSON.stringify({
        predictions: data.predictions || [],
        status: data.status,
        source: 'google'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    )

  } catch (error) {
    console.error('Places autocomplete error:', error)
    
    // Return fallback data on error
    const { input } = await req.json().catch(() => ({ input: '' }))
    const mockPredictions = getMockPredictions(input)
    
    return new Response(
      JSON.stringify({ 
        predictions: mockPredictions,
        status: 'OK',
        source: 'fallback',
        error: error.message
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    )
  }
})

function getMockPredictions(query: string) {
  const mockLocations = [
    { main: 'London', secondary: 'United Kingdom', country: 'UK' },
    { main: 'Paris', secondary: 'France', country: 'France' },
    { main: 'Tokyo', secondary: 'Japan', country: 'Japan' },
    { main: 'New York', secondary: 'NY, USA', country: 'USA' },
    { main: 'Dubai', secondary: 'United Arab Emirates', country: 'UAE' },
    { main: 'Bangkok', secondary: 'Thailand', country: 'Thailand' },
    { main: 'Sydney', secondary: 'NSW, Australia', country: 'Australia' },
    { main: 'Rome', secondary: 'Italy', country: 'Italy' },
    { main: 'Barcelona', secondary: 'Spain', country: 'Spain' },
    { main: 'Amsterdam', secondary: 'Netherlands', country: 'Netherlands' },
    { main: 'Singapore', secondary: 'Singapore', country: 'Singapore' },
    { main: 'Istanbul', secondary: 'Turkey', country: 'Turkey' },
    { main: 'Cairo', secondary: 'Egypt', country: 'Egypt' },
    { main: 'Mumbai', secondary: 'Maharashtra, India', country: 'India' },
    { main: 'Lagos', secondary: 'Nigeria', country: 'Nigeria' },
    { main: 'Accra', secondary: 'Ghana', country: 'Ghana' },
    { main: 'Cape Town', secondary: 'South Africa', country: 'South Africa' },
    { main: 'Nairobi', secondary: 'Kenya', country: 'Kenya' },
    { main: 'Marrakech', secondary: 'Morocco', country: 'Morocco' },
    { main: 'Casablanca', secondary: 'Morocco', country: 'Morocco' }
  ]

  if (!query || query.length < 2) {
    return []
  }

  return mockLocations
    .filter(location => 
      location.main.toLowerCase().includes(query.toLowerCase()) ||
      location.secondary.toLowerCase().includes(query.toLowerCase()) ||
      location.country.toLowerCase().includes(query.toLowerCase())
    )
    .slice(0, 5)
    .map((location, index) => ({
      place_id: `mock_${index}`,
      description: `${location.main}, ${location.secondary}`,
      structured_formatting: {
        main_text: location.main,
        secondary_text: location.secondary
      }
    }))
}