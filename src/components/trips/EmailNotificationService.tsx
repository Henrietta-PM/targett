import { supabase } from '../../lib/supabase'

interface EmailNotificationData {
  userEmail: string
  userName: string
  tripTitle: string
  destination: string
  targetAmount: number
  travelDate: string | null
}

export class EmailNotificationService {
  static async sendTripCompletionEmail(data: EmailNotificationData) {
    try {
      console.log('Sending trip completion email to:', data.userEmail)
      const emailContent = this.generateCompletionEmailContent(data)
      
      const { error } = await supabase.functions.invoke('send-email', {
        body: {
          to: data.userEmail,
          subject: `🎉 Your ${data.tripTitle} is fully funded!`,
          html: emailContent,
          type: 'trip-completion',
          data
        }
      })

      if (error) {
        console.error('Email sending failed:', error)
        
        // Handle specific error codes
        if (error.code === 'RATE_LIMIT_EXCEEDED') {
          console.log('Rate limit exceeded, email will be sent later')
          return { success: false, error: 'Rate limit exceeded. Email will be sent shortly.', rateLimited: true }
        }
        
        // Test if this is a demo/development environment
        if (data.userEmail.includes('test') || data.userEmail.includes('demo')) {
          console.log('Demo email would have been sent with content:', emailContent.substring(0, 200) + '...')
          return { success: true, demo: true }
        }
        
        return { success: false, error: error.error || error.message || 'Failed to send email' }
      }

      console.log('Trip completion email sent successfully')
      return { success: true }
    } catch (error) {
      console.error('Email service error:', error)
      return { success: false, error }
    }
  }

  static async sendWelcomeEmail(userEmail: string, userName: string) {
    try {
      console.log('Sending welcome email to:', userEmail)
      const emailContent = this.generateWelcomeEmailContent(userName)
      
      const { error } = await supabase.functions.invoke('send-email', {
        body: {
          to: userEmail,
          subject: 'Welcome to Targett - Start Your Travel Journey! ✈️',
          html: emailContent,
          type: 'welcome',
          data: { userEmail, userName }
        }
      })

      if (error) {
        console.error('Email sending failed:', error)
        
        // Handle specific error codes
        if (error.code === 'RATE_LIMIT_EXCEEDED') {
          console.log('Rate limit exceeded, welcome email will be sent later')
          return { success: false, error: 'Rate limit exceeded. Welcome email will be sent shortly.', rateLimited: true }
        }
        
        // Test if this is a demo/development environment
        if (userEmail.includes('test') || userEmail.includes('demo')) {
          console.log('Demo welcome email would have been sent')
          return { success: true, demo: true }
        }
        
        return { success: false, error: error.error || error.message || 'Failed to send email' }
      }

      console.log('Welcome email sent successfully')
      return { success: true }
    } catch (error) {
      console.error('Email service error:', error)
      return { success: false, error }
    }
  }

  static async sendGoalMilestoneEmail(userEmail: string, userName: string, tripTitle: string, percentage: number, currentAmount: number, targetAmount: number) {
    try {
      console.log('Sending milestone email to:', userEmail)
      const emailContent = this.generateMilestoneEmailContent(userName, tripTitle, percentage, currentAmount, targetAmount)
      
      const { error } = await supabase.functions.invoke('send-email', {
        body: {
          to: userEmail,
          subject: `🎯 ${percentage}% Complete - ${tripTitle} Progress Update`,
          html: emailContent,
          type: 'milestone',
          data: { userEmail, userName, tripTitle, percentage, currentAmount, targetAmount }
        }
      })

      if (error) {
        console.error('Milestone email sending failed:', error)
        
        // Handle specific error codes
        if (error.code === 'RATE_LIMIT_EXCEEDED') {
          console.log('Rate limit exceeded, milestone email will be sent later')
          return { success: false, error: 'Rate limit exceeded. Milestone email will be sent shortly.', rateLimited: true }
        }
        
        // Test if this is a demo/development environment
        if (userEmail.includes('test') || userEmail.includes('demo')) {
          console.log('Demo milestone email would have been sent')
          return { success: true, demo: true }
        }
        
        return { success: false, error: error.error || error.message || 'Failed to send email' }
      }

      console.log('Milestone email sent successfully')
      return { success: true }
    } catch (error) {
      console.error('Milestone email service error:', error)
      return { success: false, error }
    }
  }

