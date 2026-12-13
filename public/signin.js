// The emailed link's page (src/worker/auth.ts, SW-148) sends itself, so signing in takes one click. A mail scanner
// that only fetches the page never runs this, and so never uses the link up. Without JavaScript, the button does it.
document.getElementById("signin").requestSubmit();
