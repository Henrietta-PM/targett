import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Eye, EyeOff, Mail, Lock, User, Plane, MapPin, Calendar, DollarSign, ArrowRight, ArrowLeft, Check, X, Send, Bot, Sparkles, MessageCircle, Star, Users, Shield, Zap, Globe, Heart, Award } from 'lucide-react'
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

interface ChatMessage {
  id: string
  type: 'user' | 'ai'
  content: string
  timestamp: Date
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
  const [showTripPlanningAuth, setShowTripPlanningAuth] = useState(false)
  const [tripPlanningData, setTripPlanningData] = useState<string>('')
  const [planningData, setPlanningData] = useState<Partial<TripPlanningData>>({})

  // AI Chatbot states
  const [showChatbot, setShowChatbot] = useState(false)
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [chatInput, setChatInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [aiGeneratedPlan, setAiGeneratedPlan] = useState<any>(null)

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
    // Check if there's saved trip planning data or AI chat data
    const savedData = localStorage.getItem('tripPlanningSession')
    const savedChatData = localStorage.getItem('aiChatSession')
    
    if (savedData) {
      try {
        const parsed = JSON.parse(savedData)
        setPlanningData(parsed)
        setTripPlanningData(JSON.stringify(parsed))
      } catch (error) {
        console.error('Error parsing saved trip data:', error)
      }
    }

    if (savedChatData) {
      try {
        const parsed = JSON.parse(savedChatData)
        setChatMessages(parsed.messages || [])
        setAiGeneratedPlan(parsed.generatedPlan || null)
      } catch (error) {
        console.error('Error parsing saved chat data:', error)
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
          trip_planning_data: tripPlanningData || null,
          ai_chat_data: JSON.stringify({ messages: chatMessages, generatedPlan: aiGeneratedPlan }) || null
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

  // AI Chatbot functions
  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!chatInput.trim()) return

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      type: 'user',
      content: chatInput.trim(),
      timestamp: new Date()
    }

    const newMessages = [...chatMessages, userMessage]
    setChatMessages(newMessages)
    setChatInput('')
    setIsTyping(true)

    // Save chat session
    localStorage.setItem('aiChatSession', JSON.stringify({
      messages: newMessages,
      generatedPlan: aiGeneratedPlan
    }))

    // Simulate AI response
    setTimeout(() => {
      const aiResponse = generateAIResponse(userMessage.content, newMessages)
      const aiMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: 'ai',
        content: aiResponse.content,
        timestamp: new Date()
      }

      const updatedMessages = [...newMessages, aiMessage]
      setChatMessages(updatedMessages)
      setIsTyping(false)

      // If AI generated a trip plan, save it
      if (aiResponse.generatedPlan) {
        setAiGeneratedPlan(aiResponse.generatedPlan)
        localStorage.setItem('aiChatSession', JSON.stringify({
          messages: updatedMessages,
          generatedPlan: aiResponse.generatedPlan
        }))
      }
    }, 1500 + Math.random() * 1000)
  }

  const generateAIResponse = (userInput: string, messages: ChatMessage[]) => {
    const input = userInput.toLowerCase()
    
    // Check if this is the first message or a trip planning request
    if (messages.length === 1 || input.includes('trip') || input.includes('travel') || input.includes('vacation')) {
      // Extract trip information from the input
      const extractedInfo = extractTripInfo(userInput)
      
      if (extractedInfo.hasEnoughInfo) {
        // Generate a complete trip plan
        const generatedPlan = {
          title: extractedInfo.title,
          description: extractedInfo.description,
          destination: extractedInfo.destination,
          origin: extractedInfo.origin,
          duration: extractedInfo.duration,
          budget: extractedInfo.budget,
          tripType: extractedInfo.tripType,
          travelDate: extractedInfo.travelDate,
          generatedAt: new Date().toISOString()
        }

        return {
          content: `Perfect! I've analyzed your request and created a trip plan for you:\n\n🎯 **${generatedPlan.title}**\n📍 Destination: ${generatedPlan.destination}\n✈️ From: ${generatedPlan.origin}\n📅 Duration: ${generatedPlan.duration} days\n💰 Budget: ${generatedPlan.budget}\n🎭 Type: ${generatedPlan.tripType}\n\nThis looks like an amazing adventure! Would you like me to help you start saving for this trip? I can create a personalized savings plan and show you the best deals for flights, hotels, and activities.`,
          generatedPlan
        }
      } else {
        // Ask for missing information
        const missingInfo = []
        if (!extractedInfo.destination) missingInfo.push('destination')
        if (!extractedInfo.origin) missingInfo.push('departure city')
        if (!extractedInfo.duration) missingInfo.push('trip duration')
        if (!extractedInfo.budget) missingInfo.push('budget')

        return {
          content: `I'd love to help you plan this trip! To create the perfect travel plan, I need a bit more information:\n\n${missingInfo.map(info => `• ${info.charAt(0).toUpperCase() + info.slice(1)}`).join('\n')}\n\nCould you tell me more about these details? For example: "I want to go to Paris from Lagos for 7 days with a budget of ₦500,000 for a vacation trip."`
        }
      }
    }

    // General responses for other queries
    const responses = [
      "That's a great question! I'm here to help you plan amazing trips and save smartly for them. What destination are you dreaming about?",
      "I love helping people turn their travel dreams into reality! Tell me about a place you've always wanted to visit.",
      "Travel planning can be exciting! Whether it's a weekend getaway or a month-long adventure, I can help you budget and plan. What's on your travel wishlist?",
      "Every great journey starts with a single step - and that step is planning! What kind of travel experience are you looking for?"
    ]

    return {
      content: responses[Math.floor(Math.random() * responses.length)]
    }
  }

  const extractTripInfo = (input: string) => {
    const info: any = {
      hasEnoughInfo: false,
      title: '',
      description: '',
      destination: '',
      origin: '',
      duration: '',
      budget: '',
      tripType: 'vacation',
      travelDate: ''
    }

    // Extract destination (to/in/visit patterns)
    const destinationPatterns = [
      /(?:to|visit|in|going to)\s+([A-Za-z\s,]+?)(?:\s+from|\s+for|\s+with|\s*$)/i,
      /([A-Za-z\s,]+?)\s+(?:trip|vacation|holiday|tour)/i
    ]
    
    for (const pattern of destinationPatterns) {
      const match = input.match(pattern)
      if (match) {
        info.destination = match[1].trim()
        break
      }
    }

    // Extract origin (from patterns)
    const originMatch = input.match(/from\s+([A-Za-z\s,]+?)(?:\s+to|\s+for|\s+with|\s*$)/i)
    if (originMatch) {
      info.origin = originMatch[1].trim()
    }

    // Extract duration
    const durationMatch = input.match(/(\d+)\s*(?:days?|weeks?|months?)/i)
    if (durationMatch) {
      const num = parseInt(durationMatch[1])
      const unit = durationMatch[0].toLowerCase()
      if (unit.includes('week')) {
        info.duration = (num * 7).toString()
      } else if (unit.includes('month')) {
        info.duration = (num * 30).toString()
      } else {
        info.duration = num.toString()
      }
    }

    // Extract budget
    const budgetMatch = input.match(/(?:budget|cost|spend|price).*?(?:₦|naira|ngn|usd|\$|euro|€|pound|£)?\s*([0-9,]+)/i)
    if (budgetMatch) {
      info.budget = budgetMatch[1].replace(/,/g, '')
    }

    // Extract trip type
    const tripTypes = ['vacation', 'business', 'honeymoon', 'family', 'adventure', 'cultural', 'romantic', 'solo', 'group']
    for (const type of tripTypes) {
      if (input.toLowerCase().includes(type)) {
        info.tripType = type
        break
      }
    }

    // Generate title and description
    if (info.destination) {
      info.title = `${info.destination} ${info.tripType.charAt(0).toUpperCase() + info.tripType.slice(1)}`
      info.description = `${info.tripType.charAt(0).toUpperCase() + info.tripType.slice(1)} trip to ${info.destination}${info.origin ? ` from ${info.origin}` : ''}${info.duration ? ` for ${info.duration} days` : ''}`
    }

    // Check if we have enough info
    info.hasEnoughInfo = !!(info.destination && info.origin && info.duration && info.budget)

    return info
  }

  const proceedWithAIPlan = () => {
    if (aiGeneratedPlan) {
      // Convert AI plan to planning data format
      const convertedData = {
        destination: aiGeneratedPlan.destination,
        origin: aiGeneratedPlan.origin,
        travelDate: aiGeneratedPlan.travelDate,
        duration: aiGeneratedPlan.duration,
        budget: aiGeneratedPlan.budget,
        tripType: aiGeneratedPlan.tripType
      }
      
      setPlanningData(convertedData)
      setTripPlanningData(JSON.stringify(convertedData))
      localStorage.setItem('tripPlanningSession', JSON.stringify(convertedData))
      
      setShowChatbot(false)
      setShowTripPlanningAuth(true)
    }
  }

  const currentQ = tripQuestions[currentQuestion]

  // AI Chatbot Modal
  if (showChatbot) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-violet-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-2xl h-[80vh] flex flex-col"
        >
          <Card className="shadow-2xl border-0 h-full flex flex-col">
            <CardHeader className="flex-shrink-0 bg-gradient-to-r from-purple-600 to-violet-600 text-white rounded-t-xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                    <Bot className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">AI Travel Assistant</h2>
                    <p className="text-purple-100 text-sm">Tell me about your dream trip!</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowChatbot(false)}
                  className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </CardHeader>
            
            <CardContent className="flex-1 flex flex-col p-0">
              {/* Chat Messages */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {chatMessages.length === 0 && (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-violet-600 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Sparkles className="h-8 w-8 text-white" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Hi! I'm your AI Travel Assistant</h3>
                    <p className="text-gray-600 mb-4">
                      I can help you plan your perfect trip! Just tell me where you want to go, when, and any other details.
                    </p>
                    <div className="text-sm text-gray-500">
                      Try: "I want to go to Paris from Lagos for 7 days with a budget of ₦500,000"
                    </div>
                  </div>
                )}
                
                {chatMessages.map((message) => (
                  <motion.div
                    key={message.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div className={`max-w-[80%] p-3 rounded-lg ${
                      message.type === 'user'
                        ? 'bg-purple-600 text-white'
                        : 'bg-gray-100 text-gray-900'
                    }`}>
                      <p className="text-sm whitespace-pre-line">{message.content}</p>
                      <div className={`text-xs mt-1 ${
                        message.type === 'user' ? 'text-purple-200' : 'text-gray-500'
                      }`}>
                        {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </motion.div>
                ))}
                
                {isTyping && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex justify-start"
                  >
                    <div className="bg-gray-100 text-gray-900 p-3 rounded-lg">
                      <div className="flex items-center gap-2">
                        <div className="flex space-x-1">
                          <div className="w-2 h-2 bg-purple-600 rounded-full animate-bounce"></div>
                          <div className="w-2 h-2 bg-purple-600 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                          <div className="w-2 h-2 bg-purple-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                        </div>
                        <span className="text-sm text-gray-600">AI is thinking...</span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>
              
              {/* AI Generated Plan Preview */}
              {aiGeneratedPlan && (
                <div className="border-t border-gray-200 p-4 bg-purple-50">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-semibold text-purple-900">✨ AI Generated Trip Plan</h4>
                    <Button
                      onClick={proceedWithAIPlan}
                      size="sm"
                      className="bg-purple-600 hover:bg-purple-700"
                    >
                      Use This Plan
                    </Button>
                  </div>
                  <div className="text-sm text-purple-800">
                    <div><strong>Trip:</strong> {aiGeneratedPlan.title}</div>
                    <div><strong>Destination:</strong> {aiGeneratedPlan.destination}</div>
                    <div><strong>Duration:</strong> {aiGeneratedPlan.duration} days</div>
                    <div><strong>Budget:</strong> {aiGeneratedPlan.budget}</div>
                  </div>
                </div>
              )}
              
              {/* Chat Input */}
              <div className="border-t border-gray-200 p-4">
                <form onSubmit={handleChatSubmit} className="flex gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Tell me about your dream trip..."
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                    disabled={isTyping}
                  />
                  <Button
                    type="submit"
                    disabled={!chatInput.trim() || isTyping}
                    className="bg-purple-600 hover:bg-purple-700 px-4"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </form>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    )
  }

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
                  {aiGeneratedPlan ? (
                    <>
                      <div>🎯 <strong>Trip:</strong> {aiGeneratedPlan.title}</div>
                      <div>📍 <strong>Destination:</strong> {aiGeneratedPlan.destination}</div>
                      <div>✈️ <strong>From:</strong> {aiGeneratedPlan.origin}</div>
                      <div>📅 <strong>Duration:</strong> {aiGeneratedPlan.duration} days</div>
                      <div>💰 <strong>Budget:</strong> {aiGeneratedPlan.budget}</div>
                      <div>🎭 <strong>Type:</strong> {aiGeneratedPlan.tripType}</div>
                    </>
                  ) : (
                    <>
                      <div>📍 <strong>Destination:</strong> {planningData.destination}</div>
                      <div>✈️ <strong>From:</strong> {planningData.origin}</div>
                      <div>📅 <strong>Date:</strong> {planningData.travelDate}</div>
                      <div>⏱️ <strong>Duration:</strong> {planningData.duration} days</div>
                      <div>💰 <strong>Budget:</strong> ₦{planningData.budget}</div>
                      <div>🎯 <strong>Type:</strong> {planningData.tripType}</div>
                    </>
                  )}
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
                    setShowChatbot(false)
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
      {/* Floating Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-purple-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob"></div>
        <div className="absolute top-40 right-10 w-72 h-72 bg-violet-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-pink-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-4000"></div>
      </div>

      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-purple-600/5 to-violet-600/5" />
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left Column - Hero Content */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
            >
              <div className="inline-flex items-center gap-2 bg-purple-100 text-purple-700 px-4 py-2 rounded-full text-sm font-medium mb-6">
                <Sparkles className="h-4 w-4" />
                AI-Powered Travel Planning
              </div>
              
              <h1 className="text-4xl lg:text-6xl font-bold text-gray-900 mb-6 leading-tight">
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
                  onClick={() => setShowChatbot(true)}
                  className="bg-gradient-to-r from-purple-500 to-violet-600 hover:from-purple-600 hover:to-violet-700 text-lg px-8 py-3 group"
                >
                  <Bot className="mr-2 h-5 w-5 group-hover:animate-pulse" />
                  Chat with AI Assistant
                  <Sparkles className="ml-2 h-4 w-4" />
                </Button>
                <Button
                  onClick={startTripPlanning}
                  variant="outline"
                  className="text-lg px-8 py-3 border-2 border-gray-300 hover:border-purple-500 group"
                >
                  Manual Trip Planning
                  <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Button>
              </div>
              
              <div className="grid grid-cols-3 gap-6 text-center">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  <div className="text-2xl font-bold text-purple-600">10K+</div>
                  <div className="text-sm text-gray-600">Happy Travelers</div>
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                >
                  <div className="text-2xl font-bold text-purple-600">150+</div>
                  <div className="text-sm text-gray-600">Destinations</div>
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                >
                  <div className="text-2xl font-bold text-purple-600">₦2B+</div>
                  <div className="text-sm text-gray-600">Saved for Travel</div>
                </motion.div>
              </div>
            </motion.div>

            {/* Right Column - Auth Form */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <Card className="shadow-2xl border-0 backdrop-blur-sm bg-white/90">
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

      {/* Features Section */}
      <section className="py-20 bg-white relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <div className="inline-flex items-center gap-2 bg-purple-100 text-purple-700 px-4 py-2 rounded-full text-sm font-medium mb-6">
              <Zap className="h-4 w-4" />
              Powerful Features
            </div>
            <h2 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-6">
              Everything You Need for
              <span className="bg-gradient-to-r from-purple-600 to-violet-600 bg-clip-text text-transparent"> Smart Travel Planning</span>
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              From AI-powered planning to group coordination, we've got every aspect of your travel journey covered.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                icon: Bot,
                title: 'AI Travel Assistant',
                description: 'Get personalized trip recommendations and instant budget estimates powered by advanced AI.',
                gradient: 'from-purple-500 to-violet-600'
              },
              {
                icon: Users,
                title: 'Group Trip Planning',
                description: 'Coordinate with friends and family. Split costs, track contributions, and plan together.',
                gradient: 'from-blue-500 to-indigo-600'
              },
              {
                icon: Shield,
                title: 'Secure Savings',
                description: 'Bank-level security with automated savings plans that grow your travel fund safely.',
                gradient: 'from-green-500 to-emerald-600'
              },
              {
                icon: Globe,
                title: 'Global Destinations',
                description: 'Access real-time pricing for flights, hotels, and activities worldwide.',
                gradient: 'from-orange-500 to-red-600'
              },
              {
                icon: Calendar,
                title: 'Smart Scheduling',
                description: 'Optimize your itinerary with AI-suggested activities and perfect timing.',
                gradient: 'from-pink-500 to-rose-600'
              },
              {
                icon: Award,
                title: 'Expert Guidance',
                description: 'Get insider tips, visa requirements, and travel checklists for any destination.',
                gradient: 'from-yellow-500 to-amber-600'
              }
            ].map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="group"
              >
                <Card className="h-full hover:shadow-xl transition-all duration-300 group-hover:-translate-y-2 border-0 shadow-lg">
                  <CardContent className="p-8 text-center">
                    <div className={`w-16 h-16 bg-gradient-to-r ${feature.gradient} rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300`}>
                      <feature.icon className="h-8 w-8 text-white" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-4">{feature.title}</h3>
                    <p className="text-gray-600 leading-relaxed">{feature.description}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* AI Chatbot Section */}
      <section className="py-20 bg-gradient-to-r from-purple-600 to-violet-600 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm text-white px-4 py-2 rounded-full text-sm font-medium mb-6">
                <Bot className="h-4 w-4" />
                AI-Powered Planning
              </div>
              <h2 className="text-3xl lg:text-4xl font-bold mb-6">
                Plan Your Perfect Trip in Seconds
              </h2>
              <p className="text-xl text-purple-100 mb-8 leading-relaxed">
                Our AI assistant understands your travel preferences and creates personalized itineraries with real-time pricing, visa requirements, and insider recommendations.
              </p>
              
              <div className="space-y-4 mb-8">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-white rounded-full"></div>
                  <span className="text-purple-100">Instant budget estimates for any destination</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-white rounded-full"></div>
                  <span className="text-purple-100">Real-time flight and hotel pricing</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-white rounded-full"></div>
                  <span className="text-purple-100">Visa requirements and travel tips</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-white rounded-full"></div>
                  <span className="text-purple-100">Personalized activity recommendations</span>
                </div>
              </div>
              
              <Button
                onClick={() => setShowChatbot(true)}
                className="bg-white text-purple-600 hover:bg-gray-100 text-lg px-8 py-3 group"
              >
                <MessageCircle className="mr-2 h-5 w-5 group-hover:animate-bounce" />
                Try AI Assistant Now
                <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </Button>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="relative"
            >
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 border border-white/20">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                    <Bot className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-semibold">AI Travel Assistant</h4>
                    <p className="text-sm text-purple-200">Online now</p>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div className="bg-white/20 backdrop-blur-sm rounded-lg p-4">
                    <p className="text-sm">Hi! I'm your AI travel assistant. Tell me about your dream destination and I'll create a complete trip plan with budget estimates, activities, and savings recommendations!</p>
                  </div>
                  
                  <div className="bg-purple-500/30 backdrop-blur-sm rounded-lg p-4 ml-8">
                    <p className="text-sm">"I want to visit Tokyo from Lagos for 10 days with a budget of ₦800,000"</p>
                  </div>
                  
                  <div className="bg-white/20 backdrop-blur-sm rounded-lg p-4">
                    <p className="text-sm">Perfect! I've created a comprehensive Tokyo trip plan for you. Here's your personalized itinerary with flights starting at ₦580,000, recommended hotels, and must-visit attractions...</p>
                  </div>
                </div>
                
                <div className="mt-6 flex items-center justify-center">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-white/60 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-white/60 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-white/60 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <div className="inline-flex items-center gap-2 bg-purple-100 text-purple-700 px-4 py-2 rounded-full text-sm font-medium mb-6">
              <Heart className="h-4 w-4" />
              Loved by Travelers
            </div>
            <h2 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-6">
              What Our Travelers Say
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                name: 'Sarah Johnson',
                role: 'Digital Nomad',
                content: 'Targett helped me save ₦1.2M for my European tour in just 8 months. The AI planning was spot-on with budget estimates!',
                rating: 5,
                avatar: 'SJ'
              },
              {
                name: 'Michael Chen',
                role: 'Travel Blogger',
                content: 'The group trip feature is amazing! Organized a 12-person trip to Dubai seamlessly. Everyone could track their contributions.',
                rating: 5,
                avatar: 'MC'
              },
              {
                name: 'Aisha Okafor',
                role: 'Marketing Manager',
                content: 'Finally achieved my dream of visiting Tokyo! The automated savings and trip checklist made everything so easy.',
                rating: 5,
                avatar: 'AO'
              }
            ].map((testimonial, index) => (
              <motion.div
                key={testimonial.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className="h-full hover:shadow-lg transition-shadow border-0 shadow-md">
                  <CardContent className="p-8">
                    <div className="flex items-center gap-1 mb-4">
                      {Array.from({ length: testimonial.rating }).map((_, i) => (
                        <Star key={i} className="h-4 w-4 text-yellow-400 fill-current" />
                      ))}
                    </div>
                    <p className="text-gray-700 mb-6 leading-relaxed">"{testimonial.content}"</p>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-violet-600 rounded-full flex items-center justify-center text-white font-semibold">
                        {testimonial.avatar}
                      </div>
                      <div>
                        <div className="font-semibold text-gray-900">{testimonial.name}</div>
                        <div className="text-sm text-gray-600">{testimonial.role}</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-black text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-purple-600/20 to-violet-600/20"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl lg:text-5xl font-bold mb-6">
              Ready to Start Your
              <span className="bg-gradient-to-r from-purple-400 to-violet-400 bg-clip-text text-transparent"> Travel Journey?</span>
            </h2>
            <p className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto">
              Join thousands of travelers who are already saving for their dream trips with Targett.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                onClick={() => setShowChatbot(true)}
                className="bg-gradient-to-r from-purple-500 to-violet-600 hover:from-purple-600 hover:to-violet-700 text-lg px-8 py-3"
              >
                <Bot className="mr-2 h-5 w-5" />
                Start with AI Assistant
              </Button>
              <Button
                onClick={startTripPlanning}
                variant="outline"
                className="border-white text-white hover:bg-white hover:text-black text-lg px-8 py-3"
              >
                Manual Planning
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center">
                  <Star className="h-4 w-4 text-black" />
                </div>
                <span className="text-xl font-bold">Targett</span>
              </div>
              <p className="text-gray-400 mb-4">
                Smart travel savings and AI-powered trip planning for the modern traveler.
              </p>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">Product</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">Features</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Pricing</a></li>
                <li><a href="#" className="hover:text-white transition-colors">API</a></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">Support</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">Help Center</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Contact Us</a></li>
                <li><a href="/privacy-policy.html" className="hover:text-white transition-colors">Privacy Policy</a></li>
                <li><a href="/terms-of-service.html" className="hover:text-white transition-colors">Terms of Service</a></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">Connect</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">Twitter</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Instagram</a></li>
                <li><a href="#" className="hover:text-white transition-colors">LinkedIn</a></li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; 2025 Targett. All rights reserved.</p>
          </div>
        </div>
      </footer>

      <style jsx>{`
        @keyframes blob {
          0% { transform: translate(0px, 0px) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
          100% { transform: translate(0px, 0px) scale(1); }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
      `}</style>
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
  </CardContent>
</Card>
</div>
)