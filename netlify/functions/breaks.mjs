import { getStore } from "@netlify/blobs";

export default async (req) => {
  const store = getStore("shift-schedule");
  if (req.method === "POST") {
    const body = await req.json();
    await store.setJSON("breaks", body.breaks || []);
    return new Response(JSON.stringify({ ok: true }), {
      headers: { "Content-Type": "application/json" }
    });
  }
  const breaks = (await store.get("breaks", { type: "json" })) || [];
  return new Response(JSON.stringify({ breaks }), {
    headers: { "Content-Type": "application/json" }
  });
};
