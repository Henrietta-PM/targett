import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Calendar,
  MapPin,
  Clock,
  DollarSign,
  Plus,
  Check,
  Star,
  Users,
  Camera,
  Utensils,
  Mountain,
  Building,
} from "lucide-react";
import { Button } from "../ui/Button";
import { Card, CardContent, CardHeader } from "../ui/Card";
import { supabase, Database } from "../../lib/supabase";
import toast from "react-hot-toast";

type Trip = Database["public"]["Tables"]["goals"]["Row"];

interface Activity {
  id: string;
  name: string;
  description: string;
  duration: number; // in hours
  cost: number;
  category:
    | "sightseeing"
    | "food"
    | "adventure"
    | "culture"
    | "shopping"
    | "nightlife";
  timeOfDay: "morning" | "afternoon" | "evening" | "full-day";
  popularity: number; // 1-5 rating
  location: string;
  bookingUrl?: string;
}

interface DayPlan {
  day: number;
  date: string;
  activities: Activity[];
  totalCost: number;
  totalDuration: number;
}

interface TripItineraryProps {
  trip: Trip;
  currency?: string;
  onActivitySelect: (activity: any, isSelected: boolean) => void;
  isPlanning?: boolean;
  selectedActivities?: any[];
  showItineraryAndActivities?: boolean;
}

