/**
 * The PropGuroo guide's voice script for /services (16 Dec 2026), built from SERVICES in lib/data.ts.
 * Bhargav records it in ElevenLabs and drops the file at public/audio/services-guide.mp3.
 * Each line is one caption. Captions are timed by word count across the audio's real length,
 * so a re-recorded file still lines up without hand timing.
 */
export const GUIDE_AUDIO = "/audio/services-guide.mp3";
export const GUIDE_GREETING = "Hello, about PropGuroo.";

export const GUIDE_LINES: string[] = [
  "Hello! I'm your PropGuroo guide. Let me tell you what we do for you.",
  "We're a buyer-first property desk in Bangalore. One expert stays with you, from shortlist to keys.",
  "New purchase: we shortlist homes, negotiate the price, take you on the site visit, and handle booking, agreement, loan, registration and handover.",
  "Resale: verified resale homes in builder projects. We check the title, the price and any pending dues, and negotiate with the owner for you.",
  "Plot purchase: approved layouts only. We check the layout approval and land conversion before you pay anything.",
  "Selling your home? We value it, photograph it, often with a 3D walkthrough, market it to verified buyers, and handle the negotiation.",
  "Home loan: we check your eligibility and compare partner banks to find you the best rate.",
  "Legal check: a panel lawyer verifies the title and reviews your agreement before you sign. The report comes in three to five days.",
  "And interiors: partner design packages, once you have the keys.",
  "Your number stays with us, never passed to other agents. Tap Request a call, and let's find your home.",
];

/** start time (seconds) of each line, spread by word count over the audio's duration */
export function cueTimes(duration: number, lines = GUIDE_LINES) {
  const words = lines.map((l) => l.split(/\s+/).length);
  const total = words.reduce((a, b) => a + b, 0);
  let acc = 0;
  return words.map((w) => {
    const t = (acc / total) * duration;
    acc += w;
    return t;
  });
}
