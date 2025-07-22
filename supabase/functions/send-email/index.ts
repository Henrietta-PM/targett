import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

interface EmailRequest {
  to: string
  subject: string
  html: string
  type: 'trip-completion' | 'welcome' | 'milestone' | 'support'
  data?: any
}

// Retry function with exponential backoff
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000
): Promise<T> {
  let lastError: Error
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error as Error
      
      // If it's the last attempt, throw the error
      if (attempt === maxRetries) {
        throw lastError
      }
      
      // Calculate delay with exponential backoff
      const delay = baseDelay * Math.pow(2, attempt)
      console.log(`Attempt ${attempt + 1} failed, retrying in ${delay}ms...`)
      
      // Wait before retrying
      await new Promise(resolve => setTimeout(resolve, delay))
    }
  }
  
  throw lastError!
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { to, subject, html, type, attachment, data }: EmailRequest = await req.json()

    // Get Resend API key from Supabase secrets
    const RESEND_KEY = Deno.env.get('RESEND_KEY')
    
    if (!RESEND_KEY) {
      console.error('RESEND_KEY not found in Supabase secrets. Please set it using: supabase secrets set RESEND_KEY=your_key_here')
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Email service not configured. Please contact support.',
          code: 'MISSING_API_KEY',
          instructions: 'Admin: Set RESEND_KEY using: supabase secrets set RESEND_KEY=your_key_here'
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 503,
        },
      )
    }

    // Function to send email with Resend API
    const sendEmail = async () => {
      const emailBody: any = {
        from: 'Targett <hello@targett.app>',
        to: [to],
        subject: subject,
        html: html,
      }
      
      // Add attachment if provided
      if (attachment) {
        try {
          const base64Content = attachment.content.includes(',') 
            ? attachment.content.split(',')[1] 
            : attachment.content
          
          emailBody.attachments = [{
            filename: attachment.filename,
            content: base64Content,
            type: attachment.type
          }]
          
          console.log('Attachment added to email:', {
            filename: attachment.filename,
            type: attachment.type,
            contentLength: base64Content.length
          })
        } catch (error) {
          console.error('Error processing attachment:', error)
          // Continue without attachment if there's an error
        }
      }
      
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${RESEND_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(emailBody),
      })

      if (!response.ok) {
        const errorData = await response.text()
        console.error(`Resend API error (${response.status}):`, errorData)
        
        // Handle specific error codes
        if (response.status === 429) {
          throw new Error('RATE_LIMIT_EXCEEDED')
        } else if (response.status === 401) {
          throw new Error('INVALID_API_KEY')
        } else if (response.status === 422) {
          throw new Error('INVALID_EMAIL_DATA')
        } else {
          throw new Error(`RESEND_API_ERROR_${response.status}`)
        }
      }

      return await response.json()
    }

    // Attempt to send email with retry logic
    const result = await retryWithBackoff(sendEmail, 3, 1000)

    console.log(`Email sent successfully: ${type} to ${to}`)

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Email sent successfully',
        id: result.id,
        type
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    )

  } catch (error) {
    console.error('Error sending email:', error)
    
    let errorMessage = 'Failed to send email'
    let errorCode = 'UNKNOWN_ERROR'
    let statusCode = 500

    // Handle specific error types
    if (error.message === 'RATE_LIMIT_EXCEEDED') {
      errorMessage = 'Email service rate limit exceeded. Please try again later.'
      errorCode = 'RATE_LIMIT_EXCEEDED'
      statusCode = 429
    } else if (error.message === 'INVALID_API_KEY') {
      errorMessage = 'Email service authentication failed'
      errorCode = 'INVALID_API_KEY'
      statusCode = 401
    } else if (error.message === 'INVALID_EMAIL_DATA') {
      errorMessage = 'Invalid email data provided'
      errorCode = 'INVALID_EMAIL_DATA'
      statusCode = 422
    } else if (error.message.startsWith('RESEND_API_ERROR_')) {
      errorMessage = 'Email service temporarily unavailable'
      errorCode = 'SERVICE_UNAVAILABLE'
      statusCode = 503
    }
    
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: errorMessage,
        code: errorCode,
        details: error.message
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: statusCode,
      },
    )
  }
})