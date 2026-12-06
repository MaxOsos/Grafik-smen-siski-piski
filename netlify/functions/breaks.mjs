import { getStore } from "@netlify/blobs";

export default async (req) => {
  const store = getStore({ name: "shift-schedule", consistency: "strong" });
  const headers = {
    "Content-Type": "application/json",
    "Cache-Control": "no-store, no-cache, must-revalidate"
  };

  if (req.method === "POST") {
    const body = await req.json();
    await store.setJSON("breaks", body.breaks || []);
    return new Response(JSON.stringify({ ok: true, breaks: body.breaks || [] }), { headers });
  }

  const breaks = (await store.get("breaks", { type: "json" })) || [];
  return new Response(JSON.stringify({ breaks }), { headers });
};
