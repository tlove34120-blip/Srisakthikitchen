// Vercel Cron: generate invoices for the previous calendar month.
// Required Vercel environment variables:
// SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, CRON_SECRET
export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return res.status(500).json({ error: "Missing Supabase server environment variables" });
  }

  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    "Content-Type": "application/json"
  };

  try {
    const customersResponse = await fetch(
      `${supabaseUrl}/rest/v1/customers?select=id&order=id.asc&limit=1000`,
      { headers }
    );
    if (!customersResponse.ok) {
      const detail = await customersResponse.text();
      return res.status(502).json({ error: "Could not load customers", detail });
    }

    const customers = await customersResponse.json();
    const now = new Date();
    const month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1))
      .toISOString().slice(0, 10);

    const results = [];
    for (const customer of customers) {
      const response = await fetch(
        `${supabaseUrl}/rest/v1/rpc/cron_generate_monthly_invoice`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({ p_customer_id: customer.id, p_month: month })
        }
      );
      const body = await response.text();
      results.push({
        customer_id: customer.id,
        ok: response.ok,
        result: body ? (() => { try { return JSON.parse(body); } catch { return body; } })() : null
      });
    }

    const failed = results.filter(item => !item.ok);
    return res.status(failed.length ? 207 : 200).json({
      month,
      customers_processed: customers.length,
      failed: failed.length,
      results
    });
  } catch (error) {
    return res.status(500).json({ error: "Monthly invoice cron failed", detail: error.message });
  }
}
