import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { 
  Settings, 
  User, 
  DollarSign, 
  Bell, 
  Shield, 
  Bug, 
  LogOut, 
  Mail, 
  Globe, 
  Moon, 
  Sun,
  CreditCard,
  Download,
  Trash2,
  HelpCircle
} from 'lucide-react'
import { Button } from '../ui/Button'
import { Card, CardContent, CardHeader } from '../ui/Card'
import { useAuth } from '../../hooks/useAuth'
import toast from 'react-hot-toast'

interface SettingsPageProps {
  isOpen: boolean
  onClose: () => void
  currency: string
  onCurrencyChange: (currency: string) => void
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ isOpen, onClose, currency, onCurrencyChange }) => {
  const [activeTab, setActiveTab] = useState<'profile' | 'currency' | 'notifications' | 'security' | 'support'>('profile')
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>(() => {
    const saved = localStorage.getItem('theme')
    return (saved as 'light' | 'dark' | 'system') || 'light'
  })
  const [notifications, setNotifications] = useState({
    email: true,
    push: false,
    tripReminders: true,
    goalAchieved: true,
    weeklyReports: false
  })
  const [bugReport, setBugReport] = useState('')
  const [feedback, setFeedback] = useState('')
  const { user, signOut } = useAuth()

  // Apply theme changes
  React.useEffect(() => {
    const root = window.document.documentElement
    
    if (theme === 'dark') {
      root.classList.add('dark')
    } else if (theme === 'light') {
      root.classList.remove('dark')
    } else {
      // System theme
      const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
      if (systemTheme === 'dark') {
        root.classList.add('dark')
      } else {
        root.classList.remove('dark')
      }
    }
    
    localStorage.setItem('theme', theme)
  }, [theme])

  const currencies = [
    { code: 'NGN', name: 'Nigerian Naira', symbol: '₦' },
    { code: 'USD', name: 'US Dollar', symbol: '$' },
    { code: 'EUR', name: 'Euro', symbol: '€' },
    { code: 'GBP', name: 'British Pound', symbol: '£' },
    { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$' },
    { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
    { code: 'JPY', name: 'Japanese Yen', symbol: '¥' },
    { code: 'CNY', name: 'Chinese Yuan', symbol: '¥' }
  ]

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'currency', label: 'Currency', icon: DollarSign },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'support', label: 'Support', icon: HelpCircle }
  ]

  const handleSignOut = async () => {
    try {
      await signOut()
      toast.success('Signed out successfully')
      onClose()
    } catch (error) {
      toast.error('Failed to sign out')
    }
  }

  const handleBugReport = async () => {
    if (!bugReport.trim()) {
      toast.error('Please describe the bug')
      return
    }

    // In a real implementation, this would send to your bug tracking system
    console.log('Bug report:', {
      user: user?.email,
      report: bugReport,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      url: window.location.href
    })

    toast.success('Bug report submitted! Thank you for helping us improve.')
    setBugReport('')
  }

  const handleFeedback = async () => {
    if (!feedback.trim()) {
      toast.error('Please enter your feedback')
      return
    }

    // In a real implementation, this would send to your feedback system
    console.log('Feedback:', {
      user: user?.email,
      feedback: feedback,
      timestamp: new Date().toISOString()
    })

    toast.success('Feedback submitted! We appreciate your input.')
    setFeedback('')
  }

  const exportData = async () => {
    try {
      // In a real implementation, this would export user data
      const userData = {
        profile: {
          email: user?.email,
          name: user?.user_metadata?.full_name,
          created_at: user?.created_at
        },
        settings: {
          currency,
          theme,
          notifications
        },
        exported_at: new Date().toISOString()
      }

      const blob = new Blob([JSON.stringify(userData, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'targett-data-export.json'
      a.click()
      URL.revokeObjectURL(url)

      toast.success('Data exported successfully')
    } catch (error) {
      toast.error('Failed to export data')
    }
  }

  const deleteAccount = async () => {
    const confirmed = window.confirm(
      'Are you sure you want to delete your account? This action cannot be undone and will permanently delete all your trip data.'
    )

    if (!confirmed) return

    try {
      // In a real implementation, this would call your account deletion API
      toast.error('Account deletion is not implemented in this demo')
    } catch (error) {
      toast.error('Failed to delete account')
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.2 }}
        className="w-full max-w-4xl max-h-[90vh] overflow-y-auto"
      >
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-2">
                <Settings className="h-5 w-5 sm:h-6 sm:w-6 text-purple-600" />
                Settings
              </h2>
              <button
                onClick={onClose}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                ×
              </button>
            </div>

            {/* Tab Navigation */}
            <div className="mt-4 sm:mt-6 border-b border-gray-200">
              <nav className="flex space-x-4 sm:space-x-8 overflow-x-auto">
                {tabs.map((tab) => {
                  const Icon = tab.icon
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id as any)}
                      className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center gap-2 whitespace-nowrap ${
                        activeTab === tab.id
                          ? 'border-purple-500 text-purple-600'
                          : 'border-transparent text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      <Icon className="h-3 w-3 sm:h-4 sm:w-4" />
                      {tab.label}
                    </button>
                  )
                })}
              </nav>
            </div>
          </CardHeader>

          <CardContent className="space-y-4 sm:space-y-6">
            {activeTab === 'profile' && (
              <div className="space-y-4 sm:space-y-6">
                <div>
                  <h3 className="text-base sm:text-lg font-semibold mb-4">Profile Information</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        value={user?.user_metadata?.full_name || ''}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm sm:text-base"
                        placeholder="Enter your full name"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Email
                      </label>
                      <input
                        type="email"
                        value={user?.email || ''}
                        disabled
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-500 text-sm sm:text-base"
                      />
                      <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Member Since
                      </label>
                      <input
                        type="text"
                        value={user?.created_at ? new Date(user.created_at).toLocaleDateString() : ''}
                        disabled
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-500 text-sm sm:text-base"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-base sm:text-lg font-semibold mb-4">Appearance</h3>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Theme
                    </label>
                    <div className="grid grid-cols-3 gap-2 sm:gap-3">
                      {[
                        { id: 'light', label: 'Light', icon: Sun },
                        { id: 'dark', label: 'Dark', icon: Moon },
                        { id: 'system', label: 'System', icon: Globe }
                      ].map((themeOption) => {
                        const Icon = themeOption.icon
                        return (
                          <button
                            key={themeOption.id}
                            onClick={() => setTheme(themeOption.id as any)}
                            className={`p-2 sm:p-3 rounded-lg border-2 transition-all ${
                              theme === themeOption.id
                                ? 'border-purple-500 bg-purple-50'
                                : 'border-gray-200 hover:border-gray-300'
                            }`}
                          >
                            <Icon className="h-4 w-4 sm:h-5 sm:w-5 mx-auto mb-1" />
                            <div className="text-xs sm:text-sm font-medium">{themeOption.label}</div>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'currency' && (
              <div className="space-y-4 sm:space-y-6">
                <div>
                  <h3 className="text-base sm:text-lg font-semibold mb-4">Preferred Currency</h3>
                  <p className="text-gray-600 mb-4 text-sm sm:text-base">
                    Choose your preferred currency for displaying amounts throughout the app.
                  </p>
                  <div className="grid gap-2 sm:gap-3">
                    {currencies.map((curr) => (
                      <button
                        key={curr.code}
                        onClick={() => onCurrencyChange(curr.code)}
                        className={`p-3 sm:p-4 rounded-lg border-2 transition-all text-left ${
                          currency === curr.code
                            ? 'border-purple-500 bg-purple-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="font-semibold text-sm sm:text-base">{curr.name}</div>
                            <div className="text-xs sm:text-sm text-gray-600">{curr.code}</div>
                          </div>
                          <div className="text-xl sm:text-2xl font-bold text-purple-600">
                            {curr.symbol}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-blue-50 p-3 sm:p-4 rounded-lg border border-blue-200">
                  <h4 className="font-medium text-blue-900 mb-2 text-sm sm:text-base">💡 Currency Conversion</h4>
                  <p className="text-xs sm:text-sm text-blue-800">
                    Exchange rates are updated daily. All conversions are estimates and actual rates may vary when making payments.
                  </p>
                </div>
              </div>
            )}

            {activeTab === 'notifications' && (
              <div className="space-y-4 sm:space-y-6">
                <div>
                  <h3 className="text-base sm:text-lg font-semibold mb-4">Notification Preferences</h3>
                  <div className="space-y-4">
                    {[
                      { key: 'email', label: 'Email Notifications', description: 'Receive updates via email' },
                      { key: 'push', label: 'Push Notifications', description: 'Browser notifications' },
                      { key: 'tripReminders', label: 'Trip Reminders', description: 'Reminders about upcoming trips' },
                      { key: 'goalAchieved', label: 'Goal Achievements', description: 'When you reach savings milestones' },
                      { key: 'weeklyReports', label: 'Weekly Reports', description: 'Summary of your savings progress' }
                    ].map((notification) => (
                      <div key={notification.key} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div>
                          <div className="font-medium text-gray-900 text-sm sm:text-base">{notification.label}</div>
                          <div className="text-xs sm:text-sm text-gray-600">{notification.description}</div>
                        </div>
                        <button
                          onClick={() => setNotifications(prev => ({
                            ...prev,
                            [notification.key]: !prev[notification.key as keyof typeof notifications]
                          }))}
                          className={`relative inline-flex h-5 w-9 sm:h-6 sm:w-11 items-center rounded-full transition-colors ${
                            notifications[notification.key as keyof typeof notifications]
                              ? 'bg-purple-600'
                              : 'bg-gray-300'
                          }`}
                        >
                          <span
                            className={`inline-block h-3 w-3 sm:h-4 sm:w-4 transform rounded-full bg-white transition-transform ${
                              notifications[notification.key as keyof typeof notifications]
                                ? 'translate-x-5 sm:translate-x-6'
                                : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'security' && (
              <div className="space-y-4 sm:space-y-6">
                <div>
                  <h3 className="text-base sm:text-lg font-semibold mb-4">Security & Privacy</h3>
                  <div className="space-y-3 sm:space-y-4">
                    <Button variant="outline" className="w-full justify-start text-sm">
                      <Shield className="h-3 w-3 sm:h-4 sm:w-4 mr-2" />
                      Change Password
                    </Button>
                    
                    <Button variant="outline" className="w-full justify-start text-sm">
                      <CreditCard className="h-3 w-3 sm:h-4 sm:w-4 mr-2" />
                      Manage Connected Accounts
                    </Button>
                    
                    <Button variant="outline" onClick={exportData} className="w-full justify-start text-sm">
                      <Download className="h-3 w-3 sm:h-4 sm:w-4 mr-2" />
                      Export My Data
                    </Button>
                  </div>
                </div>

                <div className="border-t pt-4 sm:pt-6">
                  <h3 className="text-base sm:text-lg font-semibold mb-4 text-red-600">Danger Zone</h3>
                  <div className="bg-red-50 p-3 sm:p-4 rounded-lg border border-red-200">
                    <h4 className="font-medium text-red-900 mb-2 text-sm sm:text-base">Delete Account</h4>
                    <p className="text-xs sm:text-sm text-red-800 mb-3 sm:mb-4">
                      Permanently delete your account and all associated data. This action cannot be undone.
                    </p>
                    <Button
                      variant="outline"
                      onClick={deleteAccount}
                      className="border-red-300 text-red-700 hover:bg-red-50 text-sm"
                      size="sm"
                    >
                      <Trash2 className="h-3 w-3 sm:h-4 sm:w-4 mr-2" />
                      Delete Account
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'support' && (
              <div className="space-y-4 sm:space-y-6">
                <div>
                  <h3 className="text-base sm:text-lg font-semibold mb-4">Report a Bug</h3>
                  <div className="space-y-4">
                    <textarea
                      value={bugReport}
                      onChange={(e) => setBugReport(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm sm:text-base"
                      rows={4}
                      placeholder="Describe the bug you encountered..."
                    />
                    <Button onClick={handleBugReport} className="flex items-center gap-2 text-sm">
                      <Bug className="h-3 w-3 sm:h-4 sm:w-4" />
                      Submit Bug Report
                    </Button>
                  </div>
                </div>

                <div>
                  <h3 className="text-base sm:text-lg font-semibold mb-4">Send Feedback</h3>
                  <div className="space-y-4">
                    <textarea
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm sm:text-base"
                      rows={4}
                      placeholder="Share your thoughts and suggestions..."
                    />
                    <Button onClick={handleFeedback} className="flex items-center gap-2 text-sm">
                      <Mail className="h-3 w-3 sm:h-4 sm:w-4" />
                      Send Feedback
                    </Button>
                  </div>
                </div>

                <div>
                  <h3 className="text-base sm:text-lg font-semibold mb-4">Contact Support</h3>
                  <div className="bg-blue-50 p-3 sm:p-4 rounded-lg border border-blue-200">
                    <p className="text-blue-800 mb-3 text-sm sm:text-base">
                      Need help? Our support team is here to assist you.
                    </p>
                    <div className="space-y-2 text-xs sm:text-sm text-blue-700">
                      <div>📧 Email: support@targett.app</div>
                      <div>💬 Live Chat: Available 9 AM - 6 PM WAT</div>
                      <div>📱 WhatsApp: +234 XXX XXX XXXX</div>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-base sm:text-lg font-semibold mb-4">App Information</h3>
                  <div className="bg-gray-50 p-3 sm:p-4 rounded-lg">
                    <div className="grid grid-cols-2 gap-4 text-xs sm:text-sm">
                      <div>
                        <span className="text-gray-600">Version:</span>
                        <span className="ml-2 font-medium">1.0.0</span>
                      </div>
                      <div>
                        <span className="text-gray-600">Last Updated:</span>
                        <span className="ml-2 font-medium">Jan 2025</span>
                      </div>
                      <div>
                        <span className="text-gray-600">Platform:</span>
                        <span className="ml-2 font-medium">Web</span>
                      </div>
                      <div>
                        <span className="text-gray-600">Build:</span>
                        <span className="ml-2 font-medium">Production</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Sign Out Button */}
            {activeTab !== 'security' && (
              <div className="border-t pt-4 sm:pt-6">
                <Button
                  onClick={handleSignOut}
                  variant="outline"
                  className="w-full flex items-center justify-center gap-2 text-red-600 border-red-300 hover:bg-red-50 text-sm"
                >
                  <LogOut className="h-3 w-3 sm:h-4 sm:w-4" />
                  Sign Out
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}
              <Button
                onClick={handleSignOut}
                variant="outline"
                className="w-full flex items-center justify-center gap-2 text-red-600 border-red-300 hover:bg-red-50 text-sm"
              >
                <LogOut className="h-3 w-3 sm:h-4 sm:w-4" />
                Sign Out
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}