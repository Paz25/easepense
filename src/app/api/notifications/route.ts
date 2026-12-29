import { saveNotification } from "@/lib/data/notifications";
import { isAuthorized } from "@/lib/isAuthorized";

/**
 * Receives one notification from the phone (MacroDroid) and turns it into a
 * transaction. Answers 201 when it did, 422 when it couldn't (format, wallet
 * or category not recognised); nothing is stored then.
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
  return new Response(null, { status: converted ? 201 : 422 });
}
