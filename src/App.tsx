import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useParams, useNavigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { Dashboard } from './components/dashboard/Dashboard';
import { AuthForm } from './components/auth/AuthForm';
import { TripDetailPage } from './components/trips/TripDetailPage';
import { SettingsPageFull } from './components/settings/SettingsPageFull';
import { useAuth } from './hooks/useAuth';
import { TripReminderService } from './components/trips/TripReminderService';
import { WeeklyReportService } from './components/trips/WeeklyReportService';
import { useEffect, useState } from 'react';
import { useTrips } from './hooks/useTrips';

function App() {
  const { user, loading } = useAuth();
  const { trips } = useTrips();
  const [currency, setCurrency] = useState('NGN');

  useEffect(() => {
    // Initialize notification services when user is authenticated
    if (user) {
      TripReminderService.initializeReminderService()
      WeeklyReportService.initializeWeeklyReportService()
    }
  }, [user])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!user) {
    return <AuthForm />;
  }

  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#363636',
              color: '#fff',
            },
            success: {
              duration: 3000,
              iconTheme: {
                primary: '#10b981',
                secondary: '#fff',
              },
            },
            error: {
              duration: 5000,
              iconTheme: {
                primary: '#ef4444',
                secondary: '#fff',
              },
            },
          }}
        />
        <Routes>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/explore" element={<Dashboard />} />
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