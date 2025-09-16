// Client-side service to trigger a cloud function that sends emails.
// In production, call a Firebase callable function or an API endpoint that uses SENDGRID_API_KEY.

export async function triggerSendEmail(registration) {
  // Example: POST to /functions/sendEmail with registration details
  const resp = await fetch('/.netlify/functions/sendEmail', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(registration),
  });
  return resp.ok;
}
