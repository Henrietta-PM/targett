import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface EmailRequest {
  to: string
  subject: string
  html: string
  data: {
    userEmail: string
    userName: string
    tripTitle: string
    destination: string
    targetAmount: number
    travelDate: string | null
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { to, subject, html }: EmailRequest = await req.json()

    // In a real implementation, you would use a service like:
    // - Resend (recommended for Supabase)
    // - SendGrid
    // - Mailgun
    // - Amazon SES

    // Example with Resend:
    /*
    const resend = new Resend(Deno.env.get('RESEND_API_KEY'))
    
    const { data, error } = await resend.emails.send({
      from: 'Targett <noreply@targett.app>',
      to: [to],
      subject: subject,
      html: html,
    })

    if (error) {
      throw error
    }
    */

    // For demo purposes, we'll just log the email
    console.log('Email would be sent to:', to)
    console.log('Subject:', subject)
    console.log('HTML content length:', html.length)

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Email sent successfully',
        // In real implementation: messageId: data.id 
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    )
  } catch (error) {
    console.error('Error sending email:', error)
    
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message 
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      },
    )
  }
})