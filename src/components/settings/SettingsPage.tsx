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
  HelpCircle,
  Upload,
  X,
  Send,
  Check,
  AlertCircle
} from 'lucide-react'
import { Button } from '../ui/Button'
import { Card, CardContent, CardHeader } from '../ui/Card'
import { useAuth } from '../../hooks/useAuth'
import { supabase } from '../../lib/supabase'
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
  const [notifications, setNotifications] = useState(() => {
    const saved = localStorage.getItem('notification_preferences')
    return saved ? JSON.parse(saved) : {
      email: true,
      push: false,
      tripReminders: true,
      goalAchieved: true,
      weeklyReports: false
    }
  })
  const [bugReport, setBugReport] = useState('')
  const [feedback, setFeedback] = useState('')
  const [bugImage, setBugImage] = useState<File | null>(null)
  const [feedbackImage, setFeedbackImage] = useState<File | null>(null)
  const [submittingBug, setSubmittingBug] = useState(false)
  const [submittingFeedback, setSubmittingFeedback] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [changingPassword, setChangingPassword] = useState(false)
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

  // Save notification preferences
  React.useEffect(() => {
    localStorage.setItem('notification_preferences', JSON.stringify(notifications))
  }, [notifications])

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

  const handleNotificationToggle = (key: string) => {
    setNotifications((prev: any) => {
      const newNotifications = {
        ...prev,
        [key]: !prev[key]
      }
      
      // Show toast based on the setting
      const notificationLabels: { [key: string]: string } = {
        email: 'Email Notifications',
        push: 'Push Notifications',
        tripReminders: 'Trip Reminders',
        goalAchieved: 'Goal Achievement Notifications',
        weeklyReports: 'Weekly Reports'
      }
      
      const label = notificationLabels[key]
      if (newNotifications[key]) {
        toast.success(`${label} enabled`, { id: `notification-${key}` })
      } else {
        toast.success(`${label} disabled`, { id: `notification-${key}` })
      }
      
      return newNotifications
    })
  }

  const handleChangePassword = async () => {
    if (!newPassword || !confirmPassword) {
      toast.error('Please fill in all password fields')
      return
    }

    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match')
      return
    }

    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters long')
      return
    }

    setChangingPassword(true)
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword
      })

      if (error) throw error

      toast.success('Password changed successfully')
      setNewPassword('')
      setConfirmPassword('')
    } catch (error: any) {
      toast.error('Failed to change password: ' + error.message)
    } finally {
      setChangingPassword(false)
    }
  }

  const handleBugReport = async () => {
    if (!bugReport.trim()) {
      toast.error('Please describe the bug')
      return
    }

    setSubmittingBug(true)
    
    try {
      // Convert image to base64 if present
      let imageData = null
      if (bugImage) {
        const reader = new FileReader()
        imageData = await new Promise((resolve) => {
          reader.onload = () => resolve(reader.result)
          reader.readAsDataURL(bugImage)
        })
      }

      // Send bug report email
      const { error } = await supabase.functions.invoke('send-email', {
        body: {
          to: 'support@targett.app',
          subject: `Bug Report from ${user?.email}`,
          html: `
            <h2>Bug Report</h2>
            <p><strong>User:</strong> ${user?.email}</p>
            <p><strong>Name:</strong> ${user?.user_metadata?.full_name || 'Not provided'}</p>
            <p><strong>Report:</strong></p>
            <p>${bugReport.replace(/\n/g, '<br>')}</p>
            <p><strong>Timestamp:</strong> ${new Date().toISOString()}</p>
            <p><strong>User Agent:</strong> ${navigator.userAgent}</p>
            <p><strong>URL:</strong> ${window.location.href}</p>
            ${imageData ? `<p><strong>Screenshot:</strong></p><img src="${imageData}" style="max-width: 600px;" />` : ''}
          `,
          type: 'bug-report',
          attachment: imageData ? {
            filename: bugImage.name,
            content: imageData,
            type: bugImage.type
          } : null,
          data: { 
            userEmail: user?.email, 
            report: bugReport,
            hasImage: !!bugImage
          }
        }
      })

      if (error) throw error

      // Send confirmation email to user
      await supabase.functions.invoke('send-email', {
        body: {
          to: user?.email,
          subject: 'Bug Report Received - Targett Support',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #9333ea;">Bug Report Received</h2>
              <p>Hi ${user?.user_metadata?.full_name || 'there'},</p>
              <p>Thank you for reporting a bug! We've received your report and our team will investigate it promptly.</p>
              <div style="background: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <h3 style="margin: 0 0 10px 0;">Your Report:</h3>
                <p style="margin: 0;">${bugReport.replace(/\n/g, '<br>')}</p>
              </div>
              <p>We'll get back to you if we need any additional information.</p>
              <p>Best regards,<br>Targett Support Team</p>
            </div>
          `,
          type: 'bug-confirmation'
        }
      })

      toast.success('Bug report submitted successfully! 🐛 Our team will investigate this issue.')
      setBugReport('')
      setBugImage(null)
    } catch (error: any) {
      toast.error('Failed to submit bug report: ' + error.message)
    } finally {
      setSubmittingBug(false)
    }
  }

  const handleFeedback = async () => {
    if (!feedback.trim()) {
      toast.error('Please enter your feedback')
      return
    }

    setSubmittingFeedback(true)
    
    try {
      // Convert image to base64 if present
      let imageData = null
      if (feedbackImage) {
        const reader = new FileReader()
        imageData = await new Promise((resolve) => {
          reader.onload = () => resolve(reader.result)
          reader.readAsDataURL(feedbackImage)
        })
      }

      // Send feedback email
      const { error } = await supabase.functions.invoke('send-email', {
        body: {
          to: 'support@targett.app',
          subject: `Feedback from ${user?.email}`,
          html: `
            <h2>User Feedback</h2>
            <p><strong>User:</strong> ${user?.email}</p>
            <p><strong>Name:</strong> ${user?.user_metadata?.full_name || 'Not provided'}</p>
            <p><strong>Feedback:</strong></p>
            <p>${feedback.replace(/\n/g, '<br>')}</p>
            <p><strong>Timestamp:</strong> ${new Date().toISOString()}</p>
            ${imageData ? `<p><strong>Screenshot:</strong></p><img src="${imageData}" style="max-width: 600px;" />` : ''}
          `,
          type: 'feedback',
          attachment: imageData ? {
            filename: feedbackImage.name,
            content: imageData,
            type: feedbackImage.type
          } : null,
          data: { 
            userEmail: user?.email, 
            feedback: feedback,
            hasImage: !!feedbackImage
          }
        }
      })

      if (error) throw error

      // Send confirmation email to user
      await supabase.functions.invoke('send-email', {
        body: {
          to: user?.email,
          subject: 'Feedback Received - Targett Support',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #9333ea;">Feedback Received</h2>
              <p>Hi ${user?.user_metadata?.full_name || 'there'},</p>
              <p>Thank you for your valuable feedback! We appreciate you taking the time to help us improve Targett.</p>
              <div style="background: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <h3 style="margin: 0 0 10px 0;">Your Feedback:</h3>
                <p style="margin: 0;">${feedback.replace(/\n/g, '<br>')}</p>
              </div>
              <p>Your input helps us make Targett better for everyone.</p>
              <p>Best regards,<br>Targett Support Team</p>
            </div>
          `,
          type: 'feedback-confirmation'
        }
      })

      toast.success('Feedback submitted successfully! 💬 Thank you for helping us improve.')
      setFeedback('')
      setFeedbackImage(null)
    } catch (error: any) {
      toast.error('Failed to submit feedback: ' + error.message)
    } finally {
      setSubmittingFeedback(false)
    }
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

  const handleImageUpload = (file: File, type: 'bug' | 'feedback') => {
    if (file.size > 5 * 1024 * 1024) { // 5MB limit
      toast.error('Image size must be less than 5MB')
      return
    }

    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file')
      return
    }

    if (type === 'bug') {
      setBugImage(file)
    } else {
      setFeedbackImage(file)
    }
  }

  // Currency conversion rates (mock - in real app, fetch from API)
  const conversionRates: { [key: string]: number } = {
    'NGN': 1,
    'USD': 0.00066, // 1 NGN = 0.00066 USD
    'EUR': 0.00061,
    'GBP': 0.00051,
    'CAD': 0.00095,
    'AUD': 0.00095,
    'JPY': 0.0065,
    'CNY': 0.0048
  }

  const handleCurrencyChange = (newCurrency: string) => {
    onCurrencyChange(newCurrency)
    toast.success(`Currency changed to ${currencies.find(c => c.code === newCurrency)?.name}. All amounts will be converted automatically.`)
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
                <X className="h-4 w-4 sm:h-5 sm:w-5" />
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
                        onClick={() => handleCurrencyChange(curr.code)}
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
                            {currency !== curr.code && (
                              <div className="text-xs text-gray-500 mt-1">
                                1 {currency} = {(conversionRates[curr.code] / conversionRates[currency]).toFixed(4)} {curr.code}
                              </div>
                            )}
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
                    Exchange rates are updated daily. All amounts in your trips will be automatically converted to the selected currency.
                  </p>
                </div>
              </div>
            )}

            {activeTab === 'accounts' && (
              <div className="space-y-4 sm:space-y-6">
                <div>
                  <h3 className="text-base sm:text-lg font-semibold mb-4">Connected Bank Accounts</h3>
                  <p className="text-gray-600 mb-4 text-sm sm:text-base">
                    Manage your connected bank accounts for seamless savings transfers.
                  </p>
                  
                  <div className="space-y-4">
                    {/* Connected Accounts List */}
                    <div className="bg-white border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center">
                            <span className="text-white font-bold text-sm">K</span>
                          </div>
                          <div>
                            <h4 className="font-medium text-gray-900">Kuda Bank</h4>
                            <p className="text-sm text-gray-600">••••••••••1234</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-green-600 bg-green-100 px-2 py-1 rounded-full">Connected</span>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-red-600 border-red-300 hover:bg-red-50"
                          >
                            Disconnect
                          </Button>
                        </div>
                      </div>
                      <div className="text-sm text-gray-600">
                        <p>Last sync: 2 minutes ago</p>
                        <p>Auto-save enabled: Yes</p>
                      </div>
                    </div>
                    
                    {/* Add New Account */}
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
                      <CreditCard className="h-8 w-8 text-gray-400 mx-auto mb-3" />
                      <h4 className="font-medium text-gray-900 mb-2">Connect Another Bank Account</h4>
                      <p className="text-sm text-gray-600 mb-4">
                        Add more bank accounts for flexible savings options
                      </p>
                      <Button className="bg-purple-600 hover:bg-purple-700">
                        + Add Bank Account
                      </Button>
                    </div>
                  </div>
                </div>
                
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <h4 className="font-medium text-blue-900 mb-2 flex items-center gap-2">
                    <Shield className="h-4 w-4" />
                    Security & Privacy
                  </h4>
                  <ul className="text-sm text-blue-800 space-y-1">
                    <li>• Bank-level encryption for all transactions</li>
                    <li>• Read-only access to account balances</li>
                    <li>• No storage of sensitive banking credentials</li>
                    <li>• Disconnect accounts anytime</li>
                  </ul>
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
                          onClick={() => handleNotificationToggle(notification.key)}
                          className={`relative inline-flex h-5 w-9 sm:h-6 sm:w-11 items-center rounded-full transition-colors ${
                            notifications[notification.key]
                              ? 'bg-purple-600'
                              : 'bg-gray-300'
                          }`}
                        >
                          <span
                            className={`inline-block h-3 w-3 sm:h-4 sm:w-4 transform rounded-full bg-white transition-transform ${
                              notifications[notification.key]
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
                  
                  {/* Change Password */}
                  <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                    <h4 className="font-medium text-gray-900 mb-3">Change Password</h4>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          New Password
                        </label>
                        <input
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                          placeholder="Enter new password"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Confirm Password
                        </label>
                        <input
                          type="password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                          placeholder="Confirm new password"
                        />
                      </div>
                      <Button
                        onClick={handleChangePassword}
                        isLoading={changingPassword}
                        disabled={!newPassword || !confirmPassword}
                        className="bg-purple-600 hover:bg-purple-700"
                      >
                        Change Password
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-3 sm:space-y-4">
                    <Button variant="outline" className="w-full justify-start text-sm">
                      <CreditCard className="h-3 w-3 sm:h-4 sm:w-4 mr-2" />
                      Manage Connected Accounts
                    </Button>
                    
                    <div className="bg-blue-50 p-3 sm:p-4 rounded-lg border border-blue-200">
                      <h4 className="font-medium text-blue-900 mb-2 text-sm sm:text-base">💡 Connected Accounts</h4>
                      <p className="text-xs sm:text-sm text-blue-800 mb-3">
                        Connect your bank accounts for seamless savings transfers and automatic funding.
                      </p>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between p-2 bg-white rounded border">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 bg-green-500 rounded flex items-center justify-center">
                              <span className="text-white text-xs font-bold">K</span>
                            </div>
                            <span className="text-sm font-medium">Kuda Bank</span>
                          </div>
                          <span className="text-xs text-green-600 bg-green-100 px-2 py-1 rounded">Connected</span>
                        </div>
                        <button className="w-full p-2 border-2 border-dashed border-gray-300 rounded text-sm text-gray-500 hover:border-gray-400 transition-colors">
                          + Add Another Bank Account
                        </button>
                      </div>
                    </div>
                    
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
                      className="border-red-300 text-red-700 hover:bg-red-50 text-sm bg-red-50"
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
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Upload Screenshot (optional)
                      </label>
                      <div className="flex items-center gap-3">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => e.target.files?.[0] && handleImageUpload(e.target.files[0], 'bug')}
                          className="hidden"
                          id="bug-image-upload"
                        />
                        <label
                          htmlFor="bug-image-upload"
                          className="flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50"
                        >
                          <Upload className="h-4 w-4" />
                          Choose Image
                        </label>
                        {bugImage && (
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-green-600">{bugImage.name}</span>
                            <button
                              onClick={() => setBugImage(null)}
                              className="text-red-500 hover:text-red-700"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <Button 
                      onClick={handleBugReport} 
                      isLoading={submittingBug}
                      className="flex items-center gap-2 text-sm"
                    >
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
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Upload Screenshot (optional)
                      </label>
                      <div className="flex items-center gap-3">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => e.target.files?.[0] && handleImageUpload(e.target.files[0], 'feedback')}
                          className="hidden"
                          id="feedback-image-upload"
                        />
                        <label
                          htmlFor="feedback-image-upload"
                          className="flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50"
                        >
                          <Upload className="h-4 w-4" />
                          Choose Image
                        </label>
                        {feedbackImage && (
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-green-600">{feedbackImage.name}</span>
                            <button
                              onClick={() => setFeedbackImage(null)}
                              className="text-red-500 hover:text-red-700"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <Button 
                      onClick={handleFeedback} 
                      isLoading={submittingFeedback}
                      className="flex items-center gap-2 text-sm"
                    >
                      <Send className="h-3 w-3 sm:h-4 sm:w-4" />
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

          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}