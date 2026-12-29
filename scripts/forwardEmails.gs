/**
 * Google Apps Script (script.google.com), not part of the Next.js build.
 * Sends each new BCA transaction email to POST /api/emails.
 *
 * Setup: Project Settings → Script properties:
 *   ENDPOINT = https://<your-app>/api/emails
 *   TOKEN    = the NOTIFICATION_TOKEN value
 * Triggers → Add trigger → forwardEmails, time-driven, every 5 minutes.
 *
 * Progress is a timestamp (LAST), not a Gmail label: labels belong to whole
 * threads, and Gmail groups BCA emails with the same subject into one thread.
 */
const QUERY = 'from:bca.co.id "Transaction Date"';

function forwardEmails() {
  const props = PropertiesService.getScriptProperties();
  // First run: start from a day ago instead of the whole mailbox.
  let last = Number(props.getProperty("LAST")) || Date.now() - 24 * 60 * 60 * 1000;

  const messages = GmailApp.search(`${QUERY} after:${Math.floor(last / 1000)}`)
    .flatMap((thread) => thread.getMessages())
    .filter((message) => message.getDate().getTime() > last)
    .sort((a, b) => a.getDate() - b.getDate());
  // Shown under Executions: proof the run worked even when there was nothing new.
  console.log(`${messages.length} new BCA email(s)`);

  for (const message of messages) {
    const response = UrlFetchApp.fetch(props.getProperty("ENDPOINT"), {
      method: "post",
      contentType: "text/plain",
      payload: message.getPlainBody(),
      headers: { Authorization: `Bearer ${props.getProperty("TOKEN")}` },
      muteHttpExceptions: true,
    });
    // 200 enriched, 422 not usable: both are done. A wrong token or a server
    // error: stop and retry from this email on the next run.
    const code = response.getResponseCode();
    console.log(`${message.getDate()} → ${code}`);
    if (code === 401 || code >= 500) break;
    last = message.getDate().getTime();
    props.setProperty("LAST", String(last));
  }
}
