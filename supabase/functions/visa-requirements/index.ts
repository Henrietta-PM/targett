import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

interface VisaRequest {
  origin: string
  destination: string
  nationality?: string
  travelPurpose?: 'tourism' | 'business' | 'transit'
}

interface VisaRequirement {
  required: boolean
  visaType?: string
  cost: number
  currency: string
  processingDays: number
  requirements: string[]
  notes?: string
  validityPeriod?: string
  maxStayDays?: number
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const visaRequest: VisaRequest = await req.json()
    
    console.log('Visa requirements search request:', visaRequest)

    // Get Visa Requirements API key from Supabase secrets
    const VISA_REQUIREMENT_KEY = Deno.env.get('VISA_REQUIREMENT_KEY')
    
    if (!VISA_REQUIREMENT_KEY) {
      console.error('VISA_REQUIREMENT_KEY not found in Supabase secrets')
      
      // Return fallback data
      const fallbackData = generateFallbackVisaData(visaRequest)
      return new Response(
        JSON.stringify({
          success: true,
          data: fallbackData,
          source: 'fallback',
          message: 'Using fallback data - Visa Requirements API key not configured'
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200,
        },
      )
    }

    // Validate required parameters
    if (!visaRequest.origin || !visaRequest.destination) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Missing required parameters: origin and destination are required' 
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 400,
        },
      )
    }

    // Search visa requirements using external API
    const visaData = await searchVisaRequirements(visaRequest, VISA_REQUIREMENT_KEY)
    
    console.log('Successfully processed visa requirements search')

    return new Response(
      JSON.stringify({
        success: true,
        data: visaData,
        source: 'visa-api',
        timestamp: new Date().toISOString()
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    )

  } catch (error) {
    console.error('Visa requirements search error:', error)
    
    // Return fallback data on error
    const visaRequest = await req.json().catch(() => ({ origin: '', destination: '' }))
    const fallbackData = generateFallbackVisaData(visaRequest)
    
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

async function searchVisaRequirements(visaRequest: VisaRequest, apiKey: string): Promise<VisaRequirement> {
  try {
    // Example API call to visa requirements service
    // This would be replaced with actual visa API endpoint
    const url = `https://api.visarequirements.com/v1/check?key=${apiKey}`
    
    const requestBody = {
      from: visaRequest.origin,
      to: visaRequest.destination,
      nationality: visaRequest.nationality || visaRequest.origin,
      purpose: visaRequest.travelPurpose || 'tourism'
    }

    console.log('Calling Visa Requirements API...')
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify(requestBody)
    })

    if (!response.ok) {
      console.error(`Visa Requirements API error: ${response.status}`)
      throw new Error(`Visa Requirements API error: ${response.status}`)
    }

    const data = await response.json()
    
    // Format the response
    return formatVisaResponse(data, visaRequest)
  } catch (error) {
    console.error('Visa Requirements API call failed:', error)
    throw error
  }
}

