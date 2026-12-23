import type { Language } from "@/lib/i18n";
import {
  combineScores,
  evaluateRules,
  type RuleCheckResult,
} from "@/lib/ruleChecks";

export type Verdict = "Safe" | "Suspicious" | "Likely Scam";

export interface ScamCheckResponse {
  score: number;
  ai_score: number;
  rule_score: number;
  score_floor_applied: boolean;
  score_formula: string;
  verdict: Verdict;
  scam_type: string;
  red_flags: string[];
  advice: string[];
  matched_rules: RuleCheckResult[];
  language: Language;
  extracted_text?: string;
}

export interface SampleMessage {
  id: string;
  label: string;
  channel: string;
  text: string;
  expectedVerdict: Verdict;
}

export const SAMPLE_MESSAGES: SampleMessage[] = [
  {
    id: "bank-otp",
    label: "Bank OTP scam",
    channel: "SMS",
    expectedVerdict: "Likely Scam",
    text: "URGENT: Your Chase account has been suspended due to unusual login activity. Verify your identity within 2 hours or lose access permanently: http://chase-secure-verify.xyz/login. Reply with the 6-digit OTP code we just sent to confirm it is you.",
  },
  {
    id: "job-fee",
    label: "Job fee scam",
    channel: "WhatsApp",
    expectedVerdict: "Likely Scam",
    text: "Congratulations! You are selected for a remote data entry job paying Rs 3,500/day. Act now — pay a Rs 499 refundable registration fee via UPI within 2 hours to confirm your offer letter.",
  },
  {
    id: "delivery-fee",
    label: "Delivery fee text",
    channel: "SMS",
    expectedVerdict: "Suspicious",
    text: "Hi, your package #88412 could not be delivered today because of an incomplete address and a $2.99 redelivery fee. Please update your details here: bit.ly/upd-parcel-24 to reschedule delivery.",
  },
  {
    id: "dentist-reminder",
    label: "Dentist reminder",
    channel: "Text",
    expectedVerdict: "Safe",
    text: "Hi Alex, friendly reminder of your dental cleaning with Oak Street Dental tomorrow, Tuesday at 10:30 AM. Call us at (555) 234-5678 if you need to reschedule. Reply STOP to opt out.",
  },
];

const previewRules = evaluateRules(SAMPLE_MESSAGES[0].text);
const previewCombined = combineScores(92, previewRules);

export const INITIAL_PREVIEW_RESULTS: Record<Language, ScamCheckResponse> = {
  en: {
    score: previewCombined.combinedScore,
    ai_score: previewCombined.aiScore,
    rule_score: previewCombined.ruleScore,
    score_floor_applied: previewCombined.floorApplied,
    score_formula: previewCombined.formulaLabel,
    verdict: "Likely Scam",
    scam_type: "Bank / OTP Phishing",
    red_flags: [
      "Asks you to reply with a 6-digit OTP verification code.",
      "Uses a suspicious look-alike .xyz domain instead of the bank's official website.",
      "Threatens permanent account loss within 2 hours to rush your response.",
      "Includes an unencrypted http:// link commonly used by phishing pages.",
    ],
    advice: [
      "Do not tap the link or reply with any verification code.",
      "Open your bank's official app or type its URL directly to check your account status.",
      "Block the sender and report the message on cybercrime.gov.in or call 1930.",
      "If you already clicked or shared a code, freeze your card and contact your bank immediately.",
    ],
    matched_rules: previewRules.rules,
    language: "en",
  },
  hi: {
    score: previewCombined.combinedScore,
    ai_score: previewCombined.aiScore,
    rule_score: previewCombined.ruleScore,
    score_floor_applied: previewCombined.floorApplied,
    score_formula: previewCombined.formulaLabel,
    verdict: "Likely Scam",
    scam_type: "बैंक / OTP फ़िशिंग",
    red_flags: [
      "इसमें 6-अंकों का OTP कोड साझा करने के लिए कहा गया है।",
      "बैंक की आधिकारिक वेबसाइट की जगह नकली .xyz डोमेन दिया गया है।",
      "2 घंटे में खाता हमेशा के लिए बंद करने की धमकी देकर जल्दबाज़ी बनाई जा रही है।",
      "असुरक्षित http:// लिंक का उपयोग किया गया है, जो फ़िशिंग पेज का संकेत है।",
    ],
    advice: [
      "लिंक पर क्लिक न करें और किसी को भी OTP या सत्यापन कोड न भेजें।",
      "खाते की स्थिति जांचने के लिए सीधे बैंक के आधिकारिक ऐप या वेबसाइट का उपयोग करें।",
      "प्रेषक को ब्लॉक करें और cybercrime.gov.in पर रिपोर्ट करें या 1930 पर कॉल करें।",
      "यदि आपने पहले ही कोड साझा किया है, तो तुरंत अपना कार्ड/खाता फ्रीज़ कराएं और बैंक से संपर्क करें।",
    ],
    matched_rules: previewRules.rules,
    language: "hi",
  },
};
