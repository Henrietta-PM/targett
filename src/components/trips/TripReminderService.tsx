import { supabase } from '../../lib/supabase'
import { EmailNotificationService } from './EmailNotificationService'

interface TripReminderData {
  tripId: string
  userId: string
  userEmail: string
  userName: string
  tripTitle: string
  destination: string
  targetAmount: number
  currentAmount: number
  travelDate: string
}

export class TripReminderService {
  // Check for trips that need reminders and send them
  static async checkAndSendReminders() {
    try {
      console.log('Checking for trip reminders...')
      
      // Get all active trips with upcoming travel dates
      const { data: trips, error } = await supabase
        .from('goals')
        .select(`
          *,
          profiles!inner(email, full_name)
        `)
        .eq('status', 'active')
        .not('target_date', 'is', null)
        .gte('target_date', new Date().toISOString().split('T')[0])

      if (error) {
        console.error('Error fetching trips for reminders:', error)
        return
      }

      if (!trips || trips.length === 0) {
        console.log('No trips found for reminders')
        return
      }

      const today = new Date()
      const remindersToSend: TripReminderData[] = []

      for (const trip of trips) {
        const travelDate = new Date(trip.target_date!)
        const daysUntil = Math.ceil((travelDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
        
        // Check if we should send a reminder
        const shouldSendReminder = this.shouldSendReminder(daysUntil, trip.current_amount, trip.target_amount)
        
        if (shouldSendReminder) {
          const profile = (trip as any).profiles
          remindersToSend.push({
            tripId: trip.id,
            userId: trip.user_id,
            userEmail: profile.email,
            userName: profile.full_name || 'Traveler',
            tripTitle: trip.title,
            destination: trip.category,
            targetAmount: trip.target_amount,
            currentAmount: trip.current_amount,
            travelDate: trip.target_date!
          })
        }
      }

      // Send reminders
      for (const reminder of remindersToSend) {
        await this.sendTripReminder(reminder)
      }

      console.log(`Sent ${remindersToSend.length} trip reminders`)
    } catch (error) {
      console.error('Error in trip reminder service:', error)
    }
  }

  private static shouldSendReminder(daysUntil: number, currentAmount: number, targetAmount: number): boolean {
    const progress = (currentAmount / targetAmount) * 100
    const isUnderfunded = progress < 100

    // Send reminders at specific intervals, especially if underfunded
    const reminderDays = [30, 14, 7, 3, 1, 0] // 1 month, 2 weeks, 1 week, 3 days, 1 day, day of travel
    
    if (reminderDays.includes(daysUntil)) {
      // Always send reminder on these days if underfunded
      if (isUnderfunded) {
        return true
      }
      
      // Send reminder on final days even if funded (for preparation)
      if (daysUntil <= 7) {
        return true
      }
    }

    return false
  }

  private static async sendTripReminder(reminder: TripReminderData) {
    try {
      const today = new Date()
      const travelDate = new Date(reminder.travelDate)
      const daysUntil = Math.ceil((travelDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))

      // Check if we already sent a reminder for this trip today
      const reminderKey = `reminder-${reminder.tripId}-${today.toISOString().split('T')[0]}`
      const alreadySent = localStorage.getItem(reminderKey)
      
      if (alreadySent) {
        console.log(`Reminder already sent for trip ${reminder.tripId} today`)
        return
      }

      await EmailNotificationService.sendTripReminderEmail(
        reminder.userEmail,
        reminder.userName,
        reminder.tripTitle,
        reminder.destination,
        daysUntil,
        reminder.currentAmount,
        reminder.targetAmount,
        reminder.travelDate
      )

      // Mark as sent
      localStorage.setItem(reminderKey, 'true')
      console.log(`Trip reminder sent for ${reminder.tripTitle} (${daysUntil} days until travel)`)
    } catch (error) {
      console.error('Failed to send trip reminder:', error)
    }
  }

  // Initialize reminder checking (call this when app starts)
  static initializeReminderService() {
    // Check for reminders every hour
    const checkInterval = 60 * 60 * 1000 // 1 hour
    
    // Initial check
    this.checkAndSendReminders()
    
    // Set up recurring checks
    setInterval(() => {
      this.checkAndSendReminders()
    }, checkInterval)
    
    console.log('Trip reminder service initialized')
  }
}