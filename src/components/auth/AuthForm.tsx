import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Eye, EyeOff, Mail, Lock, User, Plane, MapPin, Calendar, DollarSign, ArrowRight, ArrowLeft, Check, X } from 'lucide-react'
import { Button } from '../ui/Button'
import { Card, CardContent, CardHeader } from '../ui/Card'
import { LocationSearch } from '../ui/LocationSearch'
import { useAuth } from '../../hooks/useAuth'
import toast from 'react-hot-toast'

interface TripPlanningData {
  destination: string
  origin: string
  travelDate: string
  duration: string
  budget: string
  tripType: string
}

export const AuthForm: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    confirmPassword: ''
  })
  
  // Trip planning states
  const [showTripPlanning, setShowTripPlanning] = useState(false)
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [isTyping, setIsTyping] = useState(false)
  const [showTripPlanningAuth, setShowTripPlanningAuth] = useState(false)
  const [tripPlanningData, setTripPlanningData] = useState<string>('')
  const [planningData, setPlanningData] = useState<Partial<TripPlanningData>>({})

  const { signIn, signUp } = useAuth()

  const tripQuestions = [
    {
      id: 'destination',
      question: "Where would you love to travel?",
      placeholder: "e.g., Paris, Tokyo, New York...",
      icon: MapPin,
      type: 'location' as const
    },
    {
      id: 'origin',
      question: "Where will you be traveling from?",
      placeholder: "e.g., Lagos, Abuja, London...",
      icon: Plane,
      type: 'location' as const
    },
    {
      id: 'travelDate',
      question: "When do you want to travel?",
      placeholder: "Select your preferred travel date",
      icon: Calendar,
      type: 'date' as const
    },
    {
      id: 'duration',
      question: "How many days will your trip be?",
      placeholder: "e.g., 7 days",
      icon: Calendar,
      type: 'number' as const
    },
    {
      id: 'budget',
      question: "What's your estimated budget?",
      placeholder: "e.g., ₦500,000",
      icon: DollarSign,
      type: 'number' as const
    },
    {
      id: 'tripType',
      question: "What type of trip is this?",
      placeholder: "Vacation, Business, Family Visit...",
      icon: User,
      type: 'text' as const
    }
  ]

  useEffect(() => {
    // Check if there's saved trip planning data
    const savedData = localStorage.getItem('tripPlanningSession')
    if (savedData) {
      try {
        const parsed = JSON.parse(savedData)
        setPlanningData(parsed)
        setTripPlanningData(JSON.stringify(parsed))
      } catch (error) {
        console.error('Error parsing saved trip data:', error)
      }
    }
  }, [])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!isLogin && formData.password !== formData.confirmPassword) {
      toast.error('Passwords do not match')
      return
    }

    setLoading(true)
    
    try {
      if (isLogin) {
        const { error } = await signIn(formData.email, formData.password)
        if (error) throw error
        toast.success('Welcome back!')
      } else {
        const { error } = await signUp(formData.email, formData.password, {
          full_name: formData.fullName,
          trip_planning_data: tripPlanningData || null
        })
        if (error) throw error
        toast.success('Account created successfully!')
      }
    } catch (error: any) {
      toast.error(error.message || 'Authentication failed')
    } finally {
      setLoading(false)
    }
  }

  const handleTripPlanningAnswer = (value: string) => {
    const currentQ = tripQuestions[currentQuestion]
    const newData = { ...planningData, [currentQ.id]: value }
    setPlanningData(newData)
    
    // Save to localStorage
    localStorage.setItem('tripPlanningSession', JSON.stringify(newData))
    setTripPlanningData(JSON.stringify(newData))
    
    if (currentQuestion < tripQuestions.length - 1) {
      setCurrentQuestion(prev => prev + 1)
    } else {
      // Trip planning complete, show auth form
      setShowTripPlanningAuth(true)
      setShowTripPlanning(false)
    }
  }

  const startTripPlanning = () => {
    setShowTripPlanning(true)
    setCurrentQuestion(0)
    setPlanningData({})
  }

  const currentQ = tripQuestions[currentQuestion]

  if (showTripPlanning) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-violet-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-2xl"
        >
          <Card className="shadow-2xl border-0">
            <CardHeader className="text-center pb-4">
              <div className="flex items-center justify-between mb-4">
                <Button
                  variant="ghost"
                  onClick={() => {
                    if (currentQuestion > 0) {
                      setCurrentQuestion(prev => prev - 1)
                    } else {
                      setShowTripPlanning(false)
                    }
                  }}
                  className="flex items-center gap-2"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </Button>
                <div className="text-sm text-gray-500">
                  {currentQuestion + 1} of {tripQuestions.length}
                </div>
              </div>
              
              <div className="w-full bg-gray-200 rounded-full h-2 mb-6">
                <div
                  className="bg-gradient-to-r from-purple-500 to-violet-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${((currentQuestion + 1) / tripQuestions.length) * 100}%` }}
                />
              </div>
              
              <motion.div
                key={currentQuestion}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center gap-3 justify-center mb-4"
              >
                <currentQ.icon className="h-6 w-6 text-purple-600" />
                <h2 className="text-xl font-bold text-gray-900">{currentQ.question}</h2>
              </motion.div>
            </CardHeader>
            
            <CardContent className="px-6 pb-6">
              <TripQuestionInput
                question={currentQ}
                onAnswer={handleTripPlanningAnswer}
                value={planningData[currentQ.id as keyof TripPlanningData] || ''}
              />
            </CardContent>
          </Card>
        </motion.div>
      </div>
    )
  }

  if (showTripPlanningAuth) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-violet-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md"
        >
          <Card className="shadow-2xl border-0">
            <CardHeader className="text-center">
              <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-violet-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Check className="h-8 w-8 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Trip Planned! 🎉</h2>
              <p className="text-gray-600">
                Create your account to save your trip plan and start your savings journey.
              </p>
            </CardHeader>
            
            <CardContent>
              <div className="bg-purple-50 p-4 rounded-lg mb-6">
                <h3 className="font-semibold text-purple-900 mb-2">Your Trip Summary:</h3>
                <div className="space-y-1 text-sm text-purple-800">
                  <div>📍 <strong>Destination:</strong> {planningData.destination}</div>
                  <div>✈️ <strong>From:</strong> {planningData.origin}</div>
                  <div>📅 <strong>Date:</strong> {planningData.travelDate}</div>
                  <div>⏱️ <strong>Duration:</strong> {planningData.duration} days</div>
                  <div>💰 <strong>Budget:</strong> ₦{planningData.budget}</div>
                  <div>🎯 <strong>Type:</strong> {planningData.tripType}</div>
                </div>
              </div>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="Enter your full name"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="Enter your email"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      value={formData.password}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                      placeholder="Create a password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4 text-gray-400" /> : <Eye className="h-4 w-4 text-gray-400" />}
                    </button>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="Confirm your password"
                    required
                  />
                </div>
                
                <Button
                  type="submit"
                  isLoading={loading}
                  className="w-full bg-gradient-to-r from-purple-500 to-violet-600 hover:from-purple-600 hover:to-violet-700"
                >
                  Create Account & Save Trip Plan
                </Button>
              </form>
              
              <div className="mt-4 text-center">
                <button
                  onClick={() => {
                    setShowTripPlanningAuth(false)
                    setShowTripPlanning(false)
                  }}
                  className="text-sm text-gray-600 hover:text-gray-800"
                >
                  Already have an account? Sign in instead
                </button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-violet-50">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-purple-600/10 to-violet-600/10" />
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left Column - Hero Content */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
            >
              <h1 className="text-4xl lg:text-6xl font-bold text-gray-900 mb-6">
                Turn Your
                <span className="bg-gradient-to-r from-purple-600 to-violet-600 bg-clip-text text-transparent"> Travel Dreams </span>
                Into Reality
              </h1>
              <p className="text-xl text-gray-600 mb-8 leading-relaxed">
                Smart savings plans, group adventures, and AI-powered trip planning. 
                Start your journey with Targett today.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4 mb-8">
                <Button
                  onClick={startTripPlanning}
                  className="bg-gradient-to-r from-purple-500 to-violet-600 hover:from-purple-600 hover:to-violet-700 text-lg px-8 py-3"
                >
                  Plan Your First Trip
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setIsLogin(true)}
                  className="text-lg px-8 py-3 border-2 border-gray-300 hover:border-purple-500"
                >
                  Sign In
                </Button>
              </div>
              
              <div className="grid grid-cols-3 gap-6 text-center">
                <div>
                  <div className="text-2xl font-bold text-purple-600">10K+</div>
                  <div className="text-sm text-gray-600">Happy Travelers</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-purple-600">150+</div>
                  <div className="text-sm text-gray-600">Destinations</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-purple-600">₦2B+</div>
                  <div className="text-sm text-gray-600">Saved for Travel</div>
                </div>
              </div>
            </motion.div>

            {/* Right Column - Auth Form */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <Card className="shadow-2xl border-0">
                <CardHeader className="text-center">
                  <h2 className="text-2xl font-bold text-gray-900">
                    {isLogin ? 'Welcome Back' : 'Create Account'}
                  </h2>
                  <p className="text-gray-600">
                    {isLogin ? 'Sign in to continue your journey' : 'Join thousands of smart travelers'}
                  </p>
                </CardHeader>
                
                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    {!isLogin && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Full Name
                        </label>
                        <div className="relative">
                          <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                          <input
                            type="text"
                            name="fullName"
                            value={formData.fullName}
                            onChange={handleInputChange}
                            className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                            placeholder="Enter your full name"
                            required
                          />
                        </div>
                      </div>
                    )}
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Email
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <input
                          type="email"
                          name="email"
                          value={formData.email}
                          onChange={handleInputChange}
                          className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                          placeholder="Enter your email"
                          required
                        />
                      </div>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Password
                      </label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          name="password"
                          value={formData.password}
                          onChange={handleInputChange}
                          className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                          placeholder={isLogin ? "Enter your password" : "Create a password"}
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 transform -translate-y-1/2"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4 text-gray-400" /> : <Eye className="h-4 w-4 text-gray-400" />}
                        </button>
                      </div>
                    </div>
                    
                    {!isLogin && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Confirm Password
                        </label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                          <input
                            type="password"
                            name="confirmPassword"
                            value={formData.confirmPassword}
                            onChange={handleInputChange}
                            className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                            placeholder="Confirm your password"
                            required
                          />
                        </div>
                      </div>
                    )}
                    
                    <Button
                      type="submit"
                      isLoading={loading}
                      className="w-full bg-gradient-to-r from-purple-500 to-violet-600 hover:from-purple-600 hover:to-violet-700"
                    >
                      {isLogin ? 'Sign In' : 'Create Account'}
                    </Button>
                  </form>
                  
                  <div className="mt-6 text-center">
                    <button
                      onClick={() => setIsLogin(!isLogin)}
                      className="text-purple-600 hover:text-purple-700 font-medium"
                    >
                      {isLogin ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
                    </button>
                  </div>
                  
                  {!isLogin && (
                    <div className="mt-4 text-center">
                      <p className="text-xs text-gray-500">
                        By creating an account, you agree to our{' '}
                        <a href="/terms-of-service.html" className="text-purple-600 hover:underline">
                          Terms of Service
                        </a>{' '}
                        and{' '}
                        <a href="/privacy-policy.html" className="text-purple-600 hover:underline">
                          Privacy Policy
                        </a>
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  )
}

interface TripQuestionInputProps {
  question: typeof tripQuestions[0]
  onAnswer: (value: string) => void
  value: string
}

const TripQuestionInput: React.FC<TripQuestionInputProps> = ({ question, onAnswer, value }) => {
  const [inputValue, setInputValue] = useState(value)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (inputValue.trim()) {
      onAnswer(inputValue.trim())
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && inputValue.trim()) {
      e.preventDefault()
      onAnswer(inputValue.trim())
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        {question.type === 'location' ? (
          <LocationSearch
            value={inputValue}
            onChange={setInputValue}
            placeholder={question.placeholder}
            className="text-lg py-3"
          />
        ) : (
          <input
            type={question.type === 'date' ? 'date' : question.type === 'number' ? 'number' : 'text'}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            className="w-full px-4 py-3 text-lg border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            placeholder={question.placeholder}
            min={question.type === 'date' ? new Date().toISOString().split('T')[0] : undefined}
            required
          />
        )}
      </div>
      
      <Button
        type="submit"
        disabled={!inputValue.trim()}
        className="w-full bg-gradient-to-r from-purple-500 to-violet-600 hover:from-purple-600 hover:to-violet-700 text-lg py-3"
      >
        {question.id === 'tripType' ? 'Complete Planning' : 'Continue'}
        <ArrowRight className="ml-2 h-5 w-5" />
      </Button>
    </form>
  )
}