function formatVisaResponse(apiData: any, request: VisaRequest): VisaRequirement {
  // Convert API response to our format
  return {
    required: apiData.visaRequired || false,
    visaType: apiData.visaType || 'Tourist Visa',
    cost: convertToNGN(apiData.cost || 0, apiData.currency || 'USD'),
    currency: 'NGN',
    processingDays: apiData.processingTime || 7,
    requirements: apiData.requirements || [
      'Valid passport (6+ months validity)',
      'Completed visa application form',
      'Passport-sized photographs',
      'Proof of accommodation',
      'Return flight ticket'
    ],
    notes: apiData.notes,
    validityPeriod: apiData.validity || '90 days',
    maxStayDays: apiData.maxStay || 30
  }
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

function generateFallbackVisaData(request: VisaRequest): VisaRequirement {
  const { origin, destination } = request
  
  // Visa requirements for Nigerian passport holders (common scenarios)
  const visaData: { [key: string]: Partial<VisaRequirement> } = {
    // Visa-free destinations
    'ghana': { required: false, cost: 0, maxStayDays: 90 },
    'benin': { required: false, cost: 0, maxStayDays: 90 },
    'togo': { required: false, cost: 0, maxStayDays: 90 },
    'liberia': { required: false, cost: 0, maxStayDays: 90 },
    'sierra leone': { required: false, cost: 0, maxStayDays: 90 },
    'gambia': { required: false, cost: 0, maxStayDays: 90 },
    'senegal': { required: false, cost: 0, maxStayDays: 90 },
    'mali': { required: false, cost: 0, maxStayDays: 90 },
    'burkina faso': { required: false, cost: 0, maxStayDays: 90 },
    'niger': { required: false, cost: 0, maxStayDays: 90 },
    'chad': { required: false, cost: 0, maxStayDays: 90 },
    'cameroon': { required: false, cost: 0, maxStayDays: 90 },
    'central african republic': { required: false, cost: 0, maxStayDays: 90 },
    'equatorial guinea': { required: false, cost: 0, maxStayDays: 90 },
    'gabon': { required: false, cost: 0, maxStayDays: 90 },
    'sao tome and principe': { required: false, cost: 0, maxStayDays: 30 },
    
    // Visa on arrival
    'dubai': { required: true, cost: 0, processingDays: 0, visaType: 'Visa on Arrival', maxStayDays: 30 },
    'uae': { required: true, cost: 0, processingDays: 0, visaType: 'Visa on Arrival', maxStayDays: 30 },
    'maldives': { required: true, cost: 0, processingDays: 0, visaType: 'Visa on Arrival', maxStayDays: 30 },
    'seychelles': { required: true, cost: 0, processingDays: 0, visaType: 'Visitor\'s Permit on Arrival', maxStayDays: 30 },
    'mauritius': { required: true, cost: 0, processingDays: 0, visaType: 'Visa on Arrival', maxStayDays: 60 },
    'madagascar': { required: true, cost: 45600, processingDays: 0, visaType: 'Visa on Arrival', maxStayDays: 30 },
    'comoros': { required: true, cost: 0, processingDays: 0, visaType: 'Visa on Arrival', maxStayDays: 45 },
    'cape verde': { required: true, cost: 38000, processingDays: 0, visaType: 'Visa on Arrival', maxStayDays: 30 },
    
    // E-visa destinations
    'kenya': { required: true, cost: 76000, processingDays: 3, visaType: 'E-Visa', maxStayDays: 90 },
    'rwanda': { required: true, cost: 45600, processingDays: 3, visaType: 'E-Visa', maxStayDays: 30 },
    'ethiopia': { required: true, cost: 76000, processingDays: 3, visaType: 'E-Visa', maxStayDays: 30 },
    'zimbabwe': { required: true, cost: 45600, processingDays: 5, visaType: 'E-Visa', maxStayDays: 30 },
    'zambia': { required: true, cost: 76000, processingDays: 5, visaType: 'E-Visa', maxStayDays: 30 },
    'uganda': { required: true, cost: 76000, processingDays: 3, visaType: 'E-Visa', maxStayDays: 90 },
    'tanzania': { required: true, cost: 76000, processingDays: 5, visaType: 'E-Visa', maxStayDays: 90 },
    'djibouti': { required: true, cost: 114000, processingDays: 7, visaType: 'E-Visa', maxStayDays: 30 },
    
    // Embassy visa required
    'uk': { required: true, cost: 144400, processingDays: 15, visaType: 'Standard Visitor Visa', maxStayDays: 180 },
    'london': { required: true, cost: 144400, processingDays: 15, visaType: 'Standard Visitor Visa', maxStayDays: 180 },
    'usa': { required: true, cost: 280800, processingDays: 30, visaType: 'B1/B2 Tourist Visa', maxStayDays: 180 },
    'new york': { required: true, cost: 280800, processingDays: 30, visaType: 'B1/B2 Tourist Visa', maxStayDays: 180 },
    'canada': { required: true, cost: 152000, processingDays: 14, visaType: 'Temporary Resident Visa', maxStayDays: 180 },
    'france': { required: true, cost: 129200, processingDays: 15, visaType: 'Schengen Visa', maxStayDays: 90 },
    'paris': { required: true, cost: 129200, processingDays: 15, visaType: 'Schengen Visa', maxStayDays: 90 },
    'germany': { required: true, cost: 129200, processingDays: 15, visaType: 'Schengen Visa', maxStayDays: 90 },
    'spain': { required: true, cost: 129200, processingDays: 15, visaType: 'Schengen Visa', maxStayDays: 90 },
    'italy': { required: true, cost: 129200, processingDays: 15, visaType: 'Schengen Visa', maxStayDays: 90 },
    'netherlands': { required: true, cost: 129200, processingDays: 15, visaType: 'Schengen Visa', maxStayDays: 90 },
    'belgium': { required: true, cost: 129200, processingDays: 15, visaType: 'Schengen Visa', maxStayDays: 90 },
    'austria': { required: true, cost: 129200, processingDays: 15, visaType: 'Schengen Visa', maxStayDays: 90 },
    'switzerland': { required: true, cost: 91200, processingDays: 15, visaType: 'Schengen Visa', maxStayDays: 90 },
    'japan': { required: true, cost: 0, processingDays: 7, visaType: 'Tourist Visa', maxStayDays: 90 },
    'tokyo': { required: true, cost: 0, processingDays: 7, visaType: 'Tourist Visa', maxStayDays: 90 },
    'south korea': { required: true, cost: 91200, processingDays: 7, visaType: 'Tourist Visa', maxStayDays: 90 },
    'china': { required: true, cost: 91200, processingDays: 10, visaType: 'Tourist Visa (L)', maxStayDays: 30 },
    'india': { required: true, cost: 38000, processingDays: 5, visaType: 'E-Tourist Visa', maxStayDays: 60 },
    'thailand': { required: true, cost: 0, processingDays: 0, visaType: 'Visa on Arrival', maxStayDays: 15 },
    'bangkok': { required: true, cost: 0, processingDays: 0, visaType: 'Visa on Arrival', maxStayDays: 15 },
    'singapore': { required: true, cost: 45600, processingDays: 3, visaType: 'Tourist Visa', maxStayDays: 30 },
    'malaysia': { required: true, cost: 0, processingDays: 0, visaType: 'Visa on Arrival', maxStayDays: 30 },
    'indonesia': { required: true, cost: 53200, processingDays: 0, visaType: 'Visa on Arrival', maxStayDays: 30 },
    'philippines': { required: true, cost: 0, processingDays: 0, visaType: 'Visa on Arrival', maxStayDays: 30 },
    'vietnam': { required: true, cost: 38000, processingDays: 3, visaType: 'E-Visa', maxStayDays: 30 },
    'cambodia': { required: true, cost: 45600, processingDays: 3, visaType: 'E-Visa', maxStayDays: 30 },
    'laos': { required: true, cost: 53200, processingDays: 0, visaType: 'Visa on Arrival', maxStayDays: 30 },
    'myanmar': { required: true, cost: 76000, processingDays: 3, visaType: 'E-Visa', maxStayDays: 28 },
    'australia': { required: true, cost: 205600, processingDays: 20, visaType: 'Visitor Visa (subclass 600)', maxStayDays: 90 },
    'new zealand': { required: true, cost: 243200, processingDays: 20, visaType: 'Visitor Visa', maxStayDays: 90 },
    'brazil': { required: true, cost: 60800, processingDays: 10, visaType: 'Tourist Visa', maxStayDays: 90 },
    'argentina': { required: true, cost: 228000, processingDays: 15, visaType: 'Tourist Visa', maxStayDays: 90 },
    'chile': { required: true, cost: 205600, processingDays: 15, visaType: 'Tourist Visa', maxStayDays: 90 },
    'mexico': { required: true, cost: 53200, processingDays: 10, visaType: 'Tourist Visa', maxStayDays: 180 },
    'russia': { required: true, cost: 152000, processingDays: 20, visaType: 'Tourist Visa', maxStayDays: 30 },
    'turkey': { required: true, cost: 91200, processingDays: 3, visaType: 'E-Visa', maxStayDays: 90 },
    'israel': { required: true, cost: 0, processingDays: 0, visaType: 'Visa on Arrival', maxStayDays: 90 },
    'jordan': { required: true, cost: 60800, processingDays: 0, visaType: 'Visa on Arrival', maxStayDays: 30 },
    'lebanon': { required: true, cost: 0, processingDays: 0, visaType: 'Visa on Arrival', maxStayDays: 30 },
    'egypt': { required: true, cost: 38000, processingDays: 0, visaType: 'Visa on Arrival', maxStayDays: 30 },
    'cairo': { required: true, cost: 38000, processingDays: 0, visaType: 'Visa on Arrival', maxStayDays: 30 },
    'morocco': { required: false, cost: 0, maxStayDays: 90 },
    'tunisia': { required: false, cost: 0, maxStayDays: 90 },
    'algeria': { required: true, cost: 152000, processingDays: 15, visaType: 'Tourist Visa', maxStayDays: 90 },
    'libya': { required: true, cost: 152000, processingDays: 30, visaType: 'Tourist Visa', maxStayDays: 30 },
    'sudan': { required: true, cost: 76000, processingDays: 7, visaType: 'Tourist Visa', maxStayDays: 30 },
    'south africa': { required: false, cost: 0, maxStayDays: 90 },
    'botswana': { required: false, cost: 0, maxStayDays: 90 },
    'namibia': { required: false, cost: 0, maxStayDays: 90 },
    'lesotho': { required: false, cost: 0, maxStayDays: 14 },
    'swaziland': { required: false, cost: 0, maxStayDays: 30 },
    'mozambique': { required: true, cost: 76000, processingDays: 0, visaType: 'Visa on Arrival', maxStayDays: 30 },
    'angola': { required: true, cost: 152000, processingDays: 15, visaType: 'Tourist Visa', maxStayDays: 30 },
    'democratic republic of congo': { required: true, cost: 152000, processingDays: 10, visaType: 'Tourist Visa', maxStayDays: 30 },
    'republic of congo': { required: true, cost: 152000, processingDays: 10, visaType: 'Tourist Visa', maxStayDays: 90 },
  }
  
  const destKey = destination.toLowerCase()
  const matchedData = Object.keys(visaData).find(key => 
    destKey.includes(key) || key.includes(destKey)
  )
  
  const baseData = matchedData ? visaData[matchedData] : {}
  
  return {
    required: baseData.required ?? true,
    visaType: baseData.visaType || 'Tourist Visa',
    cost: baseData.cost ?? 76000,
    currency: 'NGN',
    processingDays: baseData.processingDays ?? 7,
    requirements: baseData.requirements || [
      'Valid passport (6+ months validity)',
      'Completed visa application form',
      'Passport-sized photographs',
      'Proof of accommodation',
      'Return flight ticket',
      'Bank statement (last 3 months)',
      'Travel itinerary'
    ],
    validityPeriod: baseData.validityPeriod || '90 days',
    maxStayDays: baseData.maxStayDays ?? 30,
    notes: baseData.notes
  }
}