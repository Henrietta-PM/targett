import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useTrips } from '../../hooks/useTrips';
import { TripCard } from '../trips/TripCard';
import { CreateTripModal } from '../trips/CreateTripModal';
import { TripDetailPage } from '../trips/TripDetailPage';
import { SettingsPageFull } from '../settings/SettingsPageFull';
import { ExplorePage } from './ExplorePage';
import { AgencyDashboard } from './AgencyDashboard';
import { Plus, Settings, Compass, Building2, User, CreditCard, Target, TrendingUp, Plane, MapPin, DollarSign, Calendar, Trash2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { Card, CardContent } from '../ui/Card';
import { Button } from '../ui/Button';

interface DashboardProps {
  onOpenCreateTripModal: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onOpenCreateTripModal }) => {
  const { user, signOut } = useAuth();
  const { trips, loading, createTrip, updateTrip, deleteTrip } = useTrips();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [activeTripsTab, setActiveTripsTab] = useState('active');
  const [tripFilter, setTripFilter] = useState('all');
  const [deletingTripId, setDeletingTripId] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [currency, setCurrency] = useState('USD');

  // Extract tripId from URL
  const tripId = location.pathname.startsWith('/trip/') ? location.pathname.split('/trip/')[1] : null;

  // Handle responsive design
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Handle URL-based navigation
  useEffect(() => {
    if (tripId && trips.length > 0) {
      const trip = trips.find(t => t.id === tripId);
      if (trip) {
        setSelectedTripId(tripId);
      } else {
        // Trip not found, redirect to dashboard
        navigate('/dashboard', { replace: true });
      }
    } else if (location.pathname === '/settings') {
      setIsSettingsOpen(true);
    } else if (location.pathname === '/explore') {
      setActiveTab('explore');
    } else {
      setActiveTab('overview');
      setSelectedTripId(null);
      setIsSettingsOpen(false);
    }
  }, [tripId, trips, location.pathname, navigate]);

  // Show agency dashboard for agency users - after all hooks are called
  if (user?.user_metadata?.user_type === 'agency') {
    return <AgencyDashboard />;
  }

  const getCurrencySymbol = (curr: string) => {
    const symbols: { [key: string]: string } = {
      'NGN': '₦',
      'USD': '$',
      'EUR': '€',
      'GBP': '£',
      'CAD': 'C$',
      'AUD': 'A$',
      'JPY': '¥',
      'CNY': '¥'
    };
    return symbols[curr] || '₦';
  };

  const formatAmount = (amount: number) => {
    const symbol = getCurrencySymbol(currency);
    return `${symbol}${amount.toLocaleString()}`;
  };

  const totalSaved = trips.reduce((acc, trip) => acc + trip.current_amount, 0);
  const totalTarget = trips.reduce((acc, trip) => acc + trip.target_amount, 0);
  const completedTrips = trips.filter(trip => trip.current_amount >= trip.target_amount).length;
  const activeTrips = trips.filter(trip => trip.status === 'active').length;
  const actionNeededTrips = trips.filter(trip => 
    trip.current_amount >= trip.target_amount && trip.status === 'active'
  ).length;
  
  let filteredTrips = trips.filter(trip => {
    if (activeTripsTab === 'completed') {
      // Check if all checklist items are completed AND target date has passed
      const targetDatePassed = trip.target_date ? new Date(trip.target_date) < new Date() : false;
      return trip.status === 'completed' || (trip.current_amount >= trip.target_amount && targetDatePassed);
    }
    return trip.status === 'active';
  });
  
  // Apply action needed filter
  if (tripFilter === 'action-needed') {
    filteredTrips = filteredTrips.filter(trip => trip.current_amount >= trip.target_amount);
  }

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
    if (tabId === 'explore') {
      navigate('/explore');
    } else if (tabId === 'settings') {
      navigate('/settings');
    } else {
      navigate('/dashboard');
    }
  };

  const handleDeleteTrip = async (tripId: string) => {
    const confirmed = window.confirm('Are you sure you want to delete this trip? This action cannot be undone.');
    if (!confirmed) return;

    setDeletingTripId(tripId);
    try {
      const { error } = await deleteTrip(tripId);
      if (error) throw error;
      // toast.success('Trip deleted successfully');
    } catch (error: any) {
      // toast.error('Failed to delete trip: ' + error.message);
    } finally {
      setDeletingTripId(null);
    }
  };

  const handleTripCardClick = (trip: any) => {
    setSelectedTripId(trip.id);
  };

  const handleViewDetails = (trip: any) => {
    navigate(`/trip/${trip.id}`);
  };

  const handleAddFunds = (trip: any) => {
    navigate(`/trip/${trip.id}`);
  };
  
  const handleCrossChecklist = (trip: any) => {
    navigate(`/trip/${trip.id}`);
  };

  const getDurationFromTrip = (trip: any): number | undefined => {
    // Try to extract duration from description
    if (trip.description) {
      const durationMatch = trip.description.match(/(\d+)\s*days?/i);
      if (durationMatch) {
        return parseInt(durationMatch[1]);
      }
    }
    
    // Calculate from target date if available
    if (trip.target_date) {
      const today = new Date();
      const targetDate = new Date(trip.target_date);
      const diffTime = targetDate.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      // Assume a typical trip duration based on time until travel
      if (diffDays > 0 && diffDays < 365) {
        return Math.min(14, Math.max(3, Math.floor(diffDays / 30) + 3)); // 3-14 days based on planning time
      }
    }
    
    return undefined;
  };

  const stats = [
    {
      label: 'Total Trips',
      value: trips.length,
      icon: Target,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50'
    },
    {
      label: 'Active Goals',
      value: trips.filter(t => t.status === 'active').length,
      icon: TrendingUp,
      gradient: 'from-orange-500 to-red-600',
      bgColor: 'bg-orange-50',
      textColor: 'text-orange-600',
      change: `${formatAmount(totalTarget - totalSaved)} to go`
    }
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your trips...</p>
        </div>
      </div>
    );
  }

  // Show trip detail page if a trip is selected
  if (selectedTripId) {
    const selectedTrip = trips.find(t => t.id === selectedTripId);
    if (selectedTrip) {
      return (
        <TripDetailPage
          trip={selectedTrip}
          onBack={() => navigate('/dashboard')}
          currency={currency}
        />
      );
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={onOpenCreateTripModal}
                className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors flex items-center space-x-2"
              >
                <Plus className="w-4 h-4" />
                <span>New Trip</span>
              </button>
              <div className="flex items-center space-x-2">
                <User className="w-8 h-8 text-gray-400" />
                <span className="text-sm text-gray-700">{user?.email}</span>
              </div>
              <button
                onClick={signOut}
                className="text-gray-500 hover:text-gray-700 transition-colors"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-8">
            {[
              { id: 'overview', label: 'Overview', icon: Target },
              { id: 'explore', label: 'Explore', icon: Compass },
              { id: 'settings', label: 'Settings', icon: Settings }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => handleTabChange(tab.id)}
                  className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                    activeTab === tab.id
                      ? 'border-purple-500 text-purple-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'overview' ? (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              {stats.map((stat, index) => {
                const Icon = stat.icon;
                return (
                  <motion.div
                    key={stat.label}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="bg-white rounded-lg shadow p-6"
                  >
                    <div className="flex items-center">
                      <div className={`${stat.bgColor} p-3 rounded-lg`}>
                        <Icon className={`w-6 h-6 ${stat.color}`} />
                      </div>
                      <div className="ml-4">
                        <p className="text-sm font-medium text-gray-600">{stat.label}</p>
                        <p className="text-2xl font-semibold text-gray-900">{stat.value}</p>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Trip Plans Section */}
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Your Trip Plans</h2>
                <Button
                  onClick={onOpenCreateTripModal}
                  className="flex items-center gap-2 bg-black hover:bg-gray-800 text-white"
                >
                  <Plus className="h-4 w-4" />
                  Create New Goal
                </Button>
              </div>

              {trips.length === 0 ? (
                <div className="text-center py-8">
                  <Target className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No trips yet</h3>
                  <p className="text-gray-500 mb-4">Start planning your first trip to begin saving!</p>
                  <button
                    onClick={onOpenCreateTripModal}
                    className="bg-purple-600 text-white px-6 py-2 rounded-lg hover:bg-purple-700 transition-colors"
                  >
                    Create Your First Trip
                  </button>
                </div>
              ) : filteredTrips.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5 }}
                >
                  <Card className="text-center py-16 border-0 shadow-lg bg-gradient-to-br from-white to-blue-50">
                    <CardContent>
                      <div className="w-20 h-20 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full flex items-center justify-center mx-auto mb-6">
                        <Plane className="h-10 w-10 text-white" />
                      </div>
                      <h3 className="text-2xl font-bold text-gray-900 mb-3">
                        {activeTripsTab === 'active' ? 'Ready for Your Next Adventure?' : 'No Completed Trips Yet'}
                      </h3>
                      <p className="text-gray-600 mb-8 max-w-md mx-auto">
                        {activeTripsTab === 'active' 
                          ? 'Start planning your dream trip! Whether it\'s a weekend getaway, European adventure, or tropical paradise - we\'ll help you save for it systematically.'
                          : 'Complete your active trips to see them here. Fully funded trips and checked-off checklists will appear in this section.'
                        }
                      </p>
                      
                      {activeTripsTab === 'active' && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8 max-w-2xl mx-auto">
                          <div className="text-center">
                            <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-violet-600 rounded-xl flex items-center justify-center mx-auto mb-3">
                              <MapPin className="h-6 w-6 text-white" />
                            </div>
                            <h4 className="font-semibold text-gray-900">Choose Destination</h4>
                            <p className="text-sm text-gray-600">Pick where you want to go</p>
                          </div>
                          <div className="text-center">
                            <div className="w-12 h-12 bg-gradient-to-r from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center mx-auto mb-3">
                              <DollarSign className="h-6 w-6 text-white" />
                            </div>
                            <h4 className="font-semibold text-gray-900">Set Budget</h4>
                            <p className="text-sm text-gray-600">Plan your trip costs</p>
                          </div>
                          <div className="text-center">
                            <div className="w-12 h-12 bg-gradient-to-r from-orange-500 to-red-600 rounded-xl flex items-center justify-center mx-auto mb-3">
                              <Calendar className="h-6 w-6 text-white" />
                            </div>
                            <h4 className="font-semibold text-gray-900">Save & Go</h4>
                            <p className="text-sm text-gray-600">Reach your goal and travel</p>
                          </div>
                        </div>
                      )}

                      {activeTripsTab === 'active' && (
                        <Button
                          onClick={onOpenCreateTripModal}
                          size="lg"
                          className="bg-black hover:bg-gray-800 text-white"
                        >
                          <Plus className="h-5 w-5 mr-2" />
                          Plan Your First Trip
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              ) : (
                <div className="w-full relative">
                  {/* Desktop Snake Flow - 3 cards per row */}
                  {!isMobile ? (
                    <div className="relative">
                      {/* SVG Path for Snake Flow */}
                      {filteredTrips.length > 1 && (
                        <svg className="absolute inset-0 w-full h-full pointer-events-none z-0" style={{ height: `${Math.ceil(filteredTrips.length / 3) * 400}px` }}>
                          <defs>
                            <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                              <polygon points="0 0, 10 3.5, 0 7" fill="#9333ea" />
                            </marker>
                          </defs>
                          {filteredTrips.map((_, index) => {
                            if (index === filteredTrips.length - 1) return null;
                            
                            const currentRow = Math.floor(index / 3);
                            const currentCol = index % 3;
                            const nextRow = Math.floor((index + 1) / 3);
                            const nextCol = (index + 1) % 3;
                            
                            // Calculate positions
                            const cardWidth = 300;
                            const cardHeight = 350;
                            const gap = 24;
                            
                            let startX, startY, endX, endY;
                            
                            if (currentRow === nextRow) {
                              // Same row - horizontal connection
                              startX = (currentCol + 1) * cardWidth + currentCol * gap + cardWidth / 2;
                              startY = currentRow * cardHeight + currentRow * gap + cardHeight / 2;
                              endX = nextCol * cardWidth + nextCol * gap + cardWidth / 2;
                              endY = nextRow * cardHeight + nextRow * gap + cardHeight / 2;
                            } else {
                              // Different row - vertical connection
                              startX = currentCol * cardWidth + currentCol * gap + cardWidth / 2;
                              startY = (currentRow + 1) * cardHeight + currentRow * gap;
                              endX = nextCol * cardWidth + nextCol * gap + cardWidth / 2;
                              endY = nextRow * cardHeight + nextRow * gap;
                            }
                            
                            return (
                              <g key={index}>
                                <path
                                  d={`M ${startX} ${startY} L ${endX} ${endY}`}
                                  stroke="#9333ea"
                                  strokeWidth="3"
                                  strokeDasharray="5,5"
                                  fill="none"
                                  markerEnd="url(#arrowhead)"
                                  className="animate-pulse"
                                />
                                <circle cx={endX} cy={endY} r="8" fill="#9333ea" />
                                <text x={endX} y={endY + 4} textAnchor="middle" fill="white" fontSize="10" fontWeight="bold">
                                  {index + 2}
                                </text>
                              </g>
                            );
                          })}
                        </svg>
                      )}
                      
                      {/* Trip Cards in Snake Pattern */}
                      <div className="grid grid-cols-3 gap-6 relative z-10">
                        {filteredTrips.map((trip, index) => {
                          const isFullyFunded = trip.current_amount >= trip.target_amount;
                          
                          return (
                            <motion.div
                              key={trip.id}
                              className="relative group col-span-1"
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.5, delay: index * 0.1 }}
                            >
                              {/* Journey Badge */}
                              <div className="absolute -top-3 -left-3 w-8 h-8 bg-gradient-to-r from-purple-500 to-violet-600 rounded-full flex items-center justify-center text-white font-bold text-sm z-20 shadow-lg">
                                {index + 1}
                              </div>
                              
                              {isFullyFunded && activeTripsTab === 'active' && (
                                <div className="absolute -top-2 -right-2 bg-orange-500 text-white text-xs px-2 py-1 rounded-full z-20 shadow-lg">
                                  Action Needed
                                </div>
                              )}
                              
                              <div>
                                <TripCard
                                  trip={trip}
                                  onViewDetails={handleViewDetails}
                                  onAddFunds={isFullyFunded ? () => handleCrossChecklist(trip) : () => handleAddFunds(trip)}
                                  currency={currency}
                                  isFullyFunded={isFullyFunded}
                                  isCompleted={activeTripsTab === 'completed'}
                                  duration={getDurationFromTrip(trip)}
                                />
                                
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteTrip(trip.id);
                                  }}
                                  disabled={deletingTripId === trip.id}
                                  className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-red-500 hover:bg-red-600 text-white p-2 rounded-full shadow-lg"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    /* Mobile/Tablet Vertical Flow */
                    <div className="space-y-6">
                      {filteredTrips.map((trip, index) => {
                        const isFullyFunded = trip.current_amount >= trip.target_amount;
                        
                        return (
                          <motion.div
                            key={trip.id}
                            className="relative group"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: index * 0.1 }}
                          >
                            {isFullyFunded && activeTripsTab === 'active' && (
                              <div className="absolute -top-2 -right-2 bg-orange-500 text-white text-xs px-2 py-1 rounded-full z-20 shadow-lg">
                                Action Needed
                              </div>
                            )}
                            
                            <TripCard
                              trip={trip}
                              onViewDetails={handleViewDetails}
                              onAddFunds={isFullyFunded ? () => handleCrossChecklist(trip) : () => handleAddFunds(trip)}
                              currency={currency}
                              isFullyFunded={isFullyFunded}
                              isCompleted={activeTripsTab === 'completed'}
                              duration={getDurationFromTrip(trip)}
                            />
                            
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteTrip(trip.id);
                              }}
                              disabled={deletingTripId === trip.id}
                              className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-red-500 hover:bg-red-600 text-white p-2 rounded-full shadow-lg"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </motion.div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        ) : activeTab === 'explore' ? (
          <ExplorePage currency={currency} />
        ) : null}
      </main>

      {isSettingsOpen && (
        <SettingsPageFull
          onBack={() => navigate('/dashboard')}
          currency={currency}
          onCurrencyChange={setCurrency}
        />
      )}
    </div>
  );
};