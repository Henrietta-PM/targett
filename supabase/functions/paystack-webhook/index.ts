import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const signature = req.headers.get("x-paystack-signature");
    const paystackSecretKey = Deno.env.get("PAYSTACK_TEST_KEY");

    if (!paystackSecretKey) {
      return new Response(
        JSON.stringify({ error: "Paystack key not configured" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const body = await req.text();
    
    if (signature) {
      const encoder = new TextEncoder();
      const key = await crypto.subtle.importKey(
        "raw",
        encoder.encode(paystackSecretKey),
        { name: "HMAC", hash: "SHA-512" },
        false,
        ["sign"]
      );

      const signatureBuffer = await crypto.subtle.sign(
        "HMAC",
        key,
        encoder.encode(body)
      );

      const computedSignature = Array.from(new Uint8Array(signatureBuffer))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");

      if (computedSignature !== signature) {
        return new Response(
          JSON.stringify({ error: "Invalid signature" }),
          {
            status: 401,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
    }

    const event = JSON.parse(body);

    if (event.event === "charge.success") {
      const reference = event.data.reference;
      const amount = event.data.amount / 100;
      const userId = event.data.metadata?.user_id;

      if (!userId || !reference) {
        return new Response(
          JSON.stringify({ error: "Missing required fields" }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const verifyResponse = await fetch(
        `https://api.paystack.co/transaction/verify/${reference}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${paystackSecretKey}`,
          },
        }
      );

      const verifyData = await verifyResponse.json();

      if (!verifyResponse.ok || !verifyData.status || verifyData.data.status !== "success") {
        return new Response(
          JSON.stringify({ error: "Payment verification failed" }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const supabaseClient = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
      );

      const { data: existingTransaction } = await supabaseClient
        .from("payment_transactions")
        .select("id")
        .eq("reference", reference)
        .maybeSingle();

      if (existingTransaction) {
        return new Response(
          JSON.stringify({ message: "Webhook received successfully" }),
          {
            status: 200,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const { data: wallet, error: walletError } = await supabaseClient
        .from("wallets")
        .select("id, balance")
        .eq("user_id", userId)
        .maybeSingle();

      let walletId;
      if (!wallet) {
        const { data: newWallet, error: createError } = await supabaseClient
          .from("wallets")
          .insert({ user_id: userId, balance: 0 })
          .select("id")
          .single();

        if (createError) {
          throw createError;
        }
        walletId = newWallet.id;
      } else {
        walletId = wallet.id;
      }

      const newBalance = (wallet?.balance || 0) + amount;

      await supabaseClient
        .from("wallets")
        .update({ balance: newBalance, updated_at: new Date().toISOString() })
        .eq("user_id", userId);

      await supabaseClient
        .from("payment_transactions")
        .insert({
          user_id: userId,
          wallet_id: walletId,
          amount: amount,
          reference: reference,
          status: "success",
          payment_method: event.data.channel,
          metadata: {
            currency: event.data.currency,
            paid_at: event.data.paid_at,
            event_type: event.event,
          },
        });
    }

    return new Response(
      JSON.stringify({ message: "Webhook received successfully" }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message || "Internal server error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});