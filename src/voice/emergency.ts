/* Phrases that mean danger in any of the three languages. When one is heard, the Help countdown starts at once,
   before (and regardless of) the language model, so it still works if the AI is slow or down. Only unambiguous
   phrases live here; softer ones ("help", "मदद") are left to the model, which can tell "help me find the remote"
   from a real emergency. The 5-second cancel still protects against a mistake. */
const STRONG: RegExp[] = [
  // English
  /\bi (have |just )?fall(en)?\b|\bi fell\b|\bfallen down\b/i,
  /\bchest pain\b|\bpain in my chest\b/i,
  /\bcan'?t breathe\b|\bcannot breathe\b|\bunable to breathe\b/i,
  /\bsave me\b|\bcall (an )?ambulance\b/i,
  // Hindi
  /बचाओ|बचाइए/,
  /गिर (गई|गया|गयी|पड़ी|पड़ा)/,
  /(सीने|छाती) में (बहुत |तेज़ |तेज )?दर्द/,
  /(साँस|सांस) (नहीं आ|लेने में (बहुत )?(तकलीफ़|तकलीफ|दिक्कत))/,
  /एम्बुलेंस|ऐम्बुलेंस|ambulance/i,
  // Hindi written in English letters (some recognisers do this)
  /\bbacha(o|iye|lo)\b/i,
  /\bgir (gayi|gai|gaya|gayee|padi|pada)\b/i,
  /\b(seene|chhati|chati) (me|mein|main) (bahut |tez |tej )?dard\b/i,
  /\b(saans|sans) (nahi|nahin) (aa|le)/i,
  // Tamil
  /காப்பாத்து|காப்பாற்று/,
  /விழுந்துட்டேன்|விழுந்துவிட்டேன்|கீழே விழுந்தேன்/,
  /நெஞ்சு ?வலி/,
  /மூச்சு (விட|வாங்க) முடிய/,
  /ஆம்புலன்ஸ்/,
]

export function soundsLikeEmergency(text: string): boolean {
  return STRONG.some((re) => re.test(text))
}
