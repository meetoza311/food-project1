/**
 * Kitchen-only Web Speech helpers: pick a clear English voice, slow rate, steady phrasing.
 * Browsers load voices asynchronously (especially Chrome) — call warmKitchenVoices on mount.
 */

function pickClearestVoice(voices) {
  if (!voices?.length) return null;
  const score = (v) => {
    const n = (v.name || '').toLowerCase();
    const l = (v.lang || '').toLowerCase().replace('_', '-');
    if (n.includes('google') && l.startsWith('en')) return 100;
    if (n.includes('samantha') || n.includes('daniel') || n.includes('karen') || n.includes('moira')) return 88;
    if (n.includes('microsoft') && (l.includes('en-in') || l.includes('en-gb'))) return 86;
    if (l === 'en-in' || l.startsWith('en-in')) return 84;
    if (n.includes('premium') || n.includes('enhanced') || n.includes('neural')) return 82;
    if (l.startsWith('en-us')) return 78;
    if (l.startsWith('en-gb') || l.startsWith('en-au')) return 76;
    if (l.startsWith('en')) return 65;
    return 0;
  };
  return [...voices].sort((a, b) => score(b) - score(a))[0];
}

function applyKitchenUtterance(utterance, voice) {
  utterance.rate = 0.72;
  utterance.pitch = 1;
  utterance.volume = 1;
  if (voice) utterance.voice = voice;
  utterance.lang = voice?.lang && voice.lang.startsWith('en') ? voice.lang : 'en-IN';
}

function scheduleSpeak(syn, utterance) {
  window.setTimeout(() => syn.speak(utterance), 32);
}

function orderHasSpeakableToken(order) {
  const t = order?.daily_token;
  if (t == null || t === '') return false;
  return !Number.isNaN(Number(t));
}

function tokenSpeakText(num) {
  return `Token number ${num}.`;
}

/** Prime the voice list (call once from Kitchen mount). */
export function warmKitchenVoices() {
  if (typeof window === 'undefined' || !window.speechSynthesis) return () => {};
  const syn = window.speechSynthesis;
  syn.getVoices();
  const onVoices = () => syn.getVoices();
  syn.addEventListener('voiceschanged', onVoices);
  return () => syn.removeEventListener('voiceschanged', onVoices);
}

/** One order: one phrase, clearest voice, slow. Cancels any ongoing speech. */
export function speakKitchenOrder(order) {
  const syn = typeof window !== 'undefined' && window.speechSynthesis;
  if (!syn || !orderHasSpeakableToken(order)) return false;
  syn.cancel();
  const num = Number(order.daily_token);
  const voice = pickClearestVoice(syn.getVoices());
  const u = new SpeechSynthesisUtterance(tokenSpeakText(num));
  applyKitchenUtterance(u, voice);
  scheduleSpeak(syn, u);
  return true;
}

export function kitchenSpeechSupported() {
  return typeof window !== 'undefined' && !!window.speechSynthesis;
}
