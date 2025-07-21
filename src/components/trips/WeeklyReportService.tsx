import { supabase } from '../../lib/supabase'
import { EmailNotificationService } from './EmailNotificationService'

interface WeeklyReportData {
  userId: string
  userEmail: string
  userName: string
  totalSaved: number
  totalTarget: number
  activeTrips: number
  completedTrips: number
  weeklyProgress: number
  trips: Array<{
    title: string
    destination: string
    progress: number
    currentAmount: number
    targetAmount: number
  }>
}

export class WeeklyReportService {
  // Send weekly reports to users who have opted in
  static async sendWeeklyReports() {
    try {
      console.log('Generating weekly reports...')
      
      // Get all users who have weekly reports enabled
      const usersWithReports = this.getUsersWithWeeklyReports()
      
      if (usersWithReports.length === 0) {
        console.log('No users have weekly reports enabled')
        return
      }

      for (const userId of usersWithReports) {
        await this.generateAndSendWeeklyReport(userId)
      }

      console.log(`Sent weekly reports to ${usersWithReports.length} users`)
    } catch (error) {
      console.error('Error sending weekly reports:', error)
    }
  }

  private static getUsersWithWeeklyReports(): string[] {
    // Get users who have enabled weekly reports from localStorage
    // In a real app, this would be stored in the database
    const users: string[] = []
    
    try {
      // Check localStorage for users with weekly reports enabled
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (key?.startsWith('notification_preferences_')) {
          const userId = key.replace('notification_preferences_', '')
          const preferences = JSON.parse(localStorage.getItem(key) || '{}')
          
          if (preferences.weeklyReports) {
            users.push(userId)
          }
        }
      }
    } catch (error) {
      console.error('Error getting users with weekly reports:', error)
    }
    
    return users
  }

  private static async generateAndSendWeeklyReport(userId: string) {
    try {
      // Get user profile
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('email, full_name')
        .eq('id', userId)
        .single()

      if (profileError || !profile) {
        console.error('Error fetching user profile:', profileError)
        return
      }

      // Get user's trips
      const { data: trips, error: tripsError } = await supabase
        .from('goals')
        .select('*')
        .eq('user_id', userId)

      if (tripsError) {
        console.error('Error fetching user trips:', tripsError)
        return
      }

      // Calculate weekly data
      const weeklyData = this.calculateWeeklyData(trips || [])
      
      const reportData: WeeklyReportData = {
        userId,
        userEmail: profile.email,
        userName: profile.full_name || 'Traveler',
        ...weeklyData
      }

      // Check if we already sent a report this week
      const weekKey = this.getWeekKey()
      const reportKey = `weekly-report-${userId}-${weekKey}`
      const alreadySent = localStorage.getItem(reportKey)
      
      if (alreadySent) {
        console.log(`Weekly report already sent to ${profile.email} this week`)
        return
      }

      // Send the report
      await EmailNotificationService.sendWeeklyReport(
        reportData.userEmail,
        reportData.userName,
        reportData
      )

      // Mark as sent
      localStorage.setItem(reportKey, 'true')
      console.log(`Weekly report sent to ${profile.email}`)
    } catch (error) {
      console.error('Error generating weekly report:', error)
    }
  }

  private static calculateWeeklyData(trips: any[]) {
    const totalSaved = trips.reduce((sum, trip) => sum + trip.current_amount, 0)
    const totalTarget = trips.reduce((sum, trip) => sum + trip.target_amount, 0)
    const activeTrips = trips.filter(trip => trip.status === 'active').length
    const completedTrips = trips.filter(trip => trip.current_amount >= trip.target_amount).length
    
    // Calculate weekly progress (mock - in real app, track actual weekly changes)
    const weeklyProgress = Math.floor(Math.random() * 20000) + 5000 // Mock weekly savings
    
    const tripSummaries = trips.map(trip => ({
      title: trip.title,
      destination: trip.category,
      progress: Math.round((trip.current_amount / trip.target_amount) * 100),
      currentAmount: trip.current_amount,
      targetAmount: trip.target_amount
    }))

    return {
      totalSaved,
      totalTarget,
      activeTrips,
      completedTrips,
      weeklyProgress,
      trips: tripSummaries
    }
  }

  private static getWeekKey(): string {
    const now = new Date()
    const year = now.getFullYear()
    const week = this.getWeekNumber(now)
    return `${year}-W${week}`
  }

  private static getWeekNumber(date: Date): number {
    const firstDayOfYear = new Date(date.getFullYear(), 0, 1)
    const pastDaysOfYear = (date.getTime() - firstDayOfYear.getTime()) / 86400000
    return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7)
  }

  // Initialize weekly report service (call this when app starts)
  static initializeWeeklyReportService() {
    // Send reports every Sunday at 9 AM
    const now = new Date()
    const nextSunday = new Date()
    nextSunday.setDate(now.getDate() + (7 - now.getDay()))
    nextSunday.setHours(9, 0, 0, 0)
    
    const timeUntilNextSunday = nextSunday.getTime() - now.getTime()
    
    // Set initial timeout
    setTimeout(() => {
      this.sendWeeklyReports()
      
      // Then repeat every week
      setInterval(() => {
        this.sendWeeklyReports()
      }, 7 * 24 * 60 * 60 * 1000) // Every 7 days
    }, timeUntilNextSunday)
    
    console.log('Weekly report service initialized')
  }
}