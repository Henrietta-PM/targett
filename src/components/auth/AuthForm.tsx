import React, { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { X, Bot, Loader2, Plane, MapPin, Calendar, DollarSign, Star } from 'lucide-react';

interface AuthFormProps {
  onClose?: () => void;
}

export function AuthForm({ onClose }: AuthFormProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Trip planning states
  const [showTripPlanner, setShowTripPlanner] = useState(true);
  const [tripInput, setTripInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showSignupModal, setShowSignupModal] = useState(false);
  const [tripPlanningData, setTripPlanningData] = useState<any>(null);

  const handleTripPlanningStart = async () => {
    if (!tripInput.trim()) return;
    
    setIsProcessing(true);
    
    // Save trip planning session to localStorage
    const sessionData = {
      userInput: tripInput,
      timestamp: new Date().toISOString(),
      status: 'planning'
    };
    
    localStorage.setItem('tripPlanningSession', JSON.stringify(sessionData));
    
    // Simulate AI processing
    setTimeout(() => {
      // Parse the input to extract trip details
      const parsedData = parseUserInput(tripInput);
      setTripPlanningData(parsedData);
      setIsProcessing(false);
      setShowSignupModal(true);
    }, 2000);
  };

  const parseUserInput = (input: string) => {
    const inputLower = input.toLowerCase();
    
    // Extract destination
    const destinations = ['london', 'paris', 'dubai', 'tokyo', 'new york', 'bangkok', 'sydney', 'rome', 'barcelona', 'amsterdam'];
    const destination = destinations.find(dest => inputLower.includes(dest)) || 'Unknown Destination';
    
    // Extract duration
    const durationMatch = input.match(/(\d+)\s*(day|week|month)/i);
    const duration = durationMatch ? parseInt(durationMatch[1]) : 7;
    
    // Extract budget
    const budgetMatch = input.match(/[₦$€£]?(\d+(?:,\d{3})*(?:\.\d{2})?)/);
    const budget = budgetMatch ? parseInt(budgetMatch[1].replace(/,/g, '')) : null;
    
    // Extract trip type
    let tripType = 'vacation';
    if (inputLower.includes('business')) tripType = 'business';
    if (inputLower.includes('family')) tripType = 'family';
    if (inputLower.includes('adventure')) tripType = 'adventure';
    
    return {
      destination: destination.charAt(0).toUpperCase() + destination.slice(1),
      duration,
      budget,
      tripType,
      originalInput: input,
      title: `${destination.charAt(0).toUpperCase() + destination.slice(1)} ${tripType.charAt(0).toUpperCase() + tripType.slice(1)}`,
      description: `${duration} day ${tripType} trip to ${destination.charAt(0).toUpperCase() + destination.slice(1)}`
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
            },
          },
        });
        if (error) throw error;
      }
    } catch (error: any) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  if (showTripPlanner) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
        {/* Header */}
        <header className="relative z-10 px-6 py-4">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center">
                <Star className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-black">Targett</span>
            </div>
            
            <div className="hidden md:flex items-center space-x-4">
              <Button
                variant="ghost"
                onClick={() => {
                  setShowTripPlanner(false);
                  setIsLogin(true);
                }}
                className="text-gray-600 hover:text-gray-900"
              >
                Login
              </Button>
              <Button
                onClick={() => {
                  setShowTripPlanner(false);
                  setIsLogin(false);
                }}
                className="bg-black hover:bg-gray-800 text-white"
              >
                Sign Up
              </Button>
            </div>

            {/* Mobile menu button */}
            <div className="md:hidden">
              <Button
                variant="ghost"
                onClick={() => {
                  setShowTripPlanner(false);
                  setIsLogin(true);
                }}
                className="text-gray-600"
              >
                Menu
              </Button>
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <div className="relative px-6 py-20">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-5xl md:text-7xl font-bold mb-6">
              <span className="text-black">Smart Trip </span>
              <span className="bg-gradient-to-r from-purple-600 to-violet-600 bg-clip-text text-transparent">
                Savings
              </span>
            </h1>
            
            <p className="text-xl md:text-2xl text-gray-600 mb-12 max-w-3xl mx-auto">
              Turn your travel dreams into achievable savings goals. Plan, save, and explore the world with confidence.
            </p>

            {/* AI Trip Planner */}
            <div className="max-w-2xl mx-auto">
              <Card className="p-8 bg-white/80 backdrop-blur-sm border-0 shadow-xl">
                <div className="flex items-center justify-center mb-6">
                  <div className="w-12 h-12 bg-gradient-to-r from-purple-600 to-violet-600 rounded-full flex items-center justify-center">
                    <Bot className="w-6 h-6 text-white" />
                  </div>
                </div>
                
                <h3 className="text-2xl font-semibold text-gray-900 mb-2">
                  AI Trip Assistant
                </h3>
                
                <p className="text-lg text-gray-600 mb-6">
                  Tell us about your dream trip and we'll help you plan it
                </p>

                {isProcessing ? (
                  <div className="flex flex-col items-center py-8">
                    <Loader2 className="w-8 h-8 animate-spin text-purple-600 mb-4" />
                    <p className="text-gray-600">Analyzing your trip details...</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <textarea
                      value={tripInput}
                      onChange={(e) => setTripInput(e.target.value)}
                      placeholder="e.g., I want to visit Paris from Lagos for 7 days with a budget of ₦500,000..."
                      className="w-full p-4 border border-gray-200 rounded-lg resize-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      rows={3}
                    />
                    
                    <Button
                      onClick={handleTripPlanningStart}
                      disabled={!tripInput.trim()}
                      className="w-full bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-700 hover:to-violet-700 text-white py-3 text-lg font-semibold"
                    >
                      Start Planning with AI
                    </Button>
                  </div>
                )}
              </Card>
            </div>
          </div>
        </div>

        {/* Features Grid */}
        <div className="px-6 py-20 bg-white">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-bold text-center text-gray-900 mb-16">
              Everything you need for your perfect trip
            </h2>
            
            <div className="grid md:grid-cols-3 gap-8">
              <div className="text-center p-6">
                <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <MapPin className="w-8 h-8 text-purple-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Smart Planning</h3>
                <p className="text-gray-600">AI-powered trip planning that understands your preferences and budget.</p>
              </div>
              
              <div className="text-center p-6">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <DollarSign className="w-8 h-8 text-green-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Goal-Based Saving</h3>
                <p className="text-gray-600">Set savings goals and track your progress towards your dream vacation.</p>
              </div>
              
              <div className="text-center p-6">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Calendar className="w-8 h-8 text-blue-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Trip Management</h3>
                <p className="text-gray-600">Organize itineraries, checklists, and collaborate with travel companions.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Signup Modal */}
        {showSignupModal && tripPlanningData && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <Card className="max-w-md w-full p-6 bg-white">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-semibold text-gray-900">Your Trip Plan is Ready!</h3>
                <Button
                  variant="ghost"
                  onClick={() => setShowSignupModal(false)}
                  className="p-1"
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>
              
              <div className="mb-6">
                <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                  <h4 className="font-semibold text-purple-900 mb-2">{tripPlanningData.title}</h4>
                  <p className="text-purple-800 text-sm mb-3">{tripPlanningData.description}</p>
                  
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-purple-600" />
                      <span>{tripPlanningData.destination}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-purple-600" />
                      <span>{tripPlanningData.duration} days</span>
                    </div>
                    {tripPlanningData.budget && (
                      <div className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-purple-600" />
                        <span>₦{tripPlanningData.budget.toLocaleString()}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <p className="text-gray-600 mb-6 text-sm">
                Create an account to continue with AI-powered trip planning, budget analysis, and booking assistance.
              </p>

              <Button
                onClick={() => {
                  setShowSignupModal(false);
                  setShowTripPlanner(false);
                  setIsLogin(false);
                }}
                className="w-full bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-700 hover:to-violet-700 text-white"
              >
                Create Account to Continue
              </Button>
            </Card>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md p-8 bg-white/80 backdrop-blur-sm border-0 shadow-xl">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center">
              <Star className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-black">Targett</span>
          </div>
          {onClose && (
            <Button variant="ghost" onClick={onClose} className="p-1">
              <X className="w-5 h-5" />
            </Button>
          )}
        </div>

        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            {isLogin ? 'Welcome back' : 'Create your account'}
          </h2>
          <p className="text-gray-600">
            {isLogin ? 'Sign in to continue planning your trips' : 'Start your journey to amazing travels'}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <div>
              <label htmlFor="fullName" className="block text-sm font-medium text-gray-700 mb-1">
                Full Name
              </label>
              <input
                id="fullName"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                required
              />
            </div>
          )}

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              required
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              required
            />
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-700 hover:to-violet-700 text-white"
          >
            {loading ? (
              <div className="flex items-center justify-center">
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                {isLogin ? 'Signing in...' : 'Creating account...'}
              </div>
            ) : (
              isLogin ? 'Sign In' : 'Create Account'
            )}
          </Button>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={() => setIsLogin(!isLogin)}
            className="text-purple-600 hover:text-purple-700 text-sm font-medium"
          >
            {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
          </button>
        </div>

        <div className="mt-6 pt-6 border-t border-gray-200">
          <button
            onClick={() => setShowTripPlanner(true)}
            className="w-full text-gray-600 hover:text-gray-900 text-sm font-medium flex items-center justify-center"
          >
            <Bot className="w-4 h-4 mr-2" />
            Back to Trip Planner
          </button>
        </div>
      </Card>
    </div>
  );
}