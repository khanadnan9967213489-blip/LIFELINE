/**
 * LifeLine — global configuration & shared constants.
 */
const CONFIG = {
  appName: 'LifeLine',
  city: 'Mumbai',
  storagePrefix: 'lifeline_',
  // Whole-blood shelf life in days (standard: 35–42 depending on preservative)
  bloodShelfLifeDays: 35,
  // Days a donor must wait between whole-blood donations (India guideline: 90 days)
  donorCooldownDays: 90,
  // Donor eligibility age range
  donorMinAge: 18,
  donorMaxAge: 65,
  minDonorWeightKg: 45,

  /**
   * WhatsApp Business auto-broadcast (Twilio).
   * Leave empty to use free device-push + manual wa.me links instead.
   * Get free credits at https://www.twilio.com/try-twilio
   *  - twilioSid / twilioToken: Console → Account info / API keys
   *  - fromNumber: a Twilio number with the WhatsApp sender enabled
   */
  whatsapp: {
    twilioSid: '',
    twilioToken: '',
    fromNumber: '',
  },
};

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

/** Simple unique id generator. */
function uid(prefix) {
  return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
}

/** Days between two dates (b - a), rounded. */
function daysBetween(a, b) {
  return Math.round((new Date(b) - new Date(a)) / 86400000);
}

/** Escape a value before interpolating into innerHTML. */
function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** Format an ISO date for display. */
function fmtDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}
