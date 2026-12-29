import { createHash, timingSafeEqual } from "node:crypto";
import { saveNotification } from "@/lib/data/notifications";

/**
 * Receives one notification from the phone (MacroDroid), stores it raw and
 * turns it into a transaction when it can. Answers 201 when it did, 202 when
 * it only stored it (format, wallet or category not recognised).
 * Header: `Authorization: Bearer <NOTIFICATION_TOKEN>`.
 * Body, plain text: app name on line 1, title on line 2, then the text.
 * Not JSON: a quote or line break in a notification would make it invalid.
 */
export async function POST(request: Request) {
  if (!isAuthorized(request.headers.get("authorization"))) {
    return new Response("Unauthorized", { status: 401 });
  }

  const [app, title = "", ...rest] = (await request.text()).split(/\r?\n/);
  const body = rest.join("\n");
  if (!app.trim() || !(title.trim() || body.trim())) {
    return new Response("Expected app, title and text on separate lines", {
      status: 400,
    });
  }

  const converted = await saveNotification({
    app: app.trim(),
    title: title.trim(),
    body,
  });
  return new Response(null, { status: converted ? 201 : 202 });
}

/** Whether the header carries the token; always false if none is configured. */
function isAuthorized(header: string | null) {
  const token = process.env.NOTIFICATION_TOKEN;
  if (!token || !header) return false;
  // Hashing gives both sides the equal length timingSafeEqual requires.
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(header), hash(`Bearer ${token}`));
}
