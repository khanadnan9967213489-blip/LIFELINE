/**
 * LifeLine — notification service.
 *
 * Two broadcast channels:
 *  1. Device push (Notification API) — free, instant, no setup. Donors opt in
 *     once; publishing a camp pushes to every subscribed device automatically.
 *  2. WhatsApp Business (Twilio) — fully automatic WhatsApp sending at scale.
 *     Paste your Twilio credentials in js/config.js (CONFIG.whatsapp).
 *     NOTE: for production, proxy this through a Firebase Cloud Function so
 *     the token never ships to browsers.
 */
const Notify = {
  supported: typeof window !== 'undefined' && 'Notification' in window,

  /** Ask the donor's browser for push permission. Returns true if granted. */
  async enable() {
    if (!this.supported) return false;
    const perm = await Notification.requestPermission();
    return perm === 'granted';
  },

  /** Show a local push notification (used for demo + subscribed devices). */
  push(title, body) {
    if (this.supported && Notification.permission === 'granted') {
      try { new Notification(title, { body, icon: 'assets/img/hero.png' }); } catch { /* mobile quirks */ }
    }
  },

  /** True when Twilio WhatsApp credentials are configured. */
  twilioReady() {
    const w = CONFIG.whatsapp || {};
    return !!(w.twilioSid && w.twilioToken && w.fromNumber);
  },

  /**
   * Send one WhatsApp message through Twilio (WhatsApp Business API).
   * Resolves true on success, false otherwise (caller falls back to wa.me).
   */
  async sendWhatsApp(phone, message) {
    const w = CONFIG.whatsapp;
    try {
      const body = new URLSearchParams({
        To: 'whatsapp:+91' + phone,
        From: 'whatsapp:' + w.fromNumber,
        Body: message,
      });
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${w.twilioSid}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: 'Basic ' + btoa(`${w.twilioSid}:${w.twilioToken}`),
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body,
        }
      );
      return res.ok;
    } catch {
      return false; // CORS/offline → fall back to manual wa.me
    }
  },
};
