import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface TravelSearchRequest {
  destination: string;
  origin: string;
  travelDate?: string;
  duration?: number;
  searchType: 'flights' | 'visa' | 'accommodation' | 'activities' | 'comprehensive' | 'itinerary';
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { destination, origin, travelDate, duration, searchType }: TravelSearchRequest = await req.json();

    const GEMINI_KEY = Deno.env.get('GEMINI_KEY');
    const OPENAI_KEY = Deno.env.get('OPEN_AI_KEY');
    const VISA_REQUIREMENT_KEY = Deno.env.get('VISA_REQUIREMENT_KEY');
    const HOTEL_REQUIREMENT_KEY = Deno.env.get('HOTEL_REQUIREMENT_KEY');
    const GOOGLE_FLIGHT_KEY = Deno.env.get('GOOGLE_FLIGHT_KEY');

    console.log('Environment check:', {
      GEMINI_KEY: GEMINI_KEY ? 'Found' : 'Not found',
      OPENAI_KEY: OPENAI_KEY ? 'Found' : 'Not found',
      VISA_REQUIREMENT_KEY: VISA_REQUIREMENT_KEY ? 'Found' : 'Not found',
      HOTEL_REQUIREMENT_KEY: HOTEL_REQUIREMENT_KEY ? 'Found' : 'Not found',
      GOOGLE_FLIGHT_KEY: GOOGLE_FLIGHT_KEY ? 'Found' : 'Not found'
    });

    console.log(`Processing ${searchType} search for ${destination} from ${origin}`);

    let result;

    if (searchType === 'flights' && GOOGLE_FLIGHT_KEY) {
      result = await searchFlightsWithGoogle(origin, destination, travelDate, GOOGLE_FLIGHT_KEY);
    } else if (searchType === 'visa' && VISA_REQUIREMENT_KEY) {
      result = await searchVisaRequirements(origin, destination, VISA_REQUIREMENT_KEY);
    } else if (searchType === 'accommodation' && HOTEL_REQUIREMENT_KEY) {
      result = await searchAccommodation(destination, travelDate, duration, HOTEL_REQUIREMENT_KEY);
    } else {
      if (GEMINI_KEY) {
        try {
          result = await searchWithGemini(searchType, destination, origin, travelDate, duration, GEMINI_KEY);
        } catch (geminiError) {
          console.error('Gemini API failed, trying OpenAI fallback:', geminiError);

          if (OPENAI_KEY) {
            result = await searchWithOpenAI(searchType, destination, origin, travelDate, duration, OPENAI_KEY);
          } else {
            console.error('OpenAI key not available for fallback');
            throw geminiError;
          }
        }
      } else if (OPENAI_KEY) {
        console.log('Using OpenAI as primary AI provider (Gemini key not found)');
        result = await searchWithOpenAI(searchType, destination, origin, travelDate, duration, OPENAI_KEY);
      } else {
        console.error('No AI API keys available');
        throw new Error('No AI API keys configured. Please set GEMINI_KEY or OPEN_AI_KEY.');
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        data: result,
        source: result.source || 'ai',
        searchType,
        destination,
        origin,
        timestamp: new Date().toISOString()
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );

  } catch (error) {
    console.error('Travel search error:', error);

    const fallbackData = getFallbackData('comprehensive', 'Unknown', 'Unknown');

    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
        data: fallbackData,
        source: 'fallback',
        timestamp: new Date().toISOString()
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  }
});

async function searchWithGemini(
  searchType: string,
  destination: string,
  origin: string,
  travelDate?: string,
  duration?: number,
  apiKey?: string
) {
  const prompt = generatePrompt(searchType, destination, origin, travelDate, duration);
  const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${apiKey}`;

  console.log('Making request to Gemini API...');

  const response = await fetch(geminiUrl, {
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
        },
        {
          category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        },
        {
          category: "HARM_CATEGORY_DANGEROUS_CONTENT",
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        }
      ]
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error(`Gemini API error: ${response.status}`, errorText);
    throw new Error(`Gemini API error: ${response.status}`);
  }

  const data = await response.json();
  const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!generatedText) {
    throw new Error('No response from Gemini API');
  }

  const cleanedText = generatedText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  const jsonMatch = cleanedText.match(/\{[\s\S]*\}/);

  if (jsonMatch) {
    const parsed = JSON.parse(jsonMatch[0]);
    return { ...parsed, source: 'gemini' };
  } else {
    const parsed = JSON.parse(cleanedText);
    return { ...parsed, source: 'gemini' };
  }
}

async function searchWithOpenAI(
  searchType: string,
  destination: string,
  origin: string,
  travelDate?: string,
  duration?: number,
  apiKey?: string
) {
  const prompt = generatePrompt(searchType, destination, origin, travelDate, duration);

  console.log('Making request to OpenAI API...');

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are a travel data assistant. Always respond with valid JSON only, no explanations.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.2,
      max_tokens: 4096
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error(`OpenAI API error: ${response.status}`, errorText);
    throw new Error(`OpenAI API error: ${response.status}`);
  }

  const data = await response.json();
  const generatedText = data.choices?.[0]?.message?.content;

  if (!generatedText) {
    throw new Error('No response from OpenAI API');
  }

  const cleanedText = generatedText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  const jsonMatch = cleanedText.match(/\{[\s\S]*\}/);

  if (jsonMatch) {
    const parsed = JSON.parse(jsonMatch[0]);
    return { ...parsed, source: 'openai' };
  } else {
    const parsed = JSON.parse(cleanedText);
    return { ...parsed, source: 'openai' };
  }
}

async function searchFlightsWithGoogle(origin: string, destination: string, travelDate?: string, apiKey?: string) {
  console.log('Searching flights with Google Flights API...');

  const fallback = getFallbackData('flights', destination, origin);
  return { ...fallback, source: 'google_flights', note: 'API integration pending' };
}

async function searchVisaRequirements(origin: string, destination: string, apiKey?: string) {
  console.log('Checking visa requirements...');

  const fallback = getFallbackData('visa', destination, origin);
  return { ...fallback, source: 'visa_api', note: 'API integration pending' };
}

async function searchAccommodation(destination: string, travelDate?: string, duration?: number, apiKey?: string) {
  console.log('Searching accommodation...');

  const fallback = getFallbackData('accommodation', destination, '');
  return { ...fallback, source: 'hotel_api', note: 'API integration pending' };
}

function generatePrompt(searchType: string, destination: string, origin: string, travelDate?: string, duration?: number): string {
  const dateInfo = travelDate ? ` for travel on ${travelDate}` : '';
  const durationInfo = duration ? ` for ${duration} days` : '';

  switch (searchType) {
    case 'flights':
      return `Find current flight prices from ${origin} to ${destination}${dateInfo}.
      Search real data from Skyscanner, Google Flights, Kayak, and major airlines.
      Include economy, business, and first class prices in USD.
      Consider seasonal pricing and current market rates.

      Return ONLY valid JSON in this exact format:
      {
        "economy": 500,
        "business": 1200,
        "firstClass": 2500,
        "currency": "USD",
        "source": "Real flight data",
        "lastUpdated": "${new Date().toISOString()}"
      }`;

    case 'visa':
      return `Find current visa requirements and costs for travelers from ${origin} to ${destination}.
      Check official embassy websites and visa service providers.
      Include processing times and requirements.
      Consider different visa types (tourist, business, transit).

      Return ONLY valid JSON in this exact format:
      {
        "required": true,
        "cost": 50,
        "currency": "USD",
        "processingDays": 7,
        "requirements": ["Valid passport", "Application form", "Photos"],
        "source": "Official embassy data"
      }`;

    case 'accommodation':
      return `Find current accommodation prices in ${destination}${dateInfo}${durationInfo}.
      Search Booking.com, Hotels.com, Airbnb for budget, mid-range, and luxury options.
      Prices should be per night in USD.
      Consider location, amenities, and seasonal pricing.

      Return ONLY valid JSON in this exact format:
      {
        "budget": 30,
        "midRange": 80,
        "luxury": 200,
        "currency": "USD",
        "perNight": true,
        "source": "Hotel booking sites"
      }`;

    case 'activities':
      return `Find popular tourist activities and attractions in ${destination} with current prices.
      Search TripAdvisor, Viator, GetYourGuide for top 8-10 activities.
      Include descriptions, prices in USD, duration, and booking information.
      Mix free and paid activities across different categories.

      Return ONLY valid JSON in this exact format:
      {
        "activities": [
          {
            "name": "City Tour",
            "description": "Guided city exploration with local guide",
            "price": 25,
            "currency": "USD",
            "duration": 3,
            "category": "sightseeing",
            "rating": 4.5,
            "bookingUrl": "https://www.viator.com/"
          }
        ]
      }`;

    case 'itinerary':
      return `Create a detailed ${duration || 7}-day itinerary for ${destination}.
      Include top attractions, activities, estimated costs, duration, and timing.
      Mix free and paid activities across different categories (sightseeing, food, adventure, culture, shopping, nightlife).
      Consider optimal timing for each activity (morning, afternoon, evening, full-day).
      Include realistic travel times between locations.

      Return ONLY valid JSON in this exact format:
      {
        "activities": [
          {
            "name": "Museum Visit",
            "description": "Explore local history and culture",
            "duration": 3,
            "price": 15,
            "category": "culture",
            "timeOfDay": "morning",
            "rating": 4.5,
            "location": "City Center",
            "bookingUrl": "https://www.viator.com/"
          }
        ]
      }`;

    case 'comprehensive':
      return `Provide comprehensive travel cost breakdown for a trip from ${origin} to ${destination}${dateInfo}${durationInfo}.
      Include flights, visa, accommodation, daily expenses, insurance, and activities.
      Use current real data from travel websites and official sources.
      Consider seasonal variations and current market rates.

      Return ONLY valid JSON in this exact format:
      {
        "flights": {"economy": 500, "business": 1200, "firstClass": 2500},
        "visa": {"required": true, "cost": 50},
        "accommodation": {"budget": 30, "midRange": 80, "luxury": 200},
        "dailyExpenses": {"budget": 25, "midRange": 60, "luxury": 150},
        "insurance": 25,
        "activities": {"budget": 20, "midRange": 50, "luxury": 100},
        "currency": "USD",
        "source": "Multiple travel sites"
      }`;

    default:
      return `Provide general travel information for ${destination} from ${origin}.
      Include basic costs, requirements, and recommendations.`;
  }
}

function getFallbackData(searchType: string, destination: string, origin: string) {
  const destinationMultipliers: { [key: string]: number } = {
    'london': 1.3,
    'paris': 1.2,
    'dubai': 1.1,
    'tokyo': 1.4,
    'new york': 1.5,
    'sydney': 1.6,
    'singapore': 1.2,
    'bangkok': 0.7,
    'mumbai': 0.6,
    'cairo': 0.8
  };

  const destKey = destination.toLowerCase();
  const multiplier = Object.keys(destinationMultipliers).find(key =>
    destKey.includes(key)
  ) ? destinationMultipliers[Object.keys(destinationMultipliers).find(key => destKey.includes(key))!] : 1.0;

  switch (searchType) {
    case 'flights':
      return {
        economy: Math.round(500 * multiplier),
        business: Math.round(1200 * multiplier),
        firstClass: Math.round(2500 * multiplier),
        currency: 'USD',
        source: 'Fallback data'
      };

    case 'visa':
      const visaRequired = !['dubai', 'thailand', 'singapore'].some(country =>
        destination.toLowerCase().includes(country)
      );
      return {
        required: visaRequired,
        cost: visaRequired ? Math.round(50 * multiplier) : 0,
        currency: 'USD',
        processingDays: visaRequired ? 7 : 0,
        requirements: visaRequired ? ['Valid passport', 'Application form', 'Photos'] : [],
        source: 'Fallback data'
      };

    case 'accommodation':
      return {
        budget: Math.round(30 * multiplier),
        midRange: Math.round(80 * multiplier),
        luxury: Math.round(200 * multiplier),
        currency: 'USD',
        perNight: true,
        source: 'Fallback data'
      };

    case 'activities':
      return {
        activities: [
          {
            name: 'City Walking Tour',
            description: 'Explore the city highlights with a local guide',
            price: Math.round(25 * multiplier),
            currency: 'USD',
            duration: 3,
            category: 'sightseeing',
            rating: 4.0,
            bookingUrl: 'https://www.viator.com/'
          },
          {
            name: 'Local Food Experience',
            description: 'Taste authentic local cuisine and specialties',
            price: Math.round(45 * multiplier),
            currency: 'USD',
            duration: 2,
            category: 'food',
            rating: 4.5,
            bookingUrl: 'https://www.viator.com/'
          },
          {
            name: 'Cultural Museum Visit',
            description: 'Learn about local history and culture',
            price: Math.round(15 * multiplier),
            currency: 'USD',
            duration: 2,
            category: 'culture',
            rating: 4.2,
            bookingUrl: 'https://www.viator.com/'
          },
          {
            name: 'Scenic Viewpoint',
            description: 'Best panoramic views of the city',
            price: Math.round(10 * multiplier),
            currency: 'USD',
            duration: 1,
            category: 'sightseeing',
            rating: 4.3,
            bookingUrl: 'https://www.viator.com/'
          }
        ]
      };

    case 'itinerary':
      return {
        activities: [
          {
            name: 'Morning City Tour',
            description: 'Start your day exploring the city center',
            duration: 3,
            price: Math.round(25 * multiplier),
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
            price: Math.round(15 * multiplier),
            category: 'culture',
            timeOfDay: 'afternoon',
            rating: 4.2,
            location: 'Museum District',
            bookingUrl: 'https://www.viator.com/'
          },
          {
            name: 'Evening Food Tour',
            description: 'Taste local cuisine and nightlife',
            duration: 3,
            price: Math.round(45 * multiplier),
            category: 'food',
            timeOfDay: 'evening',
            rating: 4.5,
            location: 'Food District',
            bookingUrl: 'https://www.viator.com/'
          }
        ]
      };

    default:
      return {
        flights: {
          economy: Math.round(500 * multiplier),
          business: Math.round(1200 * multiplier),
          firstClass: Math.round(2500 * multiplier)
        },
        visa: {
          required: true,
          cost: Math.round(50 * multiplier)
        },
        accommodation: {
          budget: Math.round(30 * multiplier),
          midRange: Math.round(80 * multiplier),
          luxury: Math.round(200 * multiplier)
        },
        dailyExpenses: {
          budget: Math.round(25 * multiplier),
          midRange: Math.round(60 * multiplier),
          luxury: Math.round(150 * multiplier)
        },
        insurance: Math.round(25 * multiplier),
        currency: 'USD',
        source: 'Fallback data'
      };
  }
}
