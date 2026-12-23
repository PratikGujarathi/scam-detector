import type { RuleId } from "@/lib/ruleChecks";
import type { Verdict } from "@/lib/analyzeMessage";

export type Language = "en" | "hi";

export interface ResultCopy {
  toggleLabel: string;
  previewBanner: string;
  previewHint: string;
  verdicts: Record<Verdict, string>;
  headlines: Record<Verdict, string>;
  summaries: Record<Verdict, string>;
  scaleSafe: string;
  scaleSuspicious: string;
  scaleScam: string;
  aiScore: string;
  ruleScore: string;
  combinedScore: string;
  formulaNormal: string;
  formulaFloor: string;
  rulesMatchedSummary: (matched: number, total: number) => string;
  ruleChecksTitle: string;
  matchedBadge: (matched: number, total: number) => string;
  clearBadge: string;
  aiRedFlagsTitle: (count: number) => string;
  noRedFlagsTitle: string;
  noRedFlagsBody: string;
  recommendedActionsTitle: string;
  extractedTextTitle: string;
  reportTitle: string;
  reportDescription: string;
  reportButton: string;
  helplineButton: string;
  disclaimer: string;
  copySummary: string;
  copied: string;
  checkAnother: string;
  riskUnit: string;
  translatingLabel: string;
  rules: Record<
    RuleId,
    {
      label: string;
      matchedReason: string;
      clearReason: string;
    }
  >;
}