export const TripItinerary: React.FC<TripItineraryProps> = ({
  trip,
  currency = "NGN",
  onActivitySelect,
  isPlanning = false,
  selectedActivities = [],
  showItineraryAndActivities = false,
}) => {
  const [itinerary, setItinerary] = useState<DayPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [localSelectedActivities, setLocalSelectedActivities] = useState<
    Set<string>
  >(new Set());
  const [totalItineraryCost, setTotalItineraryCost] = useState(0);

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

  const formatAmount = (amount: number) => {
    const symbol = getCurrencySymbol(currency);
    return `${symbol}${amount.toLocaleString()}`;
  };

  useEffect(() => {
    generateItinerary();
  }, [trip]);

  useEffect(() => {
    if (isPlanning) {
      const selectedIds = new Set(selectedActivities.map((a) => a.id));
      setLocalSelectedActivities(selectedIds);
      const totalCost = selectedActivities.reduce(
        (sum, activity) => sum + activity.cost,
        0
      );
      setTotalItineraryCost(totalCost);
    }
  }, [selectedActivities, isPlanning]);

  const generateItinerary = async () => {
    setLoading(true);

    try {
      // Calculate trip duration
      const duration = calculateTripDuration();

      // Get activities from Gemini
      const activities = await fetchActivitiesFromGemini(
        trip.category,
        duration
      );

      // Generate day-by-day itinerary
      const dayPlans = generateDayPlans(activities, duration);

      setItinerary(dayPlans);
    } catch (error) {
      console.error("Failed to generate itinerary:", error);
      // Fallback to mock data
      const mockItinerary = generateMockItinerary();
      setItinerary(mockItinerary);
    } finally {
      setLoading(false);
    }
  };

  const calculateTripDuration = (): number => {
    if (!trip.target_date) return 7; // Default 7 days

    // For now, we'll use a default duration or extract from trip description
    // In a real app, you might store duration separately
    return 7; // Default to 7 days, can be made configurable
  };

  const fetchActivitiesFromGemini = async (
    destination: string,
    duration: number
  ): Promise<Activity[]> => {
    try {
      const { data, error } = await supabase.functions.invoke(
        "travel-ai-search",
        {
          body: {
            destination,
            origin: "",
            duration,
            searchType: "itinerary",
          },
        }
      );

      if (!error && data?.success && data?.data?.activities) {
        console.log("DATA", data);
        return data.data.activities.map((activity: any, index: number) => ({
          id: `activity-${index}`,
          name: activity.name || activity.title,
          description: activity.description || `Experience ${activity.name}`,
          duration: activity.duration || 3,
          cost: (activity.price || 25) * 1520, // Convert USD to NGN
          category: activity.category || "sightseeing",
          timeOfDay: activity.timeOfDay || "afternoon",
          popularity: activity.rating || 4,
          location: activity.location || destination,
          bookingUrl: activity.bookingUrl || "https://www.viator.com/",
        }));
      }
    } catch (error) {
      console.error("Gemini itinerary search failed:", error);
    }

    // Fallback to destination-specific activities
    return getDestinationActivities(destination);
  };

  const getDestinationActivities = (destination: string): Activity[] => {
    const activities: { [key: string]: Activity[] } = {
      London: [
        {
          id: "london-1",
          name: "Tower of London Tour",
          description: "Explore the historic fortress and see the Crown Jewels",
          duration: 3,
          cost: 40000,
          category: "culture",
          timeOfDay: "morning",
          popularity: 5,
          location: "Tower Hill",
          bookingUrl: "https://www.hrp.org.uk/tower-of-london/",
        },
        {
          id: "london-2",
          name: "Thames River Cruise",
          description: "Scenic boat tour along the River Thames",
          duration: 2,
          cost: 25000,
          category: "sightseeing",
          timeOfDay: "afternoon",
          popularity: 4,
          location: "Westminster Pier",
          bookingUrl: "https://www.thamesclippers.com/",
        },
        {
          id: "london-3",
          name: "West End Show",
          description:
            "World-class theater performance in London's theater district",
          duration: 3,
          cost: 60000,
          category: "nightlife",
          timeOfDay: "evening",
          popularity: 5,
          location: "West End",
          bookingUrl: "https://www.officiallondontheatre.com/",
        },
        {
          id: "london-4",
          name: "British Museum Visit",
          description: "Explore world history and culture",
          duration: 4,
          cost: 0,
          category: "culture",
          timeOfDay: "full-day",
          popularity: 5,
          location: "Bloomsbury",
          bookingUrl: "https://www.britishmuseum.org/",
        },
        {
          id: "london-5",
          name: "Camden Market Food Tour",
          description: "Taste diverse international cuisine",
          duration: 3,
          cost: 35000,
          category: "food",
          timeOfDay: "afternoon",
          popularity: 4,
          location: "Camden",
          bookingUrl: "https://www.viator.com/",
        },
        {
          id: "london-6",
          name: "Hyde Park Walk",
          description: "Peaceful stroll through London's famous park",
          duration: 2,
          cost: 0,
          category: "sightseeing",
          timeOfDay: "morning",
          popularity: 3,
          location: "Hyde Park",
          bookingUrl: "",
        },
      ],
      Paris: [
        {
          id: "paris-1",
          name: "Eiffel Tower Visit",
          description: "Iconic iron tower with panoramic city views",
          duration: 3,
          cost: 30000,
          category: "sightseeing",
          timeOfDay: "afternoon",
          popularity: 5,
          location: "Champ de Mars",
          bookingUrl: "https://www.toureiffel.paris/",
        },
        {
          id: "paris-2",
          name: "Louvre Museum Tour",
          description: "World's largest art museum including Mona Lisa",
          duration: 4,
          cost: 20000,
          category: "culture",
          timeOfDay: "full-day",
          popularity: 5,
          location: "Louvre",
          bookingUrl: "https://www.louvre.fr/",
        },
        {
          id: "paris-3",
          name: "Seine River Dinner Cruise",
          description: "Romantic evening cruise with French cuisine",
          duration: 3,
          cost: 55000,
          category: "food",
          timeOfDay: "evening",
          popularity: 4,
          location: "Seine River",
          bookingUrl: "https://www.bateaux-parisiens.com/",
        },
        {
          id: "paris-4",
          name: "Montmartre Walking Tour",
          description: "Explore the artistic quarter and Sacré-Cœur",
          duration: 3,
          cost: 15000,
          category: "culture",
          timeOfDay: "morning",
          popularity: 4,
          location: "Montmartre",
          bookingUrl: "https://www.viator.com/",
        },
        {
          id: "paris-5",
          name: "Versailles Day Trip",
          description: "Opulent palace and magnificent gardens",
          duration: 8,
          cost: 45000,
          category: "culture",
          timeOfDay: "full-day",
          popularity: 5,
          location: "Versailles",
          bookingUrl: "https://www.chateauversailles.fr/",
        },
        {
          id: "paris-6",
          name: "Latin Quarter Food Tour",
          description: "Taste authentic French pastries and cuisine",
          duration: 3,
          cost: 40000,
          category: "food",
          timeOfDay: "afternoon",
          popularity: 4,
          location: "Latin Quarter",
          bookingUrl: "https://www.viator.com/",
        },
      ],
      Dubai: [
        {
          id: "dubai-1",
          name: "Burj Khalifa Observation Deck",
          description: "World's tallest building with stunning views",
          duration: 2,
          cost: 45000,
          category: "sightseeing",
          timeOfDay: "afternoon",
          popularity: 5,
          location: "Downtown Dubai",
          bookingUrl: "https://www.burjkhalifa.ae/",
        },
        {
          id: "dubai-2",
          name: "Desert Safari Adventure",
          description: "Dune bashing, camel riding, and BBQ dinner",
          duration: 6,
          cost: 55000,
          category: "adventure",
          timeOfDay: "evening",
          popularity: 5,
          location: "Dubai Desert",
          bookingUrl: "https://www.viator.com/",
        },
        {
          id: "dubai-3",
          name: "Dubai Mall & Aquarium",
          description: "Shopping and underwater tunnel experience",
          duration: 4,
          cost: 35000,
          category: "shopping",
          timeOfDay: "afternoon",
          popularity: 4,
          location: "Downtown Dubai",
          bookingUrl: "https://www.thedubaiaquarium.com/",
        },
        {
          id: "dubai-4",
          name: "Dubai Marina Dhow Cruise",
          description: "Traditional boat cruise with dinner",
          duration: 3,
          cost: 40000,
          category: "food",
          timeOfDay: "evening",
          popularity: 4,
          location: "Dubai Marina",
          bookingUrl: "https://www.viator.com/",
        },
        {
          id: "dubai-5",
          name: "Gold & Spice Souks",
          description: "Traditional markets in old Dubai",
          duration: 3,
          cost: 10000,
          category: "shopping",
          timeOfDay: "morning",
          popularity: 3,
          location: "Deira",
          bookingUrl: "https://www.viator.com/",
        },
        {
          id: "dubai-6",
          name: "Palm Jumeirah Atlantis",
          description: "Luxury resort and water park experience",
          duration: 6,
          cost: 80000,
          category: "adventure",
          timeOfDay: "full-day",
          popularity: 4,
          location: "Palm Jumeirah",
          bookingUrl: "https://www.atlantis.com/",
        },
      ],
    };

    const destKey = Object.keys(activities).find((key) =>
      destination.toLowerCase().includes(key.toLowerCase())
    );

    return activities[destKey || "London"] || activities["London"];
  };

  const generateDayPlans = (
    activities: Activity[],
    duration: number
  ): DayPlan[] => {
    const dayPlans: DayPlan[] = [];
    const startDate = trip.target_date
      ? new Date(trip.target_date)
      : new Date();

    // Distribute activities across days
    const activitiesPerDay = Math.ceil(activities.length / duration);

    for (let day = 1; day <= duration; day++) {
      const dayDate = new Date(startDate);
      dayDate.setDate(startDate.getDate() + day - 1);

      const startIndex = (day - 1) * activitiesPerDay;
      const endIndex = Math.min(
        startIndex + activitiesPerDay,
        activities.length
      );
      const dayActivities = activities.slice(startIndex, endIndex);

      // Balance the day with different types of activities
      const balancedActivities = balanceDayActivities(dayActivities, day);

      dayPlans.push({
        day,
        date: dayDate.toLocaleDateString(),
        activities: balancedActivities,
        totalCost: balancedActivities.reduce(
          (sum, activity) => sum + activity.cost,
          0
        ),
        totalDuration: balancedActivities.reduce(
          (sum, activity) => sum + activity.duration,
          0
        ),
      });
    }

    return dayPlans;
  };

  const balanceDayActivities = (
    activities: Activity[],
    dayNumber: number
  ): Activity[] => {
    // Try to balance each day with morning, afternoon, and evening activities
    const morning = activities.filter((a) => a.timeOfDay === "morning");
    const afternoon = activities.filter(
      (a) => a.timeOfDay === "afternoon" || a.timeOfDay === "full-day"
    );
    const evening = activities.filter((a) => a.timeOfDay === "evening");

    const balanced: Activity[] = [];

    // Add one from each time period if available
    if (morning.length > 0) balanced.push(morning[0]);
    if (afternoon.length > 0) balanced.push(afternoon[0]);
    if (evening.length > 0) balanced.push(evening[0]);

    // Fill remaining slots
    const remaining = activities.filter((a) => !balanced.includes(a));
    balanced.push(...remaining.slice(0, Math.max(0, 3 - balanced.length)));

    return balanced;
  };

  const generateMockItinerary = (): DayPlan[] => {
    const mockActivities = getDestinationActivities(trip.category);
    return generateDayPlans(mockActivities, 7);
  };

  const handleActivityToggle = (activity: Activity) => {
    const newSelected = new Set(localSelectedActivities);
    const isCurrentlySelected = newSelected.has(activity.id);
    
    // Ensure activity has a valid cost
    const activityCost = parseFloat(activity.cost?.toString()) || 0;

    if (isCurrentlySelected) {
      newSelected.delete(activity.id);
      setTotalItineraryCost((prev) => prev - activityCost);
      if (isPlanning) {
        onActivitySelect({ ...activity, cost: activityCost }, false);
      } else {
        toast.success(`Removed ${activity.name} from your budget`);
      }
    } else {
      newSelected.add(activity.id);
      setTotalItineraryCost((prev) => prev + activityCost);
      if (isPlanning) {
        onActivitySelect({ ...activity, cost: activityCost }, true);
      } else {
        toast.success(`Added ${activity.name} to your budget`);
      }
    }

    setLocalSelectedActivities(newSelected);
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "sightseeing":
        return Camera;
      case "food":
        return Utensils;
      case "adventure":
        return Mountain;
      case "culture":
        return Building;
      case "shopping":
        return Building;
      case "nightlife":
        return Star;
      default:
        return MapPin;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "sightseeing":
        return "text-blue-600 bg-blue-100";
      case "food":
        return "text-orange-600 bg-orange-100";
      case "adventure":
        return "text-green-600 bg-green-100";
      case "culture":
        return "text-purple-600 bg-purple-100";
      case "shopping":
        return "text-pink-600 bg-pink-100";
      case "nightlife":
        return "text-indigo-600 bg-indigo-100";
      default:
        return "text-gray-600 bg-gray-100";
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
            <h3 className="text-lg font-semibold mb-2">
              Generating Your Itinerary...
            </h3>
            <p className="text-gray-600">
              Creating personalized activities for {trip.category}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {showItineraryAndActivities && (
        <div className="mb-8">
          <h3 className="text-xl font-bold text-gray-900 mb-4">Day-by-Day Itinerary</h3>
          <p className="text-gray-600 mb-6">
            Here's a suggested itinerary for your trip. Click on activities to add them to your budget.
          </p>
        </div>
      )}

      {/* Itinerary Summary */}
      {!isPlanning && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <h3 className="text-base sm:text-lg font-semibold text-gray-900 flex items-center gap-2">
                <Calendar className="h-4 w-4 sm:h-5 sm:w-5 text-purple-600" />
                {itinerary.length}-Day Itinerary for {trip.category}
              </h3>
              <div className="text-right">
                <div className="text-xs sm:text-sm text-gray-600">
                  Selected Activities Cost
                </div>
                <div className="text-lg sm:text-xl font-bold text-purple-600">
                  {formatAmount(totalItineraryCost)}
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-4 sm:mb-6">
              <div className="text-center p-3 sm:p-4 bg-blue-50 rounded-lg">
                <Calendar className="h-5 w-5 sm:h-6 sm:w-6 text-blue-600 mx-auto mb-2" />
                <div className="text-xs sm:text-sm text-blue-800">Trip Duration</div>
                <div className="text-lg sm:text-xl font-bold text-blue-900">
                  {itinerary.length} Days
                </div>
              </div>
              <div className="text-center p-3 sm:p-4 bg-green-50 rounded-lg">
                <MapPin className="h-5 w-5 sm:h-6 sm:w-6 text-green-600 mx-auto mb-2" />
                <div className="text-xs sm:text-sm text-green-800">Total Activities</div>
                <div className="text-lg sm:text-xl font-bold text-green-900">
                  {itinerary.reduce(
                    (sum, day) => sum + day.activities.length,
                    0
                  )}
                </div>
              </div>
              <div className="text-center p-3 sm:p-4 bg-purple-50 rounded-lg">
                <DollarSign className="h-5 w-5 sm:h-6 sm:w-6 text-purple-600 mx-auto mb-2" />
                <div className="text-xs sm:text-sm text-purple-800">Est. Total Cost</div>
                <div className="text-lg sm:text-xl font-bold text-purple-900">
                  {formatAmount(
                    itinerary.reduce((sum, day) => sum + day.totalCost, 0)
                  )}
                </div>
              </div>
            </div>

            <div className="bg-amber-50 p-3 sm:p-4 rounded-lg border border-amber-200">
              <h4 className="font-medium text-amber-900 mb-2 text-sm sm:text-base">
                💡 How to Use This Itinerary
              </h4>
              <ul className="text-xs sm:text-sm text-amber-800 space-y-1">
                <li>
                  • Click activities to add their cost to your trip budget
                </li>
                <li>• Activities are organized by day and time of day</li>
                <li>• Costs are estimates - actual prices may vary</li>
                <li>• Use booking links to reserve activities in advance</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      )}

      {isPlanning && (
        <div className="bg-blue-50 p-3 sm:p-4 rounded-lg border border-blue-200 mb-4 sm:mb-6">
          <h4 className="font-medium text-blue-900 mb-2 text-sm sm:text-base">
            💡 Activity Planning
          </h4>
          <p className="text-xs sm:text-sm text-blue-800 mb-3">
            Select activities you want to include in your trip budget. Selected
            activities will be added to your trip's activities tab.
          </p>
          <div className="flex justify-between items-center text-xs sm:text-sm">
            <span className="text-blue-800">
              Selected: {selectedActivities.length} activities
            </span>
            <span className="font-semibold text-blue-900">
              {formatAmount(totalItineraryCost)}
            </span>
          </div>
        </div>
      )}

      {/* Day-by-Day Itinerary */}
      <div className="space-y-4 sm:space-y-6">
        {itinerary.map((dayPlan) => (
          <div className="mb-6 sm:mb-8">
            <h3 className="text-lg sm:text-xl font-bold text-gray-900 mb-3 sm:mb-4">Day-by-Day Itinerary</h3>
            <p className="text-sm sm:text-base text-gray-600 mb-4 sm:mb-6">
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: dayPlan.day * 0.1 }}
          >
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900">
                    Day {dayPlan.day} - {dayPlan.date}
                  </h3>
                  <div className="text-right">
                    <div className="text-xs sm:text-sm text-gray-600">Day Total</div>
                    <div className="text-sm sm:text-lg font-bold text-gray-900">
                      {formatAmount(dayPlan.totalCost)}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 sm:gap-4 text-xs sm:text-sm text-gray-600">
                  <div className="flex items-center gap-1">
                    <Clock className="h-3 w-3 sm:h-4 sm:w-4" />
                    <span>{dayPlan.totalDuration} hours</span>
                  </div> 
                  <div className="flex items-center gap-1">
                    <MapPin className="h-3 w-3 sm:h-4 sm:w-4" /> 
                    <span>{dayPlan.activities.length} activities</span>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 sm:space-y-4">
                  {dayPlan.activities.map((activity) => {
                    const Icon = getCategoryIcon(activity.category);
                    const isSelected = selectedActivities.includes(activity.id);

                    return (
                      <motion.div
                        key={activity.id}
                        className={`p-3 sm:p-4 rounded-lg border-2 transition-all cursor-pointer ${
                          localSelectedActivities.has(activity.id)
                            ? "border-purple-500 bg-purple-50"
                            : "border-gray-200 hover:border-purple-300"
                        }`}
                        onClick={() => handleActivityToggle(activity)}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        <div className="flex items-start gap-3 sm:gap-4">
                          <div
                            className={`p-1.5 sm:p-2 rounded-lg ${getCategoryColor(activity.category)}`}
                          >
                            <Icon className="h-3 w-3 sm:h-4 sm:w-4" />
                          </div>

                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-2">
                              <h4 className="font-semibold text-gray-900 text-sm sm:text-base">
                                {activity.name}
                              </h4>
                              <div className="flex items-center gap-2">
                                <span className="text-sm sm:text-lg font-bold text-purple-600">
                                  {formatAmount(activity.cost)}
                                </span>
                                <div
                                  className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full border-2 flex items-center justify-center ${
                                    localSelectedActivities.has(activity.id)
                                      ? "bg-purple-500 border-purple-500 text-white"
                                      : "border-gray-300"
                                  }`}
                                >
                                  {localSelectedActivities.has(activity.id) && (
                                    <Check className="h-2 w-2 sm:h-3 sm:w-3" />
                                  )}
                                </div>
                              </div>
                            </div>

                            <p className="text-gray-600 text-xs sm:text-sm mb-2 sm:mb-3">
                              {activity.description}
                            </p>

                            <div className="flex items-center justify-between text-xs sm:text-sm text-gray-500">
                              <div className="flex items-center gap-2 sm:gap-4">
                                <div className="flex items-center gap-1">
                                  <Clock className="h-2 w-2 sm:h-3 sm:w-3" />
                                  <span>{activity.duration}h</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <MapPin className="h-2 w-2 sm:h-3 sm:w-3" />
                                  <span className="hidden sm:inline">{activity.location}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <Star className="h-2 w-2 sm:h-3 sm:w-3 fill-current text-yellow-500" />
                                  <span>{activity.popularity}/5</span>
                                </div>
                              </div>

                              {activity.bookingUrl && (
                                <a
                                  href={activity.bookingUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:text-blue-700 font-medium text-xs sm:text-sm"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <span className="hidden sm:inline">Book Now →</span>
                                  <span className="sm:hidden">Book</span>
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Popular Activities Section for Planning */}
      {showItineraryAndActivities && (
        <div className="mt-8 sm:mt-12">
          <h3 className="text-lg sm:text-xl font-bold text-gray-900 mb-3 sm:mb-4">Popular Activities & Attractions</h3>
          <p className="text-sm sm:text-base text-gray-600 mb-4 sm:mb-6">
            Discover must-visit places and experiences at your destination.
          </p>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 lg:gap-6">
            {getPopularActivities(trip.category).map((activity, index) => {
              const isSelected = localSelectedActivities.has(`popular-${index}`)
              const activityCost = parseFloat(activity.price?.toString()) || 0
              
              return (
                <motion.div
                  key={`popular-${index}`}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.1 }}
                  className={`bg-white rounded-xl overflow-hidden shadow-lg hover:shadow-xl transition-all cursor-pointer w-full ${
                    isSelected ? 'ring-2 ring-purple-500' : ''
                  }`}
                  onClick={() => handleActivityToggle({
                    id: `popular-${index}`,
                    name: activity.name,
                    description: activity.description,
                    cost: activityCost,
                    duration: 2,
                    category: 'sightseeing',
                    timeOfDay: 'afternoon',
                    popularity: 4,
                    location: trip.category,
                    bookingUrl: activity.bookingUrl
                  })}
                >
                  <div
                    className="h-32 sm:h-48 bg-cover bg-center relative"
                    style={{ backgroundImage: `url(${activity.image})` }}
                  >
                    <div className="absolute inset-0 bg-black/40" />
                    <div className="absolute top-2 right-2 sm:top-3 sm:right-3">
                      <div
                        className={`w-6 h-6 sm:w-8 sm:h-8 rounded-full border-2 flex items-center justify-center ${
                          isSelected
                            ? 'bg-purple-500 border-purple-500 text-white'
                            : 'bg-white/90 border-white text-gray-600'
                        }`}
                      >
                        {isSelected && <Check className="h-3 w-3 sm:h-4 sm:w-4" />}
                      </div>
                    </div>
                    <div className="absolute bottom-2 left-2 sm:bottom-3 sm:left-3 text-white">
                      <h4 className="font-bold text-sm sm:text-lg">{activity.name}</h4>
                      <p className="text-xs sm:text-sm opacity-90">{formatAmount(activityCost)}</p>
                    </div>
                  </div>
                  
                  <div className="p-3 sm:p-4">
                    <p className="text-gray-600 text-xs sm:text-sm mb-2 sm:mb-3 line-clamp-2">{activity.description}</p>
                    <div className="flex items-center justify-between">
                      <a
                        href={activity.bookingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-700 text-xs sm:text-sm font-medium"
                        onClick={(e) => e.stopPropagation()}
                      >
                        Book Now →
                      </a>
                      <div className="flex items-center gap-1">
                        <Star className="h-3 w-3 sm:h-4 sm:w-4 text-yellow-500 fill-current" />
                        <span className="text-xs sm:text-sm text-gray-600">4.5</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>
      )}

      {/* Budget Summary */}
      {localSelectedActivities.size > 0 && !isPlanning && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="sticky bottom-4"
        >
          <Card className="bg-gradient-to-r from-purple-500 to-violet-600 text-white">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-semibold">Selected Activities Budget</h4>
                  <p className="text-sm opacity-90">
                    {localSelectedActivities.size} activities selected
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold">
                    {formatAmount(totalItineraryCost)}
                  </div>
                  <p className="text-sm opacity-90">Add to trip budget</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
};

function getPopularActivities(destination: string): Array<{name: string, description: string, price: number, bookingUrl: string, image: string}> {
  const activities: { [key: string]: Array<{name: string, description: string, price: number, bookingUrl: string, image: string}> } = {
    'London': [
      { 
        name: 'Tower of London', 
        description: 'Historic castle and Crown Jewels', 
        price: 40000, 
        bookingUrl: 'https://www.hrp.org.uk/tower-of-london/', 
        image: 'https://images.pexels.com/photos/726484/pexels-photo-726484.jpeg?auto=compress&cs=tinysrgb&w=400' 
      },
      { 
        name: 'London Eye', 
        description: 'Iconic observation wheel with city views', 
        price: 35000, 
        bookingUrl: 'https://www.londoneye.com/', 
        image: 'https://images.pexels.com/photos/460672/pexels-photo-460672.jpeg?auto=compress&cs=tinysrgb&w=400' 
      },
      { 
        name: 'West End Show', 
        description: 'World-class theater productions', 
        price: 60000, 
        bookingUrl: 'https://www.officiallondontheatre.com/', 
        image: 'https://images.pexels.com/photos/109669/pexels-photo-109669.jpeg?auto=compress&cs=tinysrgb&w=400' 
      }
    ],
    'Paris': [
      { 
        name: 'Eiffel Tower', 
        description: 'Iconic iron tower with panoramic views', 
        price: 30000, 
        bookingUrl: 'https://www.toureiffel.paris/', 
        image: 'https://images.pexels.com/photos/338515/pexels-photo-338515.jpeg?auto=compress&cs=tinysrgb&w=400' 
      },
      { 
        name: 'Louvre Museum', 
        description: 'World\'s largest art museum', 
        price: 20000, 
        bookingUrl: 'https://www.louvre.fr/', 
        image: 'https://images.pexels.com/photos/2675266/pexels-photo-2675266.jpeg?auto=compress&cs=tinysrgb&w=400' 
      },
      { 
        name: 'Versailles Palace', 
        description: 'Opulent royal palace and gardens', 
        price: 35000, 
        bookingUrl: 'https://www.chateauversailles.fr/', 
        image: 'https://images.pexels.com/photos/2363/france-landmark-lights-night.jpg?auto=compress&cs=tinysrgb&w=400' 
      }
    ],
    'Dubai': [
      { 
        name: 'Burj Khalifa', 
        description: 'World\'s tallest building observation deck', 
        price: 45000, 
        bookingUrl: 'https://www.burjkhalifa.ae/', 
        image: 'https://images.pexels.com/photos/1470502/pexels-photo-1470502.jpeg?auto=compress&cs=tinysrgb&w=400' 
      },
      { 
        name: 'Desert Safari', 
        description: 'Thrilling dune bashing and camel rides', 
        price: 55000, 
        bookingUrl: 'https://www.getyourguide.com/dubai-l173/desert-safari-tc145/', 
        image: 'https://images.pexels.com/photos/3889855/pexels-photo-3889855.jpeg?auto=compress&cs=tinysrgb&w=400' 
      },
      { 
        name: 'Dubai Mall Aquarium', 
        description: 'Massive underwater tunnel aquarium', 
        price: 25000, 
        bookingUrl: 'https://www.thedubaiaquarium.com/', 
        image: 'https://images.pexels.com/photos/3889742/pexels-photo-3889742.jpeg?auto=compress&cs=tinysrgb&w=400' 
      }
    ],
    'default': [
      { 
        name: 'City Walking Tour', 
        description: 'Guided exploration of local highlights', 
        price: 15000, 
        bookingUrl: 'https://www.getyourguide.com/', 
        image: 'https://images.pexels.com/photos/1008155/pexels-photo-1008155.jpeg?auto=compress&cs=tinysrgb&w=400' 
      },
      { 
        name: 'Local Food Tour', 
        description: 'Taste authentic regional cuisine', 
        price: 25000, 
        bookingUrl: 'https://www.getyourguide.com/', 
        image: 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=400' 
      },
      { 
        name: 'Cultural Museum Visit', 
        description: 'Learn about local history and culture', 
        price: 12000, 
        bookingUrl: 'https://www.getyourguide.com/', 
        image: 'https://images.pexels.com/photos/1004584/pexels-photo-1004584.jpeg?auto=compress&cs=tinysrgb&w=400' 
      }
    ]
  }

  const destKey = Object.keys(activities).find(key => 
    destination.toLowerCase().includes(key.toLowerCase())
  )
  
  return activities[destKey || 'default']
}