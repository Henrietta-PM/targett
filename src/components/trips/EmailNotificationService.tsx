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
      // In a real implementation, this would call a Supabase Edge Function
      // that sends emails via a service like SendGrid, Mailgun, or Resend
      
      const emailContent = this.generateCompletionEmailContent(data)
      
      // Call Supabase Edge Function for email sending
      const { error } = await supabase.functions.invoke('send-trip-completion-email', {
        body: {
          to: data.userEmail,
          subject: `🎉 Your ${data.tripTitle} is fully funded!`,
          html: emailContent,
          data
        }
      })

      if (error) {
        console.error('Email sending failed:', error)
        return { success: false, error }
      }

      return { success: true }
    } catch (error) {
      console.error('Email service error:', error)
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