export const RESULT_COPY: Record<Language, ResultCopy> = {
  en: {
    toggleLabel: "Result language",
    previewBanner: "Sample result preview — “Bank OTP scam”",
    previewHint: "Submit text or a screenshot for live analysis",
    verdicts: {
      Safe: "Safe",
      Suspicious: "Suspicious",
      "Likely Scam": "Likely Scam",
    },
    headlines: {
      Safe: "Looks safe based on this check",
      Suspicious: "Warning signs need closer review",
      "Likely Scam": "High risk — likely a scam attempt",
    },
    summaries: {
      Safe: "No major scam indicators stood out. Still double-check unexpected requests involving money or private information.",
      Suspicious:
        "Some wording, requests, or links in this message look unusual. Verify independently before replying or clicking.",
      "Likely Scam":
        "This message matches strong patterns of phishing or fraud. Treat it as unsafe unless verified directly via official channels.",
    },
    scaleSafe: "0 · Safe",
    scaleSuspicious: "30–64 · Suspicious",
    scaleScam: "65–100 · Scam",
    aiScore: "AI score",
    ruleScore: "Rule score",
    combinedScore: "Combined",
    formulaNormal: "65% AI + 35% rules",
    formulaFloor: "65% AI + 35% rules (rule safety floor applied)",
    rulesMatchedSummary: (matched, total) =>
      `${matched} of ${total} rule checks matched`,
    ruleChecksTitle: "Rule-based checks",
    matchedBadge: (matched, total) => `${matched} / ${total} matched`,
    clearBadge: "Clear",
    aiRedFlagsTitle: (count) => `AI red flags (${count})`,
    noRedFlagsTitle: "No major AI red flags found",
    noRedFlagsBody:
      "No phishing links, urgent threats, or credential requests were flagged in this message.",
    recommendedActionsTitle: "Recommended actions",
    extractedTextTitle: "Text read from screenshot",
    reportTitle: "Suspect cyber fraud or already lost money?",
    reportDescription:
      "Report this message on India’s National Cyber Crime Reporting Portal or call the 24×7 helpline immediately.",
    reportButton: "Report on cybercrime.gov.in",
    helplineButton: "Helpline 1930",
    disclaimer:
      "Not a guarantee: results are automated guidance, not proof that a message is safe or fraudulent. Always verify directly via official channels.",
    copySummary: "Copy summary",
    copied: "Copied",
    checkAnother: "Check another",
    riskUnit: "/ 100 risk",
    translatingLabel: "Updating result language...",
    rules: {
      shortened_or_lookalike_links: {
        label: "Shortened or look-alike links",
        matchedReason:
          "Contains a shortened, look-alike, obfuscated, or high-risk link.",
        clearReason:
          "No shortened, look-alike, or high-risk links detected.",
      },
      otp_pin_password: {
        label: "OTP, PIN, or password request",
        matchedReason:
          "Mentions sensitive codes, PINs, passwords, or ID numbers that scammers try to steal.",
        clearReason:
          "No requests for OTPs, PINs, passwords, or sensitive codes detected.",
      },
      job_registration_fee: {
        label: "Registration fees for jobs",
        matchedReason:
          "Combines job/hiring language with registration fees, deposits, or upfront payment requests.",
        clearReason:
          "No job registration fees or upfront hiring payments detected.",
      },
      urgency_words: {
        label: "Urgency or pressure words",
        matchedReason:
          "Uses urgent deadlines or threat language to push you into acting before verifying.",
        clearReason:
          "No high-pressure urgency words or countdown threats detected.",
      },
    },
  },
  hi: {
    toggleLabel: "परिणाम की भाषा",
    previewBanner: "नमूना परिणाम — “बैंक OTP ठगी”",
    previewHint: "लाइव जांच के लिए संदेश या स्क्रीनशॉट अपलोड करें",
    verdicts: {
      Safe: "सुरक्षित",
      Suspicious: "संदिग्ध",
      "Likely Scam": "संभावित धोखाधड़ी",
    },
    headlines: {
      Safe: "इस जांच के आधार पर सुरक्षित लगता है",
      Suspicious: "चेतावनी के संकेत — सावधानी से जांचें",
      "Likely Scam": "उच्च जोखिम — धोखाधड़ी की प्रबल संभावना",
    },
    summaries: {
      Safe: "ठगी के कोई बड़े संकेत नहीं मिले। फिर भी पैसे या निजी जानकारी मांगने वाले अनजान संदेशों की जांच करें।",
      Suspicious:
        "इस संदेश में कुछ शब्द, अनुरोध या लिंक असामान्य हैं। जवाब देने या क्लिक करने से पहले अलग से पुष्टि करें।",
      "Likely Scam":
        "यह संदेश फ़िशिंग या ऑनलाइन ठगी के सामान्य तरीकों से मेल खाता है। आधिकारिक माध्यम से जांच किए बिना इस पर भरोसा न करें।",
    },
    scaleSafe: "0 · सुरक्षित",
    scaleSuspicious: "30–64 · संदिग्ध",
    scaleScam: "65–100 · धोखाधड़ी",
    aiScore: "AI स्कोर",
    ruleScore: "नियम स्कोर",
    combinedScore: "कुल स्कोर",
    formulaNormal: "65% AI + 35% नियम",
    formulaFloor: "65% AI + 35% नियम (नियम सुरक्षा न्यूनतम लागू)",
    rulesMatchedSummary: (matched, total) =>
      `${total} में से ${matched} नियम जांच मेल खाए`,
    ruleChecksTitle: "नियम-आधारित जांच",
    matchedBadge: (matched, total) => `${matched} / ${total} मिले`,
    clearBadge: "सुरक्षित",
    aiRedFlagsTitle: (count) => `AI खतरे के संकेत (${count})`,
    noRedFlagsTitle: "कोई बड़ा खतरा नहीं मिला",
    noRedFlagsBody:
      "इस संदेश में फ़िशिंग लिंक, तुरंत धमकी या पासवर्ड/OTP की मांग नहीं मिली।",
    recommendedActionsTitle: "सुझाए गए कदम",
    extractedTextTitle: "स्क्रीनशॉट से पढ़ा गया टेक्स्ट",
    reportTitle: "क्या आपको ठगी का शक है या पैसे कट चुके हैं?",
    reportDescription:
      "भारत के राष्ट्रीय साइबर क्राइम रिपोर्टिंग पोर्टल पर शिकायत दर्ज करें या तुरंत 24×7 हेल्पलाइन पर कॉल करें।",
    reportButton: "Report · cybercrime.gov.in",
    helplineButton: "हेल्पलाइन 1930",
    disclaimer:
      "गारंटी नहीं: यह परिणाम केवल स्वचालित मार्गदर्शन है, किसी संदेश के सुरक्षित या फर्जी होने की गारंटी नहीं। हमेशा आधिकारिक माध्यम से स्वयं पुष्टि करें।",
    copySummary: "सारांश कॉपी करें",
    copied: "कॉपी हो गया",
    checkAnother: "दूसरा जांचें",
    riskUnit: "/ 100 जोखिम",
    translatingLabel: "परिणाम हिन्दी में बदला जा रहा है...",
    rules: {
      shortened_or_lookalike_links: {
        label: "छोटे या नकली दिखने वाले लिंक",
        matchedReason:
          "इसमें छोटा किया गया, नकली या संदिग्ध डोमेन वाला लिंक मिला है।",
        clearReason:
          "कोई छोटा किया गया या नकली दिखने वाला लिंक नहीं मिला।",
      },
      otp_pin_password: {
        label: "OTP, PIN या पासवर्ड की मांग",
        matchedReason:
          "इसमें OTP, PIN, पासवर्ड या संवेदनशील पहचान संख्या का ज़िक्र है।",
        clearReason:
          "OTP, PIN या पासवर्ड मांगने का कोई संकेत नहीं मिला।",
      },
      job_registration_fee: {
        label: "नौकरी के लिए रजिस्ट्रेशन शुल्क",
        matchedReason:
          "नौकरी के प्रस्ताव के साथ रजिस्ट्रेशन शुल्क या अग्रिम भुगतान की मांग मिली है।",
        clearReason:
          "नौकरी के लिए किसी शुल्क या अग्रिम भुगतान का संकेत नहीं मिला।",
      },
      urgency_words: {
        label: "जल्दबाजी या दबाव वाले शब्द",
        matchedReason:
          "बिना सोचे कदम उठाने के लिए तुरंत समय-सीमा या धमकी का उपयोग किया गया है।",
        clearReason:
          "जल्दबाजी या डराने वाले शब्द नहीं मिले।",
      },
    },
  },
};