  private static generateCompletionEmailContent(data: EmailNotificationData): string {
    const nextSteps = this.generateNextSteps(data.destination, data.travelDate)
    
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Trip Fully Funded!</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #9333ea, #a855f7); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
          .step { background: white; margin: 15px 0; padding: 20px; border-radius: 8px; border-left: 4px solid #9333ea; }
          .step h3 { margin: 0 0 10px 0; color: #9333ea; }
          .button { display: inline-block; background: #9333ea; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 10px 5px; }
          .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🎉 Congratulations ${data.userName}!</h1>
            <h2>Your ${data.tripTitle} is fully funded!</h2>
            <p>You've successfully saved ₦${data.targetAmount.toLocaleString()} for your trip to ${data.destination}</p>
          </div>
          
          <div class="content">
            <h2>🚀 Next Steps to Make Your Trip Happen</h2>
            <p>Now that your trip is fully funded, here's what you need to do next:</p>
            
            ${nextSteps.map((step, index) => `
              <div class="step">
                <h3>Step ${index + 1}: ${step.title}</h3>
                <p>${step.description}</p>
                <a href="${step.link}" class="button">${step.buttonText}</a>
              </div>
            `).join('')}
            
            <div style="background: #e0f2fe; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="color: #0277bd; margin: 0 0 10px 0;">💡 Pro Tips for Your Trip</h3>
              <ul style="margin: 0; padding-left: 20px;">
                <li>Book flights and accommodation ASAP for better rates</li>
                <li>Check visa requirements and processing times</li>
                <li>Get travel insurance before you travel</li>
                <li>Notify your bank about international travel</li>
                <li>Download offline maps and translation apps</li>
              </ul>
            </div>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="https://targett.app/dashboard" class="button">View Your Trip Dashboard</a>
            </div>
          </div>
          
          <div class="footer">
            <p>Happy travels from the Targett team! ✈️</p>
            <p>Need help? Reply to this email or visit our support center.</p>
          </div>
        </div>
      </body>
      </html>
    `
  }

  private static generateWelcomeEmailContent(userName: string): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Welcome to Targett!</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #9333ea, #a855f7); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
          .button { display: inline-block; background: #9333ea; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 10px 5px; }
          .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
          .feature-list { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; }
          .feature-list li { margin: 8px 0; color: #374151; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Welcome to Targett, ${userName}! ✈️</h1>
            <p>Your journey to amazing travel experiences starts here</p>
          </div>
          
          <div class="content">
            <h2>Ready to Turn Your Travel Dreams Into Reality?</h2>
            <p>With Targett, you can:</p>
            <ul class="feature-list">
              <li>🎯 Set smart savings goals for your dream destinations</li>
              <li>💰 Track your progress with automated savings plans</li>
              <li>👥 Join group trips or create your own</li>
              <li>🗺️ Get real-time budget estimates for any destination</li>
              <li>✅ Follow step-by-step travel checklists</li>
            </ul>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="https://targett.app/dashboard" class="button">Start Planning Your First Trip</a>
            </div>
          </div>
          
          <div class="footer">
            <p>Happy travels from the Targett team!</p>
            <p>Need help? Reply to this email or visit our support center.</p>
          </div>
        </div>
      </body>
      </html>
    `
  }

  private static generateMilestoneEmailContent(userName: string, tripTitle: string, percentage: number, currentAmount: number, targetAmount: number): string {
    const remaining = targetAmount - currentAmount
    
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Trip Progress Update</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #000, #333); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
          .progress-bar { background: #e5e7eb; height: 20px; border-radius: 10px; overflow: hidden; margin: 20px 0; }
          .progress-fill { background: linear-gradient(90deg, #000, #333); height: 100%; transition: width 0.3s ease; }
          .stats { display: flex; justify-content: space-between; margin: 20px 0; }
          .stat { text-align: center; }
          .button { display: inline-block; background: #000; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 10px 5px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🎯 Great Progress, ${userName}!</h1>
            <h2>Your ${tripTitle} is ${percentage}% funded!</h2>
          </div>
          
          <div class="content">
            <div class="progress-bar">
              <div class="progress-fill" style="width: ${percentage}%"></div>
            </div>
            
            <div class="stats">
              <div class="stat">
                <h3>₦${currentAmount.toLocaleString()}</h3>
                <p>Saved</p>
              </div>
              <div class="stat">
                <h3>₦${remaining.toLocaleString()}</h3>
                <p>Remaining</p>
              </div>
              <div class="stat">
                <h3>₦${targetAmount.toLocaleString()}</h3>
                <p>Target</p>
              </div>
            </div>
            
            <p>You're making excellent progress! Keep up the momentum and you'll be traveling soon.</p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="https://targett.app/dashboard" class="button">Add More Funds</a>
            </div>
          </div>
        </div>
      </body>
      </html>
    `
  }

  private static generateNextSteps(destination: string, travelDate: string | null) {
    const steps = [
      {
        title: 'Book Your Flights',
        description: `Search and book round-trip flights to ${destination}. Compare prices across multiple airlines for the best deals.`,
        link: `https://www.google.com/flights?q=${encodeURIComponent(destination)}${travelDate ? `&departure=${travelDate}` : ''}`,
        buttonText: 'Find Flights'
      },
      {
        title: 'Secure Accommodation',
        description: 'Book your hotel, Airbnb, or hostel. Consider location, amenities, and cancellation policies.',
        link: `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(destination)}${travelDate ? `&checkin=${travelDate}` : ''}`,
        buttonText: 'Book Hotels'
      },
      {
        title: 'Check Visa Requirements',
        description: 'Verify if you need a visa and start the application process. Some visas take weeks to process.',
        link: 'https://www.embassy-finder.com/',
        buttonText: 'Check Visa Info'
      },
      {
        title: 'Get Travel Insurance',
        description: 'Protect your trip investment with comprehensive travel insurance covering medical, trip cancellation, and lost luggage.',
        link: 'https://www.worldnomads.com/travel-insurance/',
        buttonText: 'Get Insurance'
      },
      {
        title: 'Plan Activities',
        description: 'Research and book must-see attractions, tours, and experiences at your destination.',
        link: `https://www.viator.com/searchResults/all?text=${encodeURIComponent(destination)}`,
        buttonText: 'Book Activities'
      }
    ]

    return steps
  }
}