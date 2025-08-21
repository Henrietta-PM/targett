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
import { Plus, Settings, Compass, Building2, User, CreditCard, Target, TrendingUp } from 'lucide-react';
import { motion } from 'framer-motion';

interface DashboardProps {
  onOpenCreateTripModal: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onOpenCreateTripModal }) => {
  const { user, signOut } = useAuth();
  const { trips, loading, createTrip, updateTrip } = useTrips();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);

  // Handle URL-based navigation
  useEffect(() => {
    const path = location.pathname;
    if (path === '/dashboard' || path === '/') {
      setActiveTab('overview');
      setSelectedTripId(null);
    } else if (path === '/explore') {
      setActiveTab('explore');
      setSelectedTripId(null);
    } else if (path === '/settings') {
      setActiveTab('settings');
      setSelectedTripId(null);
    } else if (path.startsWith('/trip/')) {
      const tripId = path.split('/trip/')[1];
      setSelectedTripId(tripId);
      setActiveTab('trip-detail');
    }

  }, [tripId, trips, location.pathname, navigate])

  // Show agency dashboard for agency users - after all hooks are called
  if (user?.user_metadata?.user_type === 'agency') {
    return <AgencyDashboard />
  }

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setSelectedTripId(null);
    
    if (tab === 'overview') {
      navigate('/dashboard');
    } else if (tab === 'explore') {
      navigate('/explore');
    } else if (tab === 'settings') {
      navigate('/settings');
    }
  };

  const handleTripClick = (tripId: string) => {
    navigate(`/trip/${tripId}`);
  };

  const handleBackToDashboard = () => {
    navigate('/dashboard');
  };

  // Show trip detail page
  if (activeTab === 'trip-detail' && selectedTripId) {
    const trip = trips.find(t => t.id === selectedTripId);
    if (trip) {
      return (
        <TripDetailPage
          trip={trip}
          onBack={handleBackToDashboard}
          onUpdate={updateTrip}
        />
      );
    }
  }

  // Show settings page
  if (activeTab === 'settings') {
    return <SettingsPageFull onBack={handleBackToDashboard} />;
  }

  // Show explore page
  if (activeTab === 'explore') {
    return <ExplorePage onBack={handleBackToDashboard} />;
  }

  // Show agency dashboard for agency users
  if (user?.user_metadata?.account_type === 'agency') {
    return <AgencyDashboard />;
  }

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
      color: 'text-green-600',
      bgColor: 'bg-green-50'
    },
    {
      label: 'Total Saved',
      value: `₦${trips.reduce((sum, trip) => sum + (trip.current_amount || 0), 0).toLocaleString()}`,
      icon: CreditCard,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50'
    }
  ];

  // Show trip detail page if a trip is selected
  if (selectedTripId) {
    const selectedTrip = trips.find(t => t.id === selectedTripId)
    if (selectedTrip) {
      return (
        <TripDetailPage
          trip={selectedTrip}
          onBack={() => navigate('/dashboard')}
          currency={currency}
        />
      )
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
                  onClick={() => setCurrentPage('create-trip')}
                  className="flex items-center gap-2 bg-black hover:bg-gray-800 text-white"

                >
                  Create Your First Trip
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {trips.map((trip, index) => (
                  <motion.div
                    key={trip.id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <TripCard
                      trip={trip}
                      onClick={() => handleTripClick(trip.id)}
                    />
                  </motion.div>
                ))}
              </div>

              {filteredTrips.length === 0 ? (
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
                        onClick={() => setCurrentPage('create-trip')}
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
                      {/* Trip Cards in Snake Pattern */}
                      <div className="grid grid-cols-3 gap-6 relative z-10">
                        {filteredTrips.map((trip, index) => {
                          const isFullyFunded = trip.current_amount >= trip.target_amount
                          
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
                                  e.stopPropagation()
                                  handleDeleteTrip(trip.id)
                                }}
                                disabled={deletingTripId === trip.id}
                                className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-red-500 hover:bg-red-600 text-white p-2 rounded-full shadow-lg"
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </motion.div>
                          )
                        })}
                      </div>
                    </div>
                  ) : (
                    /* Mobile/Tablet Vertical Flow */
                    <div className="space-y-6">
                      {filteredTrips.map((trip, index) => {
                        const isFullyFunded = trip.current_amount >= trip.target_amount
                        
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
                                e.stopPropagation()
                                handleDeleteTrip(trip.id)
                              }}
                              disabled={deletingTripId === trip.id}
                              className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-red-500 hover:bg-red-600 text-white p-2 rounded-full shadow-lg"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </motion.div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        ) : (
          <ExplorePage currency={currency} />
        )}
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