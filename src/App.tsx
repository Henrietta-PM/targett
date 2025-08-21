import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useParams, useNavigate } from 'react-router-dom';
import { Dashboard } from './components/dashboard/Dashboard';
import { AuthForm } from './components/auth/AuthForm';
import { CreateTripModal } from './components/trips/CreateTripModal';
import { TripDetailPage } from './components/trips/TripDetailPage';
import { SettingsPageFull } from './components/settings/SettingsPageFull';
import { useAuth } from './hooks/useAuth';
import { useTrips } from './hooks/useTrips';
import { TripReminderService } from './components/trips/TripReminderService';
import { WeeklyReportService } from './components/trips/WeeklyReportService';
import { useEffect, useState } from 'react';

function App() {
  const { user, loading } = useAuth();
  const { trips } = useTrips();
  const [currency, setCurrency] = useState('NGN');
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    // Initialize notification services when user is authenticated
    if (user) {
      TripReminderService.initializeReminderService()
      WeeklyReportService.initializeWeeklyReportService()
    }
  }, [user])

  const handleOpenCreateTripModal = () => setShowCreateModal(true);
  const handleCloseCreateTripModal = () => setShowCreateModal(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <AuthForm onCreateTripStart={handleOpenCreateTripModal} />
        {showCreateModal && (
          <CreateTripModal
            isOpen={showCreateModal}
            onClose={handleCloseCreateTripModal}
            onSuccess={handleCloseCreateTripModal}
          />
        )}
      </>
    );
  }

  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        <Routes>
          <Route path="/dashboard" element={<Dashboard onOpenCreateTripModal={handleOpenCreateTripModal} />} />
          <Route path="/explore" element={<Dashboard onOpenCreateTripModal={handleOpenCreateTripModal} />} />
          <Route 
            path="/settings" 
            element={
              <SettingsPageFull 
                onBack={() => window.history.back()} 
                currency={currency}
                onCurrencyChange={setCurrency}
              />
            } 
          />
          <Route 
            path="/trip/:tripId" 
            element={
              <TripDetailPageWrapper 
                trips={trips} 
                currency={currency}
              />
            } 
          />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
        {showCreateModal && (
          <CreateTripModal
            isOpen={showCreateModal}
            onClose={handleCloseCreateTripModal}
            onSuccess={handleCloseCreateTripModal}
          />
        )}
      </div>
    </Router>
  );
}

// Wrapper component to handle trip detail page routing
const TripDetailPageWrapper: React.FC<{ trips: any[], currency: string }> = ({ trips, currency }) => {
  const { tripId } = useParams();
  const navigate = useNavigate();
  
  const trip = trips.find(t => t.id === tripId);
  
  if (!trip) {
    // Trip not found, redirect to dashboard
    useEffect(() => {
      navigate('/dashboard', { replace: true });
    }, [navigate]);
    return null;
  }
  
  return (
    <TripDetailPage
      trip={trip}
      onBack={() => navigate('/dashboard')}
      currency={currency}
    />
  );
};

export default App;