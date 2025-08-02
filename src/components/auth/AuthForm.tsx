import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plane, MapPin, Camera, ArrowRight, Check, Star, Users, DollarSign, Calendar, Shield, Zap, Globe, UserCheck, Crown, Bot, Smartphone, CreditCard, TrendingUp, Send, Menu, X } from 'lucide-react'
import { Button } from '../ui/Button'
import { Card, CardContent, CardHeader } from '../ui/Card'
import { AnimatedCounter } from '../ui/AnimatedCounter'
import { useAuth } from '../../hooks/useAuth'
import toast from 'react-hot-toast'

export const AuthForm: React.FC = () => {
  const [isSignUp, setIsSignUp] = useState(false)
  const [userType, setUserType] = useState<'traveler' | 'agency'>('traveler')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [agencyName, setAgencyName] = useState('')
  const [agencyLicense, setAgencyLicense] = useState('')
  const [agencyDescription, setAgencyDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [showAuthForm, setShowAuthForm] = useState(false)
  const [currentWordIndex, setCurrentWordIndex] = useState(0)
  const [showTripPlanner, setShowTripPlanner] = useState(false)
  const [tripInput, setTripInput] = useState('')
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [showMobileMenu, setShowMobileMenu] = useState(false)
  const [showMobileMenu, setShowMobileMenu] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const [showTripPlanningAuth, setShowTripPlanningAuth] = useState(false)
  const [tripPlanningData, setTripPlanningData] = useState<string>('')
  const { signIn, signUp } = useAuth()

  const animatedWords = ['Dream', 'Solo', 'Group']
  const questions = [
    "Where are you traveling to?",
    "What's your dream destination vibe?"
  ]

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentWordIndex((prev) => (prev + 1) % animatedWords.length)
    }, 2000)

    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentQuestion((prev) => (prev + 1) % questions.length)
    }, 4000)

    return () => clearInterval(interval)
  }, [])

  const handleTripPlanningStart = () => {
    if (!tripInput.trim()) return
    
    // Save trip planning session
    localStorage.setItem('tripPlanningSession', JSON.stringify({
      input: tripInput,
      timestamp: new Date().toISOString()
    }))
    
    setIsTyping(true)
    setTripPlanningData(tripInput)
    
    // Simulate AI processing
    setTimeout(() => {
      setIsTyping(false)
      setShowTripPlanningAuth(true)
    }, 2000)
  }

  const handleContinueWithAuth = () => {
    setShowTripPlanningAuth(false)
    setIsSignUp(true)
    setShowAuthForm(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      if (isSignUp) {
        const userData = userType === 'agency' ? {
          full_name: fullName,
          user_type: 'agency',
          agency_name: agencyName,
          agency_license: agencyLicense,
          agency_description: agencyDescription,
          verification_status: 'pending'
        } : {
          full_name: fullName,
          user_type: 'traveler'
        }
        
        const { error } = await signUp(email, password, userData)
        if (error) throw error
        
        if (userType === 'agency') {
          toast.success('Agency account created! Verification pending.')
        } else {
          toast.success('Account created successfully!')
        }
      } else {
        const { error } = await signIn(email, password)
        if (error) throw error
        toast.success('Welcome back!')
      }
    } catch (error: any) {
      let errorMessage = error.message
      
      if (error.message === 'Invalid login credentials') {
        errorMessage = 'Invalid email or password. Please check your credentials.'
      } else if (error.message === 'User already registered') {
        errorMessage = 'An account with this email already exists. Please sign in instead.'
      } else if (error.message === 'Email not confirmed') {
        errorMessage = 'Please check your email and confirm your account before signing in.'
      } else if (error.message === 'Password should be at least 6 characters') {
        errorMessage = 'Password must be at least 6 characters long.'
      } else if (error.message === 'Unable to validate email address: invalid format') {
        errorMessage = 'Please enter a valid email address.'
      }
      
      toast.error(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  if (showAuthForm) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md"
        >
          <Card className="shadow-2xl border-0">
            <CardHeader className="text-center pb-2">
              <div className="flex items-center justify-center gap-2 mb-4">
                <div className="w-10 h-10 bg-black rounded-xl flex items-center justify-center">
                  <Plane className="h-5 w-5 text-white" />
                </div>
                <span className="text-2xl font-bold text-black">Targett</span>
              </div>
              <h2 className="text-2xl font-bold text-gray-900">
                {isSignUp ? 'Start Your Journey' : 'Welcome Back'}
              </h2>
              <p className="text-gray-600 mt-2">
                {isSignUp ? 'Create your account to start saving for trips' : 'Continue planning your next adventure'}
              </p>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {isSignUp && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Account Type
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setUserType('traveler')}
                        className={`p-3 rounded-lg border-2 transition-all text-left ${
                          userType === 'traveler'
                            ? 'border-black bg-gray-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="font-medium text-gray-900">Traveler</div>
                        <div className="text-xs text-gray-600">Plan and save for trips</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setUserType('agency')}
                        className={`p-3 rounded-lg border-2 transition-all text-left ${
                          userType === 'agency'
                            ? 'border-black bg-gray-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="font-medium text-gray-900">Travel Agency</div>
                        <div className="text-xs text-gray-600">Create guided tours (Verification required)</div>
                      </button>
                    </div>
                  </div>
                )}
                
                {isSignUp && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {userType === 'agency' ? 'Contact Person Name' : 'Full Name'}
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                      placeholder={userType === 'agency' ? 'Enter contact person name' : 'Enter your full name'}
                      required
                    />
                  </div>
                )}
                
                {isSignUp && userType === 'agency' && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Agency Name
                      </label>
                      <input
                        type="text"
                        value={agencyName}
                        onChange={(e) => setAgencyName(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                        placeholder="Enter your agency name"
                        required
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        License Number
                      </label>
                      <input
                        type="text"
                        value={agencyLicense}
                        onChange={(e) => setAgencyLicense(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                        placeholder="Enter your travel license number"
                        required
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Agency Description
                      </label>
                      <textarea
                        value={agencyDescription}
                        onChange={(e) => setAgencyDescription(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                        rows={3}
                        placeholder="Describe your agency and services"
                        required
                      />
                    </div>
                  </>
                )}
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                    placeholder="Enter your email"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                    placeholder="Enter your password"
                    required
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full bg-black hover:bg-gray-800 text-white"
                  size="lg"
                  isLoading={loading}
                >
                  {isSignUp 
                    ? (userType === 'agency' ? 'Create Agency Account' : 'Start Saving for Trips')
                    : 'Continue My Journey'
                  }
                </Button>
              </form>

              <div className="mt-6 text-center">
                <button
                  onClick={() => setIsSignUp(!isSignUp)}
                  className="text-black hover:text-gray-700 font-medium"
                >
                  {isSignUp ? 'Already have an account? Sign in' : "Don't have an account? Sign up"}
                </button>
              </div>
              
              <div className="mt-4 text-center">
                <button
                  onClick={() => setShowAuthForm(false)}
                  className="text-gray-500 hover:text-gray-700 text-sm"
                >
                  ← Back to homepage
                </button>
              </div>
              
              {isSignUp && userType === 'agency' && (
                <div className="mt-4 p-3 bg-amber-50 rounded-lg border border-amber-200">
                  <p className="text-xs text-amber-800">
                    <strong>Agency Verification:</strong> Your account will be reviewed for verification. 
                    You'll be able to create guided tours once approved.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="fixed top-0 w-full bg-white/95 backdrop-blur-md border-b border-gray-100 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center">
                <Plane className="h-4 w-4 text-white" />
              </div>
              <span className="text-xl font-bold text-black">Targett</span>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={() => {
                  setIsSignUp(false)
                  setShowAuthForm(true)
                }}
                className="text-gray-600 hover:text-black font-medium"
              >
                Sign In
              </button>
              <Button
                onClick={() => {
                  setIsSignUp(true)
                  setShowAuthForm(true)
                }}
                className="bg-black hover:bg-gray-800 text-white"
              >
                Get Started
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-24 pb-16 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-gray-50 to-white">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <div className="mb-4">
                <span className="inline-block bg-purple-100 text-purple-800 text-sm font-semibold px-3 py-1 rounded-full">
                  🚀 AI-Powered Travel Planning
                </span>
              </div>
              <h1 className="text-5xl lg:text-7xl font-bold text-gray-900 leading-tight mb-6">
                Turn Your{' '}
                <AnimatePresence mode="wait">
                  <motion.span
                    key={currentWordIndex}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.5 }}
                    className="bg-gradient-to-r from-purple-600 to-violet-600 bg-clip-text text-transparent"
                  >
                    {animatedWords[currentWordIndex]}
                  </motion.span>
                </AnimatePresence>
                {' '}Trips Into{' '}
                <span className="text-black">
                  Reality
                </span>
              </h1>
              <p className="text-xl lg:text-2xl text-gray-600 mb-8 leading-relaxed">
                The smartest way to save for travel. AI-powered planning meets automated savings 
                to turn your wanderlust into real adventures.
              </p>
              
              {/* Interactive Trip Planner */}
              <div className="bg-white rounded-2xl shadow-xl p-6 mb-8 border border-gray-100">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-gradient-to-r from-purple-600 to-violet-600 rounded-full flex items-center justify-center">
                    <Bot className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">AI Trip Planner</h3>
                    <p className="text-sm text-gray-600">Let's plan your next adventure</p>
                  </div>
                </div>
                
                <div className="mb-4">
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={currentQuestion}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.3 }}
                      className="text-lg font-medium text-gray-900 mb-3"
                    >
                      {questions[currentQuestion]}
                    </motion.p>
                  </AnimatePresence>
                  
                  <div className="relative">
                    <input
                      type="text"
                      value={tripInput}
                      onChange={(e) => setTripInput(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter' && tripInput.trim()) {
                          handleTripPlanningStart()
                        }
                      }}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-purple-500 transition-colors text-base"
                      placeholder="Give us brief details about your trip..."
                    />
                    <Button
                      onClick={handleTripPlanningStart}
                      disabled={!tripInput.trim()}
                      className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-700 hover:to-violet-700 disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2"
                      size="sm"
                    >
                      {isTyping ? (
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          Planning...
                        </div>
                      ) : (
                        <>
                          Plan Trip
                          <ArrowRight className="h-4 w-4 ml-1" />
                        </>
                      )}
                    </Button>
                  </div>
                </div>
                
                <div className="flex items-center justify-center gap-4 text-sm text-gray-500">
                  <div className="flex items-center gap-1">
                    <Check className="h-4 w-4 text-green-500" />
                    <span>AI-powered planning</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Check className="h-4 w-4 text-green-500" />
                    <span>Real-time pricing</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Check className="h-4 w-4 text-green-500" />
                    <span>Smart budgeting</span>
                  </div>
                </div>
              </div>
              
              <div className="flex flex-wrap items-center gap-6 text-sm text-gray-600">
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-500" />
                  <span>Free to start</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-500" />
                  <span>AI-powered planning</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-500" />
                  <span>Bank-level security</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-500" />
                  <span>No hidden fees</span>
                </div>
              </div>
            </motion.div>
            
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="relative"
            >
              <div className="relative bg-gradient-to-br from-gray-900 via-purple-900 to-black rounded-3xl p-8 shadow-2xl overflow-hidden">
                {/* Animated background elements */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/20 rounded-full blur-3xl animate-pulse"></div>
                <div className="absolute bottom-0 left-0 w-24 h-24 bg-violet-500/20 rounded-full blur-2xl animate-pulse" style={{ animationDelay: '1s' }}></div>
                
                <div className="absolute top-4 left-4 flex gap-2">
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                </div>
                
                <div className="mt-8 space-y-4">
                  {/* Solo Trip */}
                  <motion.div 
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.8, duration: 0.5 }}
                    className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border-l-4 border-purple-500 hover:bg-white/15 transition-all duration-300"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <UserCheck className="h-4 w-4 text-purple-400" />
                        <h3 className="text-white font-semibold">Tokyo Solo Adventure</h3>
                      </div>
                      <span className="text-purple-400 text-sm">85% funded</span>
                    </div>
                    <div className="w-full bg-white/20 rounded-full h-2 mb-3">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: '85%' }}
                        transition={{ delay: 1.2, duration: 1 }}
                        className="bg-gradient-to-r from-purple-400 to-purple-600 h-2 rounded-full"
                      ></motion.div>
                    </div>
                    <div className="flex justify-between text-white/80 text-sm">
                      <span>₦2,550,000 saved</span>
                      <span>₦3,000,000 goal</span>
                    </div>
                  </motion.div>
                  
                  {/* Group Trip */}
                  <motion.div 
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 1.0, duration: 0.5 }}
                    className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border-l-4 border-blue-500 hover:bg-white/15 transition-all duration-300"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-blue-400" />
                        <h3 className="text-white font-semibold">Paris Group Trip</h3>
                      </div>
                      <span className="text-blue-400 text-sm">62% funded</span>
                    </div>
                    <div className="w-full bg-white/20 rounded-full h-2 mb-3">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: '62%' }}
                        transition={{ delay: 1.4, duration: 1 }}
                        className="bg-gradient-to-r from-blue-400 to-blue-600 h-2 rounded-full"
                      ></motion.div>
                    </div>
                    <div className="flex justify-between text-white/80 text-sm">
                      <span>₦1,240,000 saved</span>
                      <span>₦2,000,000 goal</span>
                    </div>
                  </motion.div>
                  
                  {/* Guided Tour */}
                  <motion.div 
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 1.2, duration: 0.5 }}
                    className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border-l-4 border-orange-500 hover:bg-white/15 transition-all duration-300"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Crown className="h-4 w-4 text-orange-400" />
                        <h3 className="text-white font-semibold">Dubai Guided Tour</h3>
                      </div>
                      <span className="text-orange-400 text-sm">34% funded</span>
                    </div>
                    <div className="w-full bg-white/20 rounded-full h-2 mb-3">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: '34%' }}
                        transition={{ delay: 1.6, duration: 1 }}
                        className="bg-gradient-to-r from-orange-400 to-orange-600 h-2 rounded-full"
                      ></motion.div>
                    </div>
                    <div className="flex justify-between text-white/80 text-sm">
                      <span>₦510,000 saved</span>
                      <span>₦1,500,000 goal</span>
                    </div>
                  </motion.div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Travel Destinations Gallery */}
      <section className="py-20 bg-gradient-to-b from-white to-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              viewport={{ once: true }}
              className="mb-4"
            >
              <span className="inline-block bg-gradient-to-r from-purple-100 to-violet-100 text-purple-800 text-sm font-semibold px-4 py-2 rounded-full mb-4">
                ✈️ Trending Destinations
              </span>
            </motion.div>
            <motion.h2 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              viewport={{ once: true }}
              className="text-4xl lg:text-5xl font-bold text-gray-900 mb-4"
            >
              Popular Destinations
            </motion.h2>
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              viewport={{ once: true }}
              className="text-xl text-gray-600 max-w-3xl mx-auto"
            >
              Discover amazing places around the world and start saving for your next adventure
            </motion.p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                name: 'Tokyo, Japan',
                image: 'https://images.pexels.com/photos/2506923/pexels-photo-2506923.jpeg?auto=compress&cs=tinysrgb&w=600',
                price: '₦2.5M - ₦4M',
                description: 'Modern metropolis meets ancient traditions'
              },
              {
                name: 'Paris, France',
                image: 'https://images.pexels.com/photos/338515/pexels-photo-338515.jpeg?auto=compress&cs=tinysrgb&w=600',
                price: '₦2M - ₦3.5M',
                description: 'City of lights and romance'
              },
              {
                name: 'Dubai, UAE',
                image: 'https://images.pexels.com/photos/1470502/pexels-photo-1470502.jpeg?auto=compress&cs=tinysrgb&w=600',
                price: '₦1.8M - ₦3M',
                description: 'Luxury and innovation in the desert'
              },
              {
                name: 'London, UK',
                image: 'https://images.pexels.com/photos/460672/pexels-photo-460672.jpeg?auto=compress&cs=tinysrgb&w=600',
                price: '₦2.2M - ₦4M',
                description: 'Rich history and vibrant culture'
              },
              {
                name: 'New York, USA',
                image: 'https://images.pexels.com/photos/466685/pexels-photo-466685.jpeg?auto=compress&cs=tinysrgb&w=600',
                price: '₦3M - ₦5M',
                description: 'The city that never sleeps'
              },
              {
                name: 'Bali, Indonesia',
                image: 'https://images.pexels.com/photos/2166559/pexels-photo-2166559.jpeg?auto=compress&cs=tinysrgb&w=600',
                price: '₦1.2M - ₦2.5M',
                description: 'Tropical paradise and spiritual retreat'
              }
            ].map((destination, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.15 }}
                viewport={{ once: true }}
                className="group cursor-pointer transform hover:scale-105 transition-all duration-300"
              >
                <div className="relative overflow-hidden rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300">
                  <div
                    className="h-64 bg-cover bg-center"
                    style={{ backgroundImage: `url(${destination.image})` }}
                  >
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent group-hover:from-black/60 transition-all duration-300" />
                    <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm rounded-full px-3 py-1">
                      <span className="text-xs font-semibold text-gray-800">Popular</span>
                    </div>
                    <div className="absolute bottom-4 left-4 text-white">
                      <h3 className="text-xl font-bold mb-1">{destination.name}</h3>
                      <p className="text-sm opacity-90 mb-2">{destination.description}</p>
                      <div className="text-lg font-semibold bg-gradient-to-r from-yellow-400 to-orange-400 bg-clip-text text-transparent">
                        {destination.price}
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-gradient-to-b from-gray-50 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              viewport={{ once: true }}
              className="mb-4"
            >
              <span className="inline-block bg-gradient-to-r from-blue-100 to-purple-100 text-blue-800 text-sm font-semibold px-4 py-2 rounded-full mb-4">
                🛠️ Powerful Features
              </span>
            </motion.div>
            <motion.h2 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              viewport={{ once: true }}
              className="text-4xl lg:text-5xl font-bold text-gray-900 mb-4"
            >
              Everything you need to plan and save for trips
            </motion.h2>
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              viewport={{ once: true }}
              className="text-xl text-gray-600 max-w-3xl mx-auto"
            >
              From AI-powered planning to secure savings, Targett provides all the tools you need for stress-free travel.
            </motion.p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                icon: CreditCard,
                title: 'Smart Savings Goals',
                description: 'AI-powered budget calculations with automated savings plans tailored to your destination.',
                color: 'text-green-600',
                image: 'https://images.pexels.com/photos/259027/pexels-photo-259027.jpeg?auto=compress&cs=tinysrgb&w=400'
              },
              {
                icon: Bot,
                title: 'AI Trip Planning',
                description: 'Get real-time flight prices, visa requirements, and activity recommendations powered by AI.',
                color: 'text-blue-600',
                image: 'https://images.pexels.com/photos/8386440/pexels-photo-8386440.jpeg?auto=compress&cs=tinysrgb&w=400'
              },
              {
                icon: Users,
                title: 'Group Travel',
                description: 'Plan and save together with friends. Split costs, track contributions, and coordinate trips.',
                color: 'text-purple-600',
                image: 'https://images.pexels.com/photos/1157557/pexels-photo-1157557.jpeg?auto=compress&cs=tinysrgb&w=400'
              },
              {
                icon: Shield,
                title: 'Secure Banking',
                description: 'Bank-level security with encrypted transactions and secure fund management.',
                color: 'text-red-600',
                image: 'https://images.pexels.com/photos/6801648/pexels-photo-6801648.jpeg?auto=compress&cs=tinysrgb&w=400'
              },
              {
                icon: Smartphone,
                title: 'Auto-Save Features',
                description: 'Set up automatic savings transfers to reach your travel goals faster without thinking.',
                color: 'text-yellow-600',
                image: 'https://images.pexels.com/photos/4386431/pexels-photo-4386431.jpeg?auto=compress&cs=tinysrgb&w=400'
              },
              {
                icon: Globe,
                title: 'Global Destinations',
                description: 'Real-time pricing for flights, hotels, and activities worldwide with currency conversion.',
                color: 'text-indigo-600',
                image: 'https://images.pexels.com/photos/1008155/pexels-photo-1008155.jpeg?auto=compress&cs=tinysrgb&w=400'
              }
            ].map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.15 }}
                viewport={{ once: true }}
                className="bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 group transform hover:-translate-y-2"
              >
                <div
                  className="h-48 bg-cover bg-center"
                  style={{ backgroundImage: `url(${feature.image})` }}
                >
                  <div className="h-full bg-black/40 group-hover:bg-black/30 transition-all duration-300 flex items-center justify-center">
                    <div className={`w-16 h-16 ${feature.color} bg-white/95 backdrop-blur-sm rounded-2xl flex items-center justify-center group-hover:scale-110 group-hover:rotate-3 transition-all duration-300 shadow-lg`}>
                      <feature.icon className="h-8 w-8" />
                    </div>
                  </div>
                </div>
                <div className="p-6">
                  <h3 className="text-xl font-semibold text-gray-900 mb-3">{feature.title}</h3>
                  <p className="text-gray-600 leading-relaxed">{feature.description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Social Proof */}
      <section id="about" className="py-20 bg-gradient-to-b from-white to-purple-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              viewport={{ once: true }}
              className="mb-4"
            >
              <span className="inline-block bg-gradient-to-r from-green-100 to-blue-100 text-green-800 text-sm font-semibold px-4 py-2 rounded-full mb-4">
                🌟 Trusted Worldwide
              </span>
            </motion.div>
            <motion.h2 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              viewport={{ once: true }}
              className="text-4xl lg:text-5xl font-bold text-gray-900 mb-4"
            >
              Trusted by travelers worldwide
            </motion.h2>
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              viewport={{ once: true }}
              className="text-xl text-gray-600"
            >
              Join thousands who've turned their travel dreams into reality
            </motion.p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8 text-center mb-16">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              viewport={{ once: true }}
              className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300"
            >
              <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-violet-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Users className="h-8 w-8 text-white" />
              </div>
              <AnimatedCounter end={25000} suffix="+" className="text-4xl lg:text-5xl font-bold mb-2" color="text-purple-600" />
              <div className="text-gray-600 font-medium">Active Travelers</div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              viewport={{ once: true }}
              className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300"
            >
              <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <DollarSign className="h-8 w-8 text-white" />
              </div>
              <AnimatedCounter end={5.2} suffix="B+" prefix="₦" className="text-4xl lg:text-5xl font-bold mb-2" color="text-green-600" />
              <div className="text-gray-600 font-medium">Saved for Trips</div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              viewport={{ once: true }}
              className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300"
            >
              <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Globe className="h-8 w-8 text-white" />
              </div>
              <AnimatedCounter end={195} suffix="+" className="text-4xl lg:text-5xl font-bold mb-2" color="text-blue-600" />
              <div className="text-gray-600 font-medium">Countries Supported</div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 bg-gradient-to-b from-purple-50 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              viewport={{ once: true }}
              className="mb-4"
            >
              <span className="inline-block bg-gradient-to-r from-yellow-100 to-orange-100 text-yellow-800 text-sm font-semibold px-4 py-2 rounded-full mb-4">
                💬 Success Stories
              </span>
            </motion.div>
            <motion.h2 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              viewport={{ once: true }}
              className="text-4xl lg:text-5xl font-bold text-gray-900 mb-4"
            >
              What our travelers say
            </motion.h2>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                name: 'Sarah Johnson',
                role: 'Marketing Manager',
                content: 'Targett helped me save ₦1.2M for my European trip in just 8 months. The AI planning made it so easy!',
                rating: 5,
                avatar: 'https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?auto=compress&cs=tinysrgb&w=100'
              },
              {
                name: 'Michael Chen',
                role: 'Software Developer',
                content: 'The group planning feature is amazing. We coordinated our Tokyo trip with 6 friends seamlessly.',
                rating: 5,
                avatar: 'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=100'
              },
              {
                name: 'Aisha Okafor',
                role: 'Entrepreneur',
                content: 'Finally visited Dubai thanks to Targett\'s smart savings plan. The AI recommendations were spot-on.',
                rating: 5,
                avatar: 'https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=100'
              }
            ].map((testimonial, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.15 }}
                viewport={{ once: true }}
                className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1"
              >
                <div className="flex items-center gap-1 mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="h-5 w-5 text-yellow-400 fill-current" />
                  ))}
                </div>
                <p className="text-gray-600 mb-4 leading-relaxed italic">"{testimonial.content}"</p>
                <div className="flex items-center gap-3">
                  <img
                    src={testimonial.avatar}
                    alt={testimonial.name}
                    className="w-12 h-12 rounded-full object-cover ring-2 ring-purple-100"
                  />
                  <div>
                    <div className="font-semibold text-gray-900">{testimonial.name}</div>
                    <div className="text-sm text-gray-500">{testimonial.role}</div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-br from-gray-900 via-purple-900 to-black text-white relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute top-0 left-0 w-full h-full">
          <div className="absolute top-20 left-20 w-32 h-32 bg-purple-500/20 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-20 right-20 w-40 h-40 bg-violet-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }}></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        </div>
        
        <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="text-4xl lg:text-6xl font-bold mb-6 relative z-10"
          >
            Ready to start your next adventure?
          </motion.h2>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            viewport={{ once: true }}
            className="text-xl lg:text-2xl text-gray-300 mb-8 relative z-10"
          >
            Join thousands of travelers who are already saving for their dream trips with AI-powered planning.
          </motion.p>
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            viewport={{ once: true }}
            className="flex flex-col sm:flex-row gap-4 justify-center relative z-10"
          >
            <Button
              onClick={() => {
                setIsSignUp(true)
                setShowAuthForm(true)
              }}
              size="lg"
              className="bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-700 hover:to-violet-700 text-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
            >
              Start Planning Your Trip
            </Button>
            <Button
              onClick={() => {
                document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })
              }}
              variant="outline"
              size="lg"
              className="border-2 border-white/30 text-white hover:bg-white/10 hover:border-white/50 transition-all duration-300"
            >
              Learn More
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-10 h-10 bg-gradient-to-r from-purple-600 to-violet-600 rounded-xl flex items-center justify-center">
                  <Plane className="h-5 w-5 text-white" />
                </div>
                <span className="text-2xl font-bold">Targett</span>
              </div>
              <p className="text-gray-400 leading-relaxed">
                Making travel dreams achievable through smart savings and AI-powered planning.
              </p>
              <div className="mt-6 flex space-x-4">
                <a href="https://twitter.com/targettapp" target="_blank" rel="noopener noreferrer" className="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-purple-600 transition-colors">
                  <span className="text-sm font-bold">T</span>
                </a>
                <a href="https://instagram.com/targettapp" target="_blank" rel="noopener noreferrer" className="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-purple-600 transition-colors">
                  <span className="text-sm font-bold">I</span>
                </a>
                <a href="https://linkedin.com/company/targett" target="_blank" rel="noopener noreferrer" className="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-purple-600 transition-colors">
                  <span className="text-sm font-bold">L</span>
                </a>
              </div>
            </div>
            
            <div>
              <h3 className="font-semibold mb-4">Product</h3>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#features" className="hover:text-white">Features</a></li>
                <li><a href="#about" className="hover:text-white">About</a></li>
                <li><a href="#" className="hover:text-white">How it Works</a></li>
                <li><a href="#" className="hover:text-white">Pricing</a></li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-semibold mb-4">Company</h3>
              <ul className="space-y-2 text-gray-400">
                <li><a href="mailto:hello@targett.app" className="hover:text-white">Contact Us</a></li>
                <li><a href="#" className="hover:text-white">Help Center</a></li>
                <li><a href="#" className="hover:text-white">Pricing</a></li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-semibold mb-4">Connect</h3>
              <ul className="space-y-2 text-gray-400">
                <li><a href="https://twitter.com/targettapp" target="_blank" rel="noopener noreferrer" className="hover:text-white">Twitter</a></li>
                <li><a href="https://instagram.com/targettapp" target="_blank" rel="noopener noreferrer" className="hover:text-white">Instagram</a></li>
                <li><a href="https://linkedin.com/company/targett" target="_blank" rel="noopener noreferrer" className="hover:text-white">LinkedIn</a></li>
                <li><a href="mailto:hello@targett.app" className="hover:text-white">hello@targett.app</a></li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-gray-800 mt-12 pt-8">
            <div className="flex flex-col md:flex-row justify-between items-center">
              <p className="text-gray-400">&copy; 2025 Targett. All rights reserved.</p>
              <div className="flex space-x-6 mt-4 md:mt-0">
                <a href="/privacy-policy.html" target="_blank" className="text-gray-400 hover:text-white text-sm">Privacy Policy</a>
                <a href="/terms-of-service.html" target="_blank" className="text-gray-400 hover:text-white text-sm">Terms of Service</a>
              </div>
            </div>
          </div>
        </div>
      </footer>
      
      {/* Trip Planning Auth Modal */}
      {showTripPlanningAuth && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl"
          >
            <div className="p-6 text-center">
              <div className="w-16 h-16 bg-gradient-to-r from-purple-600 to-violet-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Plane className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-2">Great choice!</h3>
              <p className="text-gray-600 mb-4">
                I found some amazing options for "{tripInput}". To continue with your personalized trip plan and start saving, please create your free account.
              </p>
              <div className="bg-purple-50 p-4 rounded-lg mb-6">
                <h4 className="font-semibold text-purple-900 mb-2">What's next:</h4>
                <ul className="text-sm text-purple-800 space-y-1 text-left">
                  <li>• Get AI-powered budget estimates</li>
                  <li>• Set up smart savings goals</li>
                  <li>• Access real-time flight & hotel prices</li>
                  <li>• Create detailed itineraries</li>
                </ul>
              </div>
              
              {/* Desktop Navigation */}
              <div className="hidden md:flex items-center gap-4">
                <Button
                  onClick={() => setShowTripPlanningAuth(false)}
                  variant="outline"
                  className="flex-1"
                >
                  Maybe Later
                </Button>
                <Button
                  onClick={handleContinueWithAuth}
                  className="flex-1 bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-700 hover:to-violet-700 text-white"
                >
                  Continue Planning
                </Button>
              </div>
              
              {/* Mobile Menu Button */}
              <div className="md:hidden">
                <button
                  onClick={() => setShowMobileMenu(!showMobileMenu)}
                  className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="w-5 h-5 flex flex-col justify-center space-y-1">
                    <div className="w-full h-0.5 bg-gray-600"></div>
                    <div className="w-full h-0.5 bg-gray-600"></div>
                    <div className="w-full h-0.5 bg-gray-600"></div>
                  </div>
                </button>
              </div>
            </div>
            
            {/* Mobile Menu */}
            {showMobileMenu && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="md:hidden border-t border-gray-200 py-4"
              >
                <div className="flex flex-col space-y-2">
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setIsSignUp(false)
                      setShowMobileMenu(false)
                    }}
                    className="justify-start text-gray-600 hover:text-gray-900"
                  >
                    Sign In
                  </Button>
                  <Button
                    onClick={() => {
                      setIsSignUp(true)
                      setShowMobileMenu(false)
                    }}
                    className="justify-start bg-purple-600 hover:bg-purple-700 text-white"
                  >
                    Sign Up
                  </Button>
                </div>
              </motion.div>
            )}
          </motion.div>
        </div>
      )}
    </div>
  )
}