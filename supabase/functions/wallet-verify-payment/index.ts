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
    const url = new URL(req.url);
    const reference = url.searchParams.get("reference");

    if (!reference) {
      return new Response(
        JSON.stringify({ error: "Payment reference is required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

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

    if (!verifyResponse.ok || !verifyData.status) {
      return new Response(
        JSON.stringify({ error: "Payment verification failed", details: verifyData }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const paymentData = verifyData.data;

    if (paymentData.status !== "success") {
      return new Response(
        JSON.stringify({ error: "Payment was not successful", status: paymentData.status }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const userId = paymentData.metadata?.user_id;
    const amountInNaira = paymentData.amount / 100;

    if (!userId) {
      return new Response(
        JSON.stringify({ error: "User ID not found in payment metadata" }),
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
        JSON.stringify({ 
          message: "Transaction already processed",
          status: "success"
        }),
        {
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

    const newBalance = (wallet?.balance || 0) + amountInNaira;

    const { error: updateError } = await supabaseClient
      .from("wallets")
      .update({ balance: newBalance, updated_at: new Date().toISOString() })
      .eq("user_id", userId);

    if (updateError) {
      throw updateError;
    }

    const { error: transactionError } = await supabaseClient
      .from("payment_transactions")
      .insert({
        user_id: userId,
        wallet_id: walletId,
        amount: amountInNaira,
        reference: reference,
        status: "success",
        payment_method: paymentData.channel,
        metadata: {
          currency: paymentData.currency,
          paid_at: paymentData.paid_at,
          transaction_date: paymentData.transaction_date,
        },
      });

    if (transactionError) {
      throw transactionError;
    }

    return new Response(
      JSON.stringify({
        message: "Payment verified and wallet updated successfully",
        status: "success",
        amount: amountInNaira,
        new_balance: newBalance,
      }),
      {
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