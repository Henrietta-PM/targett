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
    const userId = url.searchParams.get("user_id");

    if (!userId) {
      return new Response(
        JSON.stringify({ error: "user_id is required" }),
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

    const { data: wallet, error: walletError } = await supabaseClient
      .from("wallets")
      .select("id, balance, created_at, updated_at")
      .eq("user_id", userId)
      .maybeSingle();

    if (walletError) {
      throw walletError;
    }

    if (!wallet) {
      const { data: newWallet, error: createError } = await supabaseClient
        .from("wallets")
        .insert({ user_id: userId, balance: 0 })
        .select("id, balance, created_at, updated_at")
        .single();

      if (createError) {
        throw createError;
      }

      return new Response(
        JSON.stringify({
          wallet: newWallet,
          transactions: [],
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const { data: transactions, error: transactionsError } = await supabaseClient
      .from("payment_transactions")
      .select("id, amount, reference, status, payment_method, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50);

    if (transactionsError) {
      throw transactionsError;
    }

    return new Response(
      JSON.stringify({
        wallet,
        transactions: transactions || [],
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