import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Plane,
  MapPin,
  DollarSign,
  Users,
  Calendar,
  Star,
  TrendingUp,
  Info,
} from "lucide-react";
import { Button } from "../ui/Button";
import { Card, CardContent, CardHeader } from "../ui/Card";
import { supabase } from "../../lib/supabase";
import { GeminiTravelSearch } from "../../lib/geminiTravelSearch";
import { AmadeusFlightSearch } from '../../lib/amadeusFlightSearch'

interface DestinationData {
  destination: string;
  country: string;
  flightCost: {
    economy: number;
    business: number;
    firstClass: number;
  };
  visaCost: number;
  accommodation: {
    budget: number;
    midRange: number;
    luxury: number;
  };
  dailyExpenses: {
    budget: number;
    midRange: number;
    luxury: number;
  };
  insurance: number;
  vaccinations: number;
  bestTimeToVisit: string[];
  averageStayDays: number;
  currency: string;
  exchangeRate: number;
  popularActivities: string[];
  estimatedTotal: {
    budget: number;
    midRange: number;
    luxury: number;
  };
}

interface DestinationResearchProps {
  destination: string;
  currentCountry: string;
  travelDate: string | null;
  duration: number;
  onBudgetCalculated: (data: DestinationData) => void;
  currency: string;
}

export const DestinationResearch: React.FC<DestinationResearchProps> = ({
  destination,
  currentCountry,
  travelDate,
  duration,
  onBudgetCalculated,
  currency,
}) => {
  const [loading, setLoading] = useState(true);
  const [destinationData, setDestinationData] =
    useState<DestinationData | null>(null);
  const [selectedTier, setSelectedTier] = useState<
    "budget" | "midRange" | "luxury"
  >("midRange");

  const getCurrencySymbol = (curr: string) => {
    const symbols: { [key: string]: string } = {
      NGN: "₦",
      USD: "$",
      EUR: "€",
      GBP: "£",
      CAD: "C$",
      AUD: "A$",
      JPY: "¥",
      CNY: "¥",
    };
    return symbols[curr] || "₦";
  };

  const formatCurrency = (amount: number) => {
    const symbol = getCurrencySymbol(currency);
    return `${symbol}${amount.toLocaleString()}`;
  };

  useEffect(() => {
    if (destination) {
      researchDestination();
    }
  }, [destination, currentCountry, travelDate, duration]);

  console.log(currentCountry, destination);

  const researchDestination = async () => {
    setLoading(true);

    try {
      // Try Amadeus API first for real flight data
      const flightResult = await AmadeusFlightSearch.getFlightPrices(
        'LOS', // Lagos airport code
        getAirportCode(destination),
        travelDate || new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      )

      if (flightResult.economy && !flightResult.error) {
        console.log('Using Amadeus flight data:', flightResult.economy)
        return flightResult.economy
      }

      // Fallback to Gemini if Amadeus fails
      // Use GeminiTravelSearch for real-time data
      const result = await GeminiTravelSearch.searchTravelData(
        {
          destination,
          origin: currentCountry,
          travelDate,
          duration,
          searchType: "comprehensive",
        }
      );

      console.log("Travel search result:", result);

      if (result.success && result.data) {
        const convertedData = await convertAIDataToDestinationData(
          result.data,
          destination,
          currentCountry,
          travelDate,
          duration
        );
        setDestinationData(convertedData);
        onBudgetCalculated(convertedData);
      } else {
        // Use fallback data if available
        if (result.fallback) {
          const convertedData = await convertAIDataToDestinationData(
            result.fallback,
            destination,
            currentCountry,
            travelDate,
            duration
          );
          setDestinationData(convertedData);
          onBudgetCalculated(convertedData);
        } else {
          throw new Error("GeminiTravelSearch failed");
        }
      }
    } catch (error) {
      console.warn(
        "Using fallback travel data:",
        error
      );
      // Fallback to existing calculation method
      const fallbackData = await calculateDestinationBudget(
        destination,
        currentCountry,
        travelDate,
        duration
      );
      setDestinationData(fallbackData);
      onBudgetCalculated(fallbackData);
    }

    setLoading(false);
  };

  const convertAIDataToDestinationData = async (
    aiData: any,
    dest: string,
    fromCountry: string,
    date: string | null,
    days: number
  ): Promise<DestinationData> => {
    // Convert currency if needed (AI returns USD, we might need NGN)
    const exchangeRate = currency === "NGN" ? 1520 : 1; // USD to NGN rate

    const flightCosts = {
      economy: (aiData.flights?.economy || 500) * exchangeRate,
      business: (aiData.flights?.business || 1200) * exchangeRate,
      firstClass: (aiData.flights?.firstClass || 2500) * exchangeRate,
    };

    const visaCost = (aiData.visa?.cost || 50) * exchangeRate;

    const accommodation = {
      budget: (aiData.accommodation?.budget || 30) * exchangeRate,
      midRange: (aiData.accommodation?.midRange || 80) * exchangeRate,
      luxury: (aiData.accommodation?.luxury || 200) * exchangeRate,
    };

    const dailyExpenses = {
      budget: (aiData.dailyExpenses?.budget || 25) * exchangeRate,
      midRange: (aiData.dailyExpenses?.midRange || 60) * exchangeRate,
      luxury: (aiData.dailyExpenses?.luxury || 150) * exchangeRate,
    };

    const insurance = (aiData.insurance || 25) * exchangeRate;
    const vaccinations = getVaccinationCost(dest);

    const estimatedTotal = {
      budget:
        flightCosts.economy +
        visaCost +
        accommodation.budget * days +
        dailyExpenses.budget * days +
        insurance +
        vaccinations,
      midRange:
        flightCosts.economy +
        visaCost +
        accommodation.midRange * days +
        dailyExpenses.midRange * days +
        insurance +
        vaccinations,
      luxury:
        flightCosts.business +
        visaCost +
        accommodation.luxury * days +
        dailyExpenses.luxury * days +
        insurance +
        vaccinations,
    };

    return {
      destination: dest,
      country: getCountryFromDestination(dest),
      flightCost: flightCosts,
      visaCost,
      accommodation,
      dailyExpenses,
      insurance,
      vaccinations,
      bestTimeToVisit: getBestTimeToVisit(dest),
      averageStayDays: getAverageStay(dest),
      currency: currency,
      exchangeRate: exchangeRate,
      popularActivities: getPopularActivities(dest),
      estimatedTotal,
    };
  };

  const calculateDestinationBudget = async (
    dest: string,
    fromCountry: string,
    date: string | null,
    days: number
  ): Promise<DestinationData> => {
    // Flight costs based on origin country
    const flightCosts = getFlightCosts(dest, fromCountry, date);

    // Visa requirements
    const visaCost = getVisaCost(dest, fromCountry);

    // Accommodation per night
    const accommodation = getAccommodationCosts(dest);

    // Daily expenses
    const dailyExpenses = getDailyExpenses(dest);

    // Insurance and other costs
    const insurance = calculateInsurance(days);
    const vaccinations = getVaccinationCosts(dest, fromCountry);

    // Currency and exchange rate
    const { currency: destCurrency, exchangeRate } = getCurrencyInfo(dest);

    // Calculate totals for different tiers
    const estimatedTotal = {
      budget:
        flightCosts.economy +
        visaCost +
        accommodation.budget * days +
        dailyExpenses.budget * days +
        insurance +
        vaccinations,
      midRange:
        flightCosts.economy +
        visaCost +
        accommodation.midRange * days +
        dailyExpenses.midRange * days +
        insurance +
        vaccinations,
      luxury:
        flightCosts.business +
        visaCost +
        accommodation.luxury * days +
        dailyExpenses.luxury * days +
        insurance +
        vaccinations,
    };

    return {
      destination: dest,
      country: getCountryFromDestination(dest),
      flightCost: flightCosts,
      visaCost,
      accommodation,
      dailyExpenses,
      insurance,
      vaccinations,
      bestTimeToVisit: getBestTimeToVisit(dest),
      averageStayDays: getAverageStay(dest),
      currency: destCurrency,
      exchangeRate,
      popularActivities: getPopularActivities(dest),
      estimatedTotal,
    };
  };

  const getFlightCosts = (
    destination: string,
    fromCountry: string,
    date: string | null
  ) => {
    // Base costs from different countries to popular destinations
    const routeCosts: {
      [key: string]: {
        [key: string]: {
          economy: number;
          business: number;
          firstClass: number;
        };
      };
    } = {
      Nigeria: {
        London: { economy: 450000, business: 1200000, firstClass: 2500000 },
        Paris: { economy: 480000, business: 1300000, firstClass: 2700000 },
        Dubai: { economy: 320000, business: 850000, firstClass: 1800000 },
        "New York": { economy: 650000, business: 1800000, firstClass: 3500000 },
        Tokyo: { economy: 580000, business: 1600000, firstClass: 3200000 },
        Bangkok: { economy: 420000, business: 1100000, firstClass: 2200000 },
        "Cape Town": { economy: 380000, business: 950000, firstClass: 1900000 },
        Sydney: { economy: 720000, business: 2000000, firstClass: 4000000 },
        default: { economy: 500000, business: 1300000, firstClass: 2600000 },
      },
      Ghana: {
        London: { economy: 420000, business: 1100000, firstClass: 2300000 },
        Paris: { economy: 450000, business: 1200000, firstClass: 2500000 },
        Dubai: { economy: 300000, business: 800000, firstClass: 1700000 },
        "New York": { economy: 620000, business: 1700000, firstClass: 3300000 },
        default: { economy: 480000, business: 1250000, firstClass: 2500000 },
      },
      default: {
        default: { economy: 500000, business: 1300000, firstClass: 2600000 },
      },
    };

    const countryRoutes = routeCosts[fromCountry] || routeCosts["default"];
    const destKey = Object.keys(countryRoutes).find((key) =>
      destination.toLowerCase().includes(key.toLowerCase())
    );

    let costs = countryRoutes[destKey || "default"];

    // Adjust for travel date (peak season multiplier)
    if (date && isPeakSeason(date, destination)) {
      costs = {
        economy: costs.economy * 1.3,
        business: costs.business * 1.2,
        firstClass: costs.firstClass * 1.15,
      };
    }

    return costs;
  };

  const getVisaCost = (destination: string, fromCountry: string): number => {
    // Visa costs vary by passport
    const visaCosts: { [key: string]: { [key: string]: number } } = {
      Nigeria: {
        UK: 95000,
        USA: 185000,
        Canada: 120000,
        Schengen: 85000,
        Australia: 150000,
        Japan: 0,
        Dubai: 0,
        Thailand: 0,
        "South Africa": 0,
        default: 50000,
      },
      Ghana: {
        UK: 95000,
        USA: 185000,
        Canada: 120000,
        Schengen: 85000,
        Australia: 150000,
        Japan: 25000,
        Dubai: 0,
        Thailand: 0,
        "South Africa": 0,
        default: 45000,
      },
      default: {
        default: 30000,
      },
    };

    const countryVisas = visaCosts[fromCountry] || visaCosts["default"];

    if (destination.includes("UK") || destination.includes("London"))
      return countryVisas["UK"] || countryVisas["default"];
    if (destination.includes("USA") || destination.includes("New York"))
      return countryVisas["USA"] || countryVisas["default"];
    if (destination.includes("Dubai")) return countryVisas["Dubai"] || 0;
    if (destination.includes("Thailand")) return countryVisas["Thailand"] || 0;
    if (destination.includes("Japan") || destination.includes("Tokyo"))
      return countryVisas["Japan"] || countryVisas["default"];
    if (destination.includes("Australia") || destination.includes("Sydney"))
      return countryVisas["Australia"] || countryVisas["default"];
    if (
      destination.includes("South Africa") ||
      destination.includes("Cape Town")
    )
      return countryVisas["South Africa"] || 0;
    if (
      destination.includes("France") ||
      destination.includes("Germany") ||
      destination.includes("Spain")
    )
      return countryVisas["Schengen"] || countryVisas["default"];

    return countryVisas["default"];
  };

  const getAccommodationCosts = (destination: string) => {
    const costs: {
      [key: string]: { budget: number; midRange: number; luxury: number };
    } = {
      London: { budget: 25000, midRange: 65000, luxury: 150000 },
      Paris: { budget: 22000, midRange: 60000, luxury: 140000 },
      Dubai: { budget: 30000, midRange: 80000, luxury: 200000 },
      "New York": { budget: 35000, midRange: 90000, luxury: 250000 },
      Tokyo: { budget: 20000, midRange: 55000, luxury: 130000 },
      Bangkok: { budget: 8000, midRange: 25000, luxury: 80000 },
      "Cape Town": { budget: 15000, midRange: 40000, luxury: 100000 },
      Sydney: { budget: 28000, midRange: 75000, luxury: 180000 },
      default: { budget: 20000, midRange: 50000, luxury: 120000 },
    };

    const destKey = Object.keys(costs).find((key) =>
      destination.toLowerCase().includes(key.toLowerCase())
    );

    return costs[destKey || "default"];
  };

  const getDailyExpenses = (destination: string) => {
    const costs: {
      [key: string]: { budget: number; midRange: number; luxury: number };
    } = {
      London: { budget: 15000, midRange: 35000, luxury: 80000 },
      Paris: { budget: 14000, midRange: 32000, luxury: 75000 },
      Dubai: { budget: 18000, midRange: 45000, luxury: 100000 },
      "New York": { budget: 20000, midRange: 50000, luxury: 120000 },
      Tokyo: { budget: 12000, midRange: 30000, luxury: 70000 },
      Bangkok: { budget: 5000, midRange: 15000, luxury: 40000 },
      "Cape Town": { budget: 8000, midRange: 20000, luxury: 50000 },
      Sydney: { budget: 16000, midRange: 40000, luxury: 90000 },
      default: { budget: 12000, midRange: 30000, luxury: 70000 },
    };

    const destKey = Object.keys(costs).find((key) =>
      destination.toLowerCase().includes(key.toLowerCase())
    );

    return costs[destKey || "default"];
  };

  const calculateInsurance = (days: number): number => {
    return Math.max(25000, days * 1500);
  };

  const getVaccinationCosts = (
    destination: string,
    fromCountry: string
  ): number => {
    const highRiskDestinations = [
      "India",
      "Thailand",
      "Kenya",
      "Tanzania",
      "Brazil",
      "Peru",
    ];
    const isHighRisk = highRiskDestinations.some((country) =>
      destination.includes(country)
    );

    // Some countries may already have certain vaccinations
    const baseVaccinationCost =
      fromCountry === "Nigeria" || fromCountry === "Ghana" ? 30000 : 45000;

    return isHighRisk ? baseVaccinationCost : 0;
  };

  const getVaccinationCost = (destination: string): number => {
    const highRiskDestinations = [
      "India",
      "Thailand",
      "Kenya",
      "Tanzania",
      "Brazil",
      "Peru",
    ];
    const isHighRisk = highRiskDestinations.some((country) =>
      destination.includes(country)
    );

    return isHighRisk ? 30000 : 0;
  };

  const getCurrencyInfo = (destination: string) => {
    const currencies: {
      [key: string]: { currency: string; exchangeRate: number };
    } = {
      London: { currency: "GBP", exchangeRate: 1950 },
      Paris: { currency: "EUR", exchangeRate: 1650 },
      Dubai: { currency: "AED", exchangeRate: 415 },
      "New York": { currency: "USD", exchangeRate: 1520 },
      Tokyo: { currency: "JPY", exchangeRate: 10.5 },
      Bangkok: { currency: "THB", exchangeRate: 43 },
      "Cape Town": { currency: "ZAR", exchangeRate: 85 },
      Sydney: { currency: "AUD", exchangeRate: 1050 },
      default: { currency: "USD", exchangeRate: 1520 },
    };

    const destKey = Object.keys(currencies).find((key) =>
      destination.toLowerCase().includes(key.toLowerCase())
    );

    return currencies[destKey || "default"];
  };

  const getCountryFromDestination = (destination: string): string => {
    const countries: { [key: string]: string } = {
      London: "United Kingdom",
      Paris: "France",
      Dubai: "United Arab Emirates",
      "New York": "United States",
      Tokyo: "Japan",
      Bangkok: "Thailand",
      "Cape Town": "South Africa",
      Sydney: "Australia",
    };

    const destKey = Object.keys(countries).find((key) =>
      destination.toLowerCase().includes(key.toLowerCase())
    );

    return countries[destKey || "default"] || destination;
  };

  const getBestTimeToVisit = (destination: string): string[] => {
    const seasons: { [key: string]: string[] } = {
      London: ["May", "June", "July", "August", "September"],
      Paris: ["April", "May", "June", "September", "October"],
      Dubai: ["November", "December", "January", "February", "March"],
      "New York": ["April", "May", "June", "September", "October"],
      Tokyo: ["March", "April", "May", "September", "October", "November"],
      Bangkok: ["November", "December", "January", "February"],
      "Cape Town": ["November", "December", "January", "February", "March"],
      Sydney: ["September", "October", "November", "December", "January"],
      default: ["Year-round"],
    };

    const destKey = Object.keys(seasons).find((key) =>
      destination.toLowerCase().includes(key.toLowerCase())
    );

    return seasons[destKey || "default"];
  };

  const getAverageStay = (destination: string): number => {
    const stays: { [key: string]: number } = {
      London: 5,
      Paris: 4,
      Dubai: 4,
      "New York": 6,
      Tokyo: 7,
      Bangkok: 5,
      "Cape Town": 6,
      Sydney: 8,
      default: 5,
    };

    const destKey = Object.keys(stays).find((key) =>
      destination.toLowerCase().includes(key.toLowerCase())
    );

    return stays[destKey || "default"];
  };

  const getPopularActivities = (destination: string): string[] => {
    const activities: { [key: string]: string[] } = {
      London: [
        "British Museum",
        "Tower of London",
        "London Eye",
        "West End Shows",
        "Hyde Park",
      ],
      Paris: [
        "Eiffel Tower",
        "Louvre Museum",
        "Notre-Dame",
        "Seine River Cruise",
        "Montmartre",
      ],
      Dubai: [
        "Burj Khalifa",
        "Desert Safari",
        "Dubai Mall",
        "Palm Jumeirah",
        "Gold Souk",
      ],
      "New York": [
        "Statue of Liberty",
        "Central Park",
        "Broadway Shows",
        "Empire State Building",
        "Times Square",
      ],
      Tokyo: [
        "Senso-ji Temple",
        "Shibuya Crossing",
        "Mount Fuji",
        "Tsukiji Market",
        "Imperial Palace",
      ],
      Bangkok: [
        "Grand Palace",
        "Wat Pho",
        "Floating Markets",
        "Chatuchak Market",
        "Khao San Road",
      ],
      "Cape Town": [
        "Table Mountain",
        "Robben Island",
        "Wine Tours",
        "Penguin Colony",
        "V&A Waterfront",
      ],
      Sydney: [
        "Opera House",
        "Harbour Bridge",
        "Bondi Beach",
        "Blue Mountains",
        "Taronga Zoo",
      ],
      default: [
        "City Tours",
        "Local Markets",
        "Museums",
        "Cultural Sites",
        "Nature Walks",
      ],
    };

    const destKey = Object.keys(activities).find((key) =>
      destination.toLowerCase().includes(key.toLowerCase())
    );

    return activities[destKey || "default"];
  };

  const isPeakSeason = (date: string, destination: string): boolean => {
    const month = new Date(date).getMonth() + 1;

    const peakSeasons: { [key: string]: number[] } = {
      London: [6, 7, 8], // Summer
      Paris: [6, 7, 8, 12], // Summer + Christmas
      Dubai: [12, 1, 2, 3], // Winter
      "New York": [6, 7, 8, 12], // Summer + Christmas
      Tokyo: [3, 4, 10, 11], // Cherry blossom + Autumn
      Bangkok: [12, 1, 2], // Cool season
      "Cape Town": [12, 1, 2], // Summer
      Sydney: [12, 1, 2], // Summer
      default: [6, 7, 8, 12],
    };

    const destKey = Object.keys(peakSeasons).find((key) =>
      destination.toLowerCase().includes(key.toLowerCase())
    );

    return peakSeasons[destKey || "default"].includes(month);
  };

  const tiers = [
    {
      id: "budget",
      name: "Budget Traveler",
      description: "Hostels, local food, public transport",
      icon: "🎒",
    },
    {
      id: "midRange",
      name: "Comfort Traveler",
      description: "3-star hotels, mix of local & tourist spots",
      icon: "🏨",
    },
    {
      id: "luxury",
      name: "Luxury Traveler",
      description: "5-star hotels, fine dining, premium experiences",
      icon: "✨",
    },
  ];

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6 sm:p-8">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 sm:h-12 sm:w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
            <h3 className="text-base sm:text-lg font-semibold mb-2">
              Researching {destination}...
            </h3>
            <p className="text-gray-600 text-sm sm:text-base">
              Calculating flights from {currentCountry}, visas, accommodation,
              and local costs
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const getAirportCode = (destination: string): string => {
    const airportCodes: { [key: string]: string } = {
      'London': 'LHR',
      'Paris': 'CDG',
      'Dubai': 'DXB',
      'New York': 'JFK',
      'Tokyo': 'NRT',
      'Bangkok': 'BKK',
      'Sydney': 'SYD',
      'Rome': 'FCO',
      'Barcelona': 'BCN',
      'Amsterdam': 'AMS',
      'Singapore': 'SIN',
      'Istanbul': 'IST',
      'Cairo': 'CAI',
      'Mumbai': 'BOM',
      'Cape Town': 'CPT',
      'Nairobi': 'NBO',
      'Accra': 'ACC',
      'Lagos': 'LOS',
      'Abuja': 'ABV'
    }

    const destKey = Object.keys(airportCodes).find(key => 
      destination.toLowerCase().includes(key.toLowerCase())
    )
    
    return airportCodes[destKey || 'LHR'] || 'LHR' // Default to London Heathrow
  }

  if (!destinationData) return null;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Destination Overview */}
      <Card>
        <CardHeader>
          <h3 className="text-lg sm:text-xl font-bold text-gray-900 flex items-center gap-2">
            <MapPin className="h-5 w-5 sm:h-6 sm:w-6 text-purple-600" />
            {destinationData.destination} Research Results
          </h3>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-6">
            <div className="text-center p-2 sm:p-3 bg-blue-50 rounded-lg">
              <Plane className="h-4 w-4 sm:h-6 sm:w-6 text-blue-600 mx-auto mb-1 sm:mb-2" />
              <div className="text-xs sm:text-sm text-blue-800">
                Flight (Economy)
              </div>
              <div className="text-sm sm:text-xl font-bold text-blue-900">
                {formatCurrency(destinationData.flightCost.economy)}
              </div>
            </div>
            <div className="text-center p-2 sm:p-3 bg-green-50 rounded-lg">
              <DollarSign className="h-4 w-4 sm:h-6 sm:w-6 text-green-600 mx-auto mb-1 sm:mb-2" />
              <div className="text-xs sm:text-sm text-green-800">Visa Cost</div>
              <div className="text-sm sm:text-xl font-bold text-green-900">
                {formatCurrency(destinationData.visaCost)}
              </div>
            </div>
            <div className="text-center p-2 sm:p-3 bg-purple-50 rounded-lg">
              <Calendar className="h-4 w-4 sm:h-6 sm:w-6 text-purple-600 mx-auto mb-1 sm:mb-2" />
              <div className="text-xs sm:text-sm text-purple-800">
                Best Time
              </div>
              <div className="text-sm sm:text-lg font-bold text-purple-900">
                {destinationData.bestTimeToVisit.slice(0, 2).join(", ")}
              </div>
            </div>
            <div className="text-center p-2 sm:p-3 bg-orange-50 rounded-lg">
              <Star className="h-4 w-4 sm:h-6 sm:w-6 text-orange-600 mx-auto mb-1 sm:mb-2" />
              <div className="text-xs sm:text-sm text-orange-800">
                Avg. Stay
              </div>
              <div className="text-sm sm:text-lg font-bold text-orange-900">
                {destinationData.averageStayDays} days
              </div>
            </div>
          </div>

          <div className="bg-amber-50 p-3 sm:p-4 rounded-lg border border-amber-200">
            <h4 className="font-medium text-amber-900 mb-2 flex items-center gap-2 text-sm sm:text-base">
              <Info className="h-3 w-3 sm:h-4 sm:w-4" />
              Travel Tips for {destinationData.destination}
            </h4>
            <ul className="text-xs sm:text-sm text-amber-800 space-y-1">
              <li>
                • Best time to visit:{" "}
                {destinationData.bestTimeToVisit.join(", ")}
              </li>
              <li>
                • Local currency: {destinationData.currency} (
                {formatCurrency(destinationData.exchangeRate)} per unit)
              </li>
              <li>
                • Popular activities:{" "}
                {destinationData.popularActivities.slice(0, 3).join(", ")}
              </li>
              {destinationData.vaccinations > 0 && (
                <li>
                  • Vaccinations required:{" "}
                  {formatCurrency(destinationData.vaccinations)}
                </li>
              )}
              <li>
                • Flight route: {currentCountry} → {destinationData.destination}
              </li>
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* Travel Style Selection */}
      <Card>
        <CardHeader>
          <h3 className="text-base sm:text-lg font-semibold text-gray-900">
            Choose Your Travel Style
          </h3>
          <p className="text-gray-600 text-sm sm:text-base">
            Select your preferred comfort level to get accurate budget estimates
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:gap-4">
            {tiers.map((tier) => (
              <motion.button
                key={tier.id}
                onClick={() => setSelectedTier(tier.id as any)}
                className={`p-3 sm:p-4 rounded-xl border-2 transition-all text-left ${
                  selectedTier === tier.id
                    ? "border-purple-500 bg-purple-50"
                    : "border-gray-200 hover:border-gray-300"
                }`}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 sm:gap-4">
                    <div className="text-xl sm:text-2xl">{tier.icon}</div>
                    <div>
                      <h4 className="font-semibold text-gray-900 text-sm sm:text-base">
                        {tier.name}
                      </h4>
                      <p className="text-gray-600 text-xs sm:text-sm">
                        {tier.description}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg sm:text-xl font-bold text-purple-600">
                      {formatCurrency(
                        destinationData.estimatedTotal[
                          tier.id as keyof typeof destinationData.estimatedTotal
                        ]
                      )}
                    </div>
                    <div className="text-xs sm:text-sm text-gray-500">
                      Total estimated
                    </div>
                  </div>
                </div>
              </motion.button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Detailed Breakdown */}
      <Card>
        <CardHeader>
          <h3 className="text-base sm:text-lg font-semibold text-gray-900">
            Budget Breakdown ({tiers.find((t) => t.id === selectedTier)?.name})
          </h3>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 sm:space-y-4">
            <div className="flex justify-between items-center p-2 sm:p-3 bg-gray-50 rounded-lg">
              <span className="flex items-center gap-2 text-sm sm:text-base">
                <Plane className="h-3 w-3 sm:h-4 sm:w-4 text-gray-600" />
                Round-trip Flight (Economy)
              </span>
              <span className="font-semibold text-sm sm:text-base">
                {formatCurrency(destinationData.flightCost.economy)}
              </span>
            </div>

            {destinationData.visaCost > 0 && (
              <div className="flex justify-between items-center p-2 sm:p-3 bg-gray-50 rounded-lg">
                <span className="flex items-center gap-2 text-sm sm:text-base">
                  <DollarSign className="h-3 w-3 sm:h-4 sm:w-4 text-gray-600" />
                  Visa Application
                </span>
                <span className="font-semibold text-sm sm:text-base">
                  {formatCurrency(destinationData.visaCost)}
                </span>
              </div>
            )}

            <div className="flex justify-between items-center p-2 sm:p-3 bg-gray-50 rounded-lg">
              <span className="flex items-center gap-2 text-sm sm:text-base">
                <MapPin className="h-3 w-3 sm:h-4 sm:w-4 text-gray-600" />
                Accommodation ({duration} nights)
              </span>
              <span className="font-semibold text-sm sm:text-base">
                {formatCurrency(
                  destinationData.accommodation[selectedTier] * duration
                )}
              </span>
            </div>

            <div className="flex justify-between items-center p-2 sm:p-3 bg-gray-50 rounded-lg">
              <span className="flex items-center gap-2 text-sm sm:text-base">
                <DollarSign className="h-3 w-3 sm:h-4 sm:w-4 text-gray-600" />
                Daily Expenses ({duration} days)
              </span>
              <span className="font-semibold text-sm sm:text-base">
                {formatCurrency(
                  destinationData.dailyExpenses[selectedTier] * duration
                )}
              </span>
            </div>

            <div className="flex justify-between items-center p-2 sm:p-3 bg-gray-50 rounded-lg">
              <span className="flex items-center gap-2 text-sm sm:text-base">
                <DollarSign className="h-3 w-3 sm:h-4 sm:w-4 text-gray-600" />
                Travel Insurance
              </span>
              <span className="font-semibold text-sm sm:text-base">
                {formatCurrency(destinationData.insurance)}
              </span>
            </div>

            {destinationData.vaccinations > 0 && (
              <div className="flex justify-between items-center p-2 sm:p-3 bg-gray-50 rounded-lg">
                <span className="flex items-center gap-2 text-sm sm:text-base">
                  <DollarSign className="h-3 w-3 sm:h-4 sm:w-4 text-gray-600" />
                  Vaccinations
                </span>
                <span className="font-semibold text-sm sm:text-base">
                  {formatCurrency(destinationData.vaccinations)}
                </span>
              </div>
            )}

            <div className="border-t pt-3 sm:pt-4">
              <div className="flex justify-between items-center p-3 sm:p-4 bg-purple-50 rounded-lg border border-purple-200">
                <span className="font-semibold text-purple-900 text-sm sm:text-base">
                  Total Estimated Budget
                </span>
                <span className="text-xl sm:text-2xl font-bold text-purple-600">
                  {formatCurrency(destinationData.estimatedTotal[selectedTier])}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
