export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return res.status(500).json({ error: "Server database configuration is missing." });
  }

  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const company = String(body.company_name || "").trim();
    const location = String(body.location || "").trim();
    const phone = String(body.mobile || "").replace(/\s+/g, "");
    const breakfast = Number(body.breakfast || 0);
    const lunch = Number(body.lunch || 0);
    const dinner = Number(body.dinner || 0);

    if (!company || !location || !/^\+?[0-9]{10,15}$/.test(phone)) {
      return res.status(400).json({ error: "Enter a valid company name, location and contact number." });
    }
    if (![breakfast, lunch, dinner].every(n => Number.isInteger(n) && n >= 0) ||
        breakfast + lunch + dinner === 0) {
      return res.status(400).json({ error: "Enter valid meal quantities; at least one meal is required." });
    }

    const base = supabaseUrl.replace(/\/$/, "");
    const headers = {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json"
    };
    async function request(path, options = {}) {
      const response = await fetch(`${base}/rest/v1/${path}`, {
        ...options,
        headers: { ...headers, ...(options.headers || {}) }
      });
      const raw = await response.text();
      let data;
      try { data = raw ? JSON.parse(raw) : null; }
      catch { throw new Error("Database returned a non-JSON response."); }
      if (!response.ok) throw new Error(data?.message || data?.hint || data?.error || "Database request failed.");
      return data;
    }

    const customers = await request(
      `customers?select=id&contact_number=eq.${encodeURIComponent(phone)}&limit=1`
    );
    let customerId = customers?.[0]?.id;
    if (customerId) {
      await request(`customers?id=eq.${encodeURIComponent(customerId)}`, {
        method: "PATCH",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ company_name: company, location, contact_number: phone })
      });
    } else {
      const created = await request("customers?select=id", {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({ company_name: company, location, contact_number: phone })
      });
      customerId = created?.[0]?.id;
    }
    if (!customerId) throw new Error("Could not create or find the customer.");

    const priceRows = await request("meal_prices?select=meal_type,unit_price");
    const prices = {};
    for (const row of priceRows || []) {
      prices[String(row.meal_type || "").toLowerCase()] = Number(row.unit_price) || 0;
    }
    const breakfastRate = prices.breakfast || 0;
    const lunchRate = prices.lunch || 0;
    const dinnerRate = prices.dinner || 0;
    const total = breakfast * breakfastRate + lunch * lunchRate + dinner * dinnerRate;

    const inserted = await request("orders?select=id", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        customer_id: customerId,
        order_date: new Date().toISOString().slice(0, 10),
        breakfast_qty: breakfast,
        lunch_qty: lunch,
        dinner_qty: dinner,
        breakfast_rate: breakfastRate,
        lunch_rate: lunchRate,
        dinner_rate: dinnerRate,
        total_amount: total,
        status: "Pending",
        payment_status: "pending",
        notes: "Public website food enquiry"
      })
    });

    const orderId = inserted?.[0]?.id;
    return res.status(201).json({
      success: true,
      order_number: orderId ? String(orderId).slice(0, 8).toUpperCase() : "RECEIVED",
      order_id: orderId
    });
  } catch (error) {
    return res.status(500).json({ error: error.message || "Order submission failed." });
  }
}