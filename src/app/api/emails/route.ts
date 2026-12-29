import { enrichFromEmail } from "@/lib/data/emails";
import { isAuthorized } from "@/lib/isAuthorized";

/**
 * Receives one BCA transaction email from the Gmail Apps Script
 * (`scripts/forwardEmails.gs`) and adds its details to the matching
 * transaction. Answers 200 when it did, 422 when it couldn't (unknown layout
 * or no matching transaction); nothing is stored then.
 * Header: `Authorization: Bearer <NOTIFICATION_TOKEN>`. Body: the email's plain text.
 */
export async function POST(request: Request) {
  if (!isAuthorized(request.headers.get("authorization"))) {
    return new Response("Unauthorized", { status: 401 });
  }

  const body = await request.text();
  if (!body.trim()) {
    return new Response("Expected the email's text", { status: 400 });
  }

  const enriched = await enrichFromEmail(body);
  return new Response(null, { status: enriched ? 200 : 422 });
}
