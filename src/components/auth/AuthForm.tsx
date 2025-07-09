import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Plane, MapPin, Camera } from 'lucide-react'
import { Button } from '../ui/Button'
import { Card, CardContent, CardHeader } from '../ui/Card'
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
  const { signIn, signUp } = useAuth()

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

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-violet-100 flex items-center justify-center p-4">
      <div className="w-full max-w-6xl grid lg:grid-cols-2 gap-8 items-center">
        {/* Hero Section */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center lg:text-left"
        >
          <div className="mb-8">
            <h1 className="text-5xl font-bold text-gray-900 mb-4">
              Turn Your
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-violet-600"> Dream Trips </span>
              Into Reality
            </h1>
            <p className="text-xl text-gray-600 mb-8">
              Smart savings plans that make your travel dreams achievable. 
              Set goals, track progress, and watch your adventures come to life.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-6 mb-8">
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-violet-600 rounded-full flex items-center justify-center mx-auto mb-3">
                <MapPin className="h-8 w-8 text-white" />
              </div>
              <h3 className="font-semibold text-gray-900">Plan</h3>
              <p className="text-sm text-gray-600">Choose your destination</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-r from-violet-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-3">
                <Plane className="h-8 w-8 text-white" />
              </div>
              <h3 className="font-semibold text-gray-900">Save</h3>
              <p className="text-sm text-gray-600">Reach your goal</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-r from-purple-600 to-violet-500 rounded-full flex items-center justify-center mx-auto mb-3">
                <Camera className="h-8 w-8 text-white" />
              </div>
              <h3 className="font-semibold text-gray-900">Travel</h3>
              <p className="text-sm text-gray-600">Make memories</p>
            </div>
          </div>

          <div className="bg-white/50 backdrop-blur-sm rounded-2xl p-6 border border-white/20">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600">Join 10,000+ travelers who've saved</span>
              <span className="font-bold text-purple-600">$2.5M+ for trips</span>
            </div>
          </div>
        </motion.div>

        {/* Auth Form */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <Card className="w-full max-w-md mx-auto">
            <CardHeader>
              <h2 className="text-2xl font-bold text-center text-gray-900">
                {isSignUp ? 'Start Your Journey' : 'Welcome Back'}
              </h2>
              <p className="text-center text-gray-600 mt-2">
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
                            ? 'border-purple-500 bg-purple-50'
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
                            ? 'border-purple-500 bg-purple-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="font-medium text-gray-900">Travel Agency</div>
                        <div className="text-xs text-gray-600">Create guided tours</div>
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
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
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
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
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
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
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
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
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
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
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
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="Enter your password"
                    required
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full"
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
                  className="text-purple-600 hover:text-purple-700 font-medium"
                >
                  {isSignUp ? 'Already have an account? Sign in' : "Don't have an account? Sign up"}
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
    </div>
  )
}