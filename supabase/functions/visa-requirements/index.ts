const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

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
  applicationUrl?: string
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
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
    // Use a visa requirements API service
    const url = `https://api.passportindex.org/v1/visa-requirements?key=${apiKey}`
    
    const requestBody = {
      from: getCountryCode(visaRequest.origin),
      to: getCountryCode(visaRequest.destination),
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
      const errorText = await response.text()
      console.error('API error details:', errorText)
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
  const visaRequired = apiData.visa_required || apiData.visaRequired || false
  const cost = apiData.visa_cost || apiData.cost || 0
  
  return {
    required: visaRequired,
    visaType: apiData.visa_type || apiData.visaType || (visaRequired ? 'Tourist Visa' : 'Visa Free'),
    cost: convertToNGN(cost, apiData.currency || 'USD'),
    currency: 'NGN',
    processingDays: apiData.processing_time || apiData.processingDays || (visaRequired ? 7 : 0),
    requirements: apiData.requirements || (visaRequired ? [
      'Valid passport (6+ months validity)',
      'Completed visa application form',
      'Passport-sized photographs',
      'Proof of accommodation',
      'Return flight ticket',
      'Bank statement (last 3 months)'
    ] : []),
    notes: apiData.notes || apiData.additional_info,
    validityPeriod: apiData.validity || apiData.validityPeriod || '90 days',
    maxStayDays: apiData.max_stay || apiData.maxStayDays || 30,
    applicationUrl: apiData.application_url || getVisaApplicationUrl(request.destination)
  }
}

function getCountryCode(location: string): string {
  const countryCodes: { [key: string]: string } = {
    'Nigeria': 'NG',
    'Lagos': 'NG',
    'Abuja': 'NG',
    'Kano': 'NG',
    'Port Harcourt': 'NG',
    'Ghana': 'GH',
    'Accra': 'GH',
    'Kumasi': 'GH',
    'Kenya': 'KE',
    'Nairobi': 'KE',
    'Mombasa': 'KE',
    'United Kingdom': 'GB',
    'London': 'GB',
    'France': 'FR',
    'Paris': 'FR',
    'United States': 'US',
    'New York': 'US',
    'Japan': 'JP',
    'Tokyo': 'JP',
    'UAE': 'AE',
    'Dubai': 'AE',
    'Thailand': 'TH',
    'Bangkok': 'TH',
    'Singapore': 'SG',
    'Australia': 'AU',
    'Sydney': 'AU',
    'South Africa': 'ZA',
    'Cape Town': 'ZA',
    'Egypt': 'EG',
    'Cairo': 'EG',
    'Morocco': 'MA',
    'Casablanca': 'MA',
    'Marrakech': 'MA'
  }

  const locationKey = Object.keys(countryCodes).find(key => 
    location.toLowerCase().includes(key.toLowerCase())
  )
  
  return countryCodes[locationKey || 'NG'] || 'NG'
}

function getVisaApplicationUrl(destination: string): string {
  const visaUrls: { [key: string]: string } = {
    'UK': 'https://www.gov.uk/apply-uk-visa',
    'London': 'https://www.gov.uk/apply-uk-visa',
    'USA': 'https://travel.state.gov/content/travel/en/us-visas.html',
    'New York': 'https://travel.state.gov/content/travel/en/us-visas.html',
    'Canada': 'https://www.canada.ca/en/immigration-refugees-citizenship/services/visit-canada.html',
    'France': 'https://france-visas.gouv.fr/',
    'Paris': 'https://france-visas.gouv.fr/',
    'Germany': 'https://www.germany.travel/en/planning/visa-entry-requirements.html',
    'Japan': 'https://www.mofa.go.jp/j_info/visit/visa/',
    'Tokyo': 'https://www.mofa.go.jp/j_info/visit/visa/',
    'default': 'https://www.embassy-finder.com/'
  }

  const destKey = Object.keys(visaUrls).find(key => 
    destination.toLowerCase().includes(key.toLowerCase())
  )
  
  return visaUrls[destKey || 'default']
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
    'GHS': 95
  }

  const rate = exchangeRates[currency] || exchangeRates['USD']
  return Math.round(amount * rate)
}

function generateFallbackVisaData(request: VisaRequest): VisaRequirement {
  const { origin, destination } = request
  
  // Comprehensive visa requirements for Nigerian passport holders
  const visaData: { [key: string]: Partial<VisaRequirement> } = {
    // Visa-free destinations for Nigerian passport
    'ghana': { required: false, cost: 0, maxStayDays: 90, notes: 'ECOWAS member - visa free' },
    'benin': { required: false, cost: 0, maxStayDays: 90, notes: 'ECOWAS member - visa free' },
    'togo': { required: false, cost: 0, maxStayDays: 90, notes: 'ECOWAS member - visa free' },
    'liberia': { required: false, cost: 0, maxStayDays: 90, notes: 'ECOWAS member - visa free' },
    'sierra leone': { required: false, cost: 0, maxStayDays: 90, notes: 'ECOWAS member - visa free' },
    'gambia': { required: false, cost: 0, maxStayDays: 90, notes: 'ECOWAS member - visa free' },
    'senegal': { required: false, cost: 0, maxStayDays: 90, notes: 'ECOWAS member - visa free' },
    'mali': { required: false, cost: 0, maxStayDays: 90, notes: 'ECOWAS member - visa free' },
    'burkina faso': { required: false, cost: 0, maxStayDays: 90, notes: 'ECOWAS member - visa free' },
    'niger': { required: false, cost: 0, maxStayDays: 90, notes: 'ECOWAS member - visa free' },
    'chad': { required: false, cost: 0, maxStayDays: 90, notes: 'ECOWAS member - visa free' },
    'cameroon': { required: false, cost: 0, maxStayDays: 90, notes: 'ECOWAS member - visa free' },
    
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
    'nairobi': { required: true, cost: 76000, processingDays: 3, visaType: 'E-Visa', maxStayDays: 90 },
    'rwanda': { required: true, cost: 45600, processingDays: 3, visaType: 'E-Visa', maxStayDays: 30 },
    'ethiopia': { required: true, cost: 76000, processingDays: 3, visaType: 'E-Visa', maxStayDays: 30 },
    'zimbabwe': { required: true, cost: 45600, processingDays: 5, visaType: 'E-Visa', maxStayDays: 30 },
    'zambia': { required: true, cost: 76000, processingDays: 5, visaType: 'E-Visa', maxStayDays: 30 },
    'uganda': { required: true, cost: 76000, processingDays: 3, visaType: 'E-Visa', maxStayDays: 90 },
    'tanzania': { required: true, cost: 76000, processingDays: 5, visaType: 'E-Visa', maxStayDays: 90 },
    
    // Embassy visa required - Major destinations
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
    'japan': { required: true, cost: 0, processingDays: 7, visaType: 'Tourist Visa', maxStayDays: 90 },
    'tokyo': { required: true, cost: 0, processingDays: 7, visaType: 'Tourist Visa', maxStayDays: 90 },
    'south korea': { required: true, cost: 91200, processingDays: 7, visaType: 'Tourist Visa', maxStayDays: 90 },
    'china': { required: true, cost: 91200, processingDays: 10, visaType: 'Tourist Visa (L)', maxStayDays: 30 },
    'india': { required: true, cost: 38000, processingDays: 5, visaType: 'E-Tourist Visa', maxStayDays: 60 },
    'thailand': { required: true, cost: 0, processingDays: 0, visaType: 'Visa on Arrival', maxStayDays: 15 },
    'bangkok': { required: true, cost: 0, processingDays: 0, visaType: 'Visa on Arrival', maxStayDays: 15 },
    'singapore': { required: true, cost: 45600, processingDays: 3, visaType: 'Tourist Visa', maxStayDays: 30 },
    'australia': { required: true, cost: 205600, processingDays: 20, visaType: 'Visitor Visa (subclass 600)', maxStayDays: 90 },
    'brazil': { required: true, cost: 60800, processingDays: 10, visaType: 'Tourist Visa', maxStayDays: 90 },
    'russia': { required: true, cost: 152000, processingDays: 20, visaType: 'Tourist Visa', maxStayDays: 30 },
    'turkey': { required: true, cost: 91200, processingDays: 3, visaType: 'E-Visa', maxStayDays: 90 },
    'egypt': { required: true, cost: 38000, processingDays: 0, visaType: 'Visa on Arrival', maxStayDays: 30 },
    'cairo': { required: true, cost: 38000, processingDays: 0, visaType: 'Visa on Arrival', maxStayDays: 30 },
    'morocco': { required: false, cost: 0, maxStayDays: 90, notes: 'Visa free for Nigerian passport holders' },
    'casablanca': { required: false, cost: 0, maxStayDays: 90, notes: 'Visa free for Nigerian passport holders' },
    'marrakech': { required: false, cost: 0, maxStayDays: 90, notes: 'Visa free for Nigerian passport holders' },
    'south africa': { required: false, cost: 0, maxStayDays: 90, notes: 'Visa free for Nigerian passport holders' },
    'cape town': { required: false, cost: 0, maxStayDays: 90, notes: 'Visa free for Nigerian passport holders' }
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
    notes: baseData.notes,
    applicationUrl: getVisaApplicationUrl(destination)
  }
}