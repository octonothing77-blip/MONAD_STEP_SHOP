// Supabase Edge Function: QPay invoice uusgeh, tuluv shalgah, callback huleen avah
// Deploy: supabase functions deploy qpay --no-verify-jwt
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const QPAY = Deno.env.get("QPAY_BASE_URL") ?? "https://merchant.qpay.mn/v2"; // sandbox: https://merchant-sandbox.qpay.mn/v2
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

async function token(): Promise<string> {
  const basic = btoa(`${Deno.env.get("QPAY_USERNAME")}:${Deno.env.get("QPAY_PASSWORD")}`);
  const r = await fetch(`${QPAY}/auth/token`, { method: "POST", headers: { Authorization: `Basic ${basic}` } });
  const d = await r.json();
  if (!d.access_token) throw new Error("QPay auth failed");
  return d.access_token;
}

async function checkPaid(order: any): Promise<boolean> {
  if (order.status !== "pending") return order.status !== "cancelled";
  if (!order.qpay_invoice_id) return false;
  const t = await token();
  const r = await fetch(`${QPAY}/payment/check`, {
    method: "POST",
    headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json" },
    body: JSON.stringify({ object_type: "INVOICE", object_id: order.qpay_invoice_id, offset: { page_number: 1, page_limit: 100 } }),
  });
  const d = await r.json();
  const paid = Number(d.paid_amount ?? 0) >= Number(order.total);
  if (paid) {
    await db.from("orders").update({ status: "paid", paid_at: new Date().toISOString() })
      .eq("id", order.id).eq("status", "pending");
  }
  return paid;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const url = new URL(req.url);

    // QPay callback (GET ?callback=1&order_id=...) - tuluvuiig QPay-ees dahin batalgaajuulna
    if (req.method === "GET" && url.searchParams.get("callback")) {
      const { data: order } = await db.from("orders").select("*").eq("id", url.searchParams.get("order_id")).maybeSingle();
      if (order) await checkPaid(order);
      return json({ ok: true });
    }

    const { action, order_id } = await req.json();
    const { data: order } = await db.from("orders").select("*").eq("id", order_id).maybeSingle();
    if (!order) return json({ error: "Захиалга олдсонгүй" }, 404);

    if (action === "invoice") {
      if (order.status !== "pending") return json({ error: "Захиалга төлөгдөх боломжгүй" }, 400);
      const t = await token();
      const callback = `${Deno.env.get("SUPABASE_URL")}/functions/v1/qpay?callback=1&order_id=${order.id}`;
      const r = await fetch(`${QPAY}/invoice`, {
        method: "POST",
        headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          invoice_code: Deno.env.get("QPAY_INVOICE_CODE"),
          sender_invoice_no: String(order.order_no),
          invoice_receiver_code: order.phone,
          invoice_description: `Monad Shop zahialga #${order.order_no}`,
          amount: Number(order.total),
          callback_url: callback,
        }),
      });
      const d = await r.json();
      if (!d.invoice_id) return json({ error: "QPay invoice үүсгэж чадсангүй", detail: d }, 502);
      await db.from("orders").update({ qpay_invoice_id: d.invoice_id }).eq("id", order.id);
      return json({ invoice_id: d.invoice_id, qr_image: d.qr_image, qr_text: d.qr_text, urls: d.urls });
    }

    if (action === "check") return json({ paid: await checkPaid(order) });
    return json({ error: "Unknown action" }, 400);
  } catch (e) {
    return json({ error: String((e as Error).message ?? e) }, 500);
  }
});
