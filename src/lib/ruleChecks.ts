export type RuleSeverity = "high" | "medium";

export type RuleId =
  | "shortened_or_lookalike_links"
  | "otp_pin_password"
  | "job_registration_fee"
  | "urgency_words";

export interface RuleCheckResult {
  id: RuleId;
  label: string;
  matched: boolean;
  weight: number;
  severity: RuleSeverity;
  reason: string;
  matches: string[];
}

export interface RuleEvaluation {
  score: number;
  matchedCount: number;
  totalCount: number;
  rules: RuleCheckResult[];
}

export interface CombinedScoreResult {
  combinedScore: number;
  aiScore: number;
  ruleScore: number;
  floorApplied: boolean;
  formulaLabel: string;
}

const SHORTENER_DOMAINS = [
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "rb.gy",
  "is.gd",
  "cutt.ly",
  "shorturl.at",
  "goo.gl",
  "ow.ly",
  "t.ly",
  "buff.ly",
  "tiny.cc",
  "lnkd.in",
  "rebrand.ly",
];

const HIGH_RISK_TLDS =
  /\.(xyz|top|click|zip|tk|ml|ga|cf|gq|info|vip|shop|buzz|loan|work|cam|rest|live|online|site|icu|monster)\b/i;

const BRAND_LOOKALIKE_REGEX =
  /\b(chase|paypal|paypa1|amazon|amaz0n|apple|icloud|netflix|microsoft|google|meta|whatsapp|bank|sbi|hdfc|icici|axis|kotak|wells[- ]?fargo|citi|bofa|usps|ups|fedex|dhl|irs|hmrc|gov)\b/i;

const OFFICIAL_DOMAIN_ALLOWLIST = new Set([
  "chase.com",
  "paypal.com",
  "amazon.com",
  "amazon.in",
  "apple.com",
  "icloud.com",
  "netflix.com",
  "microsoft.com",
  "google.com",
  "whatsapp.com",
  "onlinesbi.sbi",
  "hdfcbank.com",
  "icicibank.com",
  "axisbank.com",
  "kotak.com",
  "wellsfargo.com",
  "citi.com",
  "bankofamerica.com",
  "usps.com",
  "ups.com",
  "fedex.com",
  "dhl.com",
  "irs.gov",
  "gov.uk",
]);

function dedupeSnippets(items: string[], max = 4): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of items) {
    const clean = item.replace(/\s+/g, " ").trim().slice(0, 60);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(clean);
    }
    if (result.length >= max) break;
  }
  return result;
}

function collectMatches(text: string, regex: RegExp): string[] {
  const flags = regex.flags.includes("g") ? regex.flags : `${regex.flags}g`;
  const globalRegex = new RegExp(regex.source, flags);
  const found: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = globalRegex.exec(text)) !== null) {
    found.push(match[0]);
    if (found.length >= 12) break;
  }
  return dedupeSnippets(found, 4);
}

function extractDomainsAndUrls(text: string): string[] {
  const urlRegex =
    /(?:https?:\/\/[^\s"'<>)\]]+|\b(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s"'<>)\]]*)?)/gi;
  const raw = text.match(urlRegex) ?? [];
  return raw.map((token) => token.replace(/[.,;:!?]+$/, ""));
}

function getHostname(rawUrl: string): string {
  const withProtocol = /^https?:\/\//i.test(rawUrl)
    ? rawUrl
    : `https://${rawUrl}`;
  try {
    return new URL(withProtocol).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return rawUrl
      .replace(/^https?:\/\//i, "")
      .split("/")[0]
      .toLowerCase()
      .replace(/^www\./, "");
  }
}

function isOfficialDomain(hostname: string): boolean {
  for (const official of OFFICIAL_DOMAIN_ALLOWLIST) {
    if (hostname === official || hostname.endsWith(`.${official}`)) {
      return true;
    }
  }
  return false;
}

function checkLinks(text: string): RuleCheckResult {
  const candidates = extractDomainsAndUrls(text);
  const suspicious: string[] = [];
  const reasons: Set<string> = new Set();

  for (const candidate of candidates) {
    const lower = candidate.toLowerCase();
    const hostname = getHostname(candidate);

    if (
      SHORTENER_DOMAINS.some(
        (domain) => hostname === domain || hostname.endsWith(`.${domain}`)
      )
    ) {
      suspicious.push(candidate);
      reasons.add("uses a shortened URL that hides the destination");
      continue;
    }

    if (/^https?:\/\/\d{1,3}(?:\.\d{1,3}){3}(?::\d+)?(?:\/|$)/i.test(lower)) {
      suspicious.push(candidate);
      reasons.add("links directly to a raw IP address");
      continue;
    }

    if (hostname.includes("xn--") || /https?:\/\/[^/\s]*@/i.test(lower)) {
      suspicious.push(candidate);
      reasons.add("contains obfuscated domain characters");
      continue;
    }

    const looksHighRiskTld = HIGH_RISK_TLDS.test(hostname);
    const hasBrandKeyword = BRAND_LOOKALIKE_REGEX.test(hostname);
    const isLookalikeBrand = hasBrandKeyword && !isOfficialDomain(hostname);
    const isInsecureLogin =
      /^http:\/\//i.test(lower) &&
      /(login|verify|secure|account|update|confirm|auth|pay|reset)/i.test(lower);

    if (looksHighRiskTld || isLookalikeBrand || isInsecureLogin) {
      suspicious.push(candidate);
      if (isLookalikeBrand) {
        reasons.add("contains a look-alike brand domain");
      } else if (looksHighRiskTld) {
        reasons.add("uses a high-risk domain extension");
      } else {
        reasons.add("uses an unencrypted http:// login link");
      }
    }
  }

  const matches = dedupeSnippets(suspicious, 4);
  const matched = matches.length > 0;

  return {
    id: "shortened_or_lookalike_links",
    label: "Shortened or look-alike links",
    matched,
    weight: 30,
    severity: "high",
    reason: matched
      ? `Detected link that ${Array.from(reasons).join(" and ")}.`
      : "No shortened, look-alike, or high-risk links detected.",
    matches,
  };
}

function checkOtpPinPassword(text: string): RuleCheckResult {
  const credentialRegex =
    /\b(otp|one[- ]?time(?: pass(?:word|code)| code)|verification code|security code|auth(?:entication)? code|6[- ]?digit code|4[- ]?digit code|m?pin|upi pin|atm pin|passcode|password|login credentials|cvv|cvc|seed phrase|recovery phrase|social security(?: number)?|ssn|aadhaar(?: number)?|pan card(?: number)?)\b/i;

  const requestActionRegex =
    /\b(reply|send|sending|share|sharing|enter|entering|provide|give|submit|confirm|verify|disclose|tell|forward|type|input|approve|update)\b/i;

  const protectiveOnlyRegex =
    /\b(do not share|don't share|never share|never ask(?:s|ed)? (?:you )?(?:for|to share)|no action (?:is )?needed|if this was you)\b/i;

  const rawMatches = collectMatches(text, credentialRegex);
  const hasCredential = rawMatches.length > 0;

  if (!hasCredential) {
    return {
      id: "otp_pin_password",
      label: "OTP, PIN, or password request",
      matched: false,
      weight: 35,
      severity: "high",
      reason:
        "No requests for OTPs, PINs, passwords, or sensitive codes detected.",
      matches: [],
    };
  }

  // Filter out protective warnings ("do not share") and passive account notices ("was changed, no action needed").
  const normalizedWithoutWarnings = text.replace(
    /\b(?:do not|don't|never)\s+share\b[^.!?\n]*/gi,
    " "
  );
  const hasRequestVerb = requestActionRegex.test(normalizedWithoutWarnings);
  const isProtectiveOrPassiveNotice =
    protectiveOnlyRegex.test(text) && !hasRequestVerb;

  // Also check sentence-level requests so e.g. "Share OTP. Never share with anyone" still triggers!
  const sentences = text.split(/(?<=[.!?;\n])\s+/);
  const hasSuspiciousRequestSentence = sentences.some((sentence) => {
    if (!credentialRegex.test(sentence)) return false;
    if (
      /\b(?:do not|don't|never)\s+(?:share|give|send|tell|disclose)\b/i.test(
        sentence
      )
    ) {
      return false;
    }
    if (/\bnever\s+ask(?:s|ed)?\b/i.test(sentence)) {
      return false;
    }
    if (
      /\b(?:was|has been)\s+changed\b/i.test(sentence) &&
      !requestActionRegex.test(sentence)
    ) {
      return false;
    }
    return requestActionRegex.test(sentence);
  });

  const matched =
    hasSuspiciousRequestSentence ||
    (hasRequestVerb && !isProtectiveOrPassiveNotice);

  const matches = matched
    ? collectMatches(normalizedWithoutWarnings, credentialRegex)
    : [];

  return {
    id: "otp_pin_password",
    label: "OTP, PIN, or password request",
    matched,
    weight: 35,
    severity: "high",
    reason: matched
      ? "Asks you to send, enter, share, or verify sensitive codes, PINs, passwords, or ID numbers."
      : "No requests for OTPs, PINs, passwords, or sensitive codes detected.",
    matches,
  };
}

function checkJobRegistrationFee(text: string): RuleCheckResult {
  const directFeeRegex =
    /\b(registration fee|joining fee|onboarding fee|training fee|application fee|interview fee|id card fee|kit fee|equipment fee|refundable (?:security )?deposit|security deposit)\b/i;
  const jobContextRegex =
    /\b(job|hiring|recruit(?:ment|er)?|vacancy|work from home|wfh|from home|part[- ]?time|full[- ]?time|remote work|data entry|offer letter|internship|employment|vip tasks?|liking youtube|like (?:youtube )?videos|earn (?:daily|weekly|per day|\$[\d,]+|₹[\d,]+|rs\.?\s*[\d,]+))\b/i;
  const genericPaymentRegex =
    /\b(processing fee|small fee|upfront fee|pay(?:ment)? (?:now|first|of)|transfer|deposit|upi|gift card|crypto|usdt|wallet)\b/i;
  const negatedFeeRegex =
    /\b(no fees?|zero fees?|no registration fee|never charge(?:d|s)?(?: any)? fee|no upfront fee)\b/i;

  const textWithoutNegations = text.replace(negatedFeeRegex, " ");

  const directMatches = collectMatches(textWithoutNegations, directFeeRegex);
  const jobMatches = collectMatches(textWithoutNegations, jobContextRegex);
  const paymentMatches = collectMatches(
    textWithoutNegations,
    genericPaymentRegex
  );

  const matched =
    directMatches.length > 0 ||
    (jobMatches.length > 0 && paymentMatches.length > 0);

  const matches = matched
    ? dedupeSnippets(
        directMatches.length > 0
          ? [...directMatches, ...jobMatches.slice(0, 1)]
          : [...jobMatches.slice(0, 2), ...paymentMatches.slice(0, 2)],
        4
      )
    : [];

  return {
    id: "job_registration_fee",
    label: "Registration fees for jobs",
    matched,
    weight: 30,
    severity: "high",
    reason: matched
      ? "Combines job/task language with registration fees, deposits, or upfront payment requests."
      : "No job registration fees or upfront hiring payments detected.",
    matches,
  };
}

function checkUrgencyWords(text: string): RuleCheckResult {
  const urgencyRegex =
    /\b(urgent(?:ly)?|immediately|act now|right now|asap|final notice|last chance|last warning|expires? (?:today|soon|in \d+)|within \d+\s*(?:hours?|hrs?|minutes?|mins?|days?)|account (?:has been |will be )?(?:suspended|locked|blocked|frozen|closed|terminated|deactivated)|lose access|permanently|limited time|do not ignore|action required|respond (?:now|immediately)|hurry|time[- ]sensitive)\b/i;

  const matches = collectMatches(text, urgencyRegex);
  const matched = matches.length > 0;

  return {
    id: "urgency_words",
    label: "Urgency or pressure words",
    matched,
    weight: 20,
    severity: "medium",
    reason: matched
      ? "Uses urgent deadlines or threat language to push you into acting before verifying."
      : "No high-pressure urgency words or countdown threats detected.",
    matches,
  };
}

export function evaluateRules(rawText: string): RuleEvaluation {
  const text = rawText.trim();
  const rules: RuleCheckResult[] = [
    checkLinks(text),
    checkOtpPinPassword(text),
    checkJobRegistrationFee(text),
    checkUrgencyWords(text),
  ];

  const matchedRules = rules.filter((rule) => rule.matched);
  const rawScore = matchedRules.reduce((sum, rule) => sum + rule.weight, 0);
  const score = Math.min(100, rawScore);

  return {
    score,
    matchedCount: matchedRules.length,
    totalCount: rules.length,
    rules,
  };
}

export function combineScores(
  aiScore: number,
  ruleEvaluation: RuleEvaluation
): CombinedScoreResult {
  const clampedAi = Math.min(100, Math.max(0, Math.round(aiScore)));
  const clampedRule = Math.min(100, Math.max(0, Math.round(ruleEvaluation.score)));

  const weighted = Math.round(clampedAi * 0.65 + clampedRule * 0.35);

  let combinedScore = weighted;
  let floorApplied = false;

  // Safety floor ensures hard rule matches cannot be erased by an under-scored or injected AI result.
  if (ruleEvaluation.matchedCount >= 2 && clampedRule >= 55) {
    const floor = Math.round(clampedRule * 0.85);
    if (floor > combinedScore) {
      combinedScore = floor;
      floorApplied = true;
    }
  } else if (ruleEvaluation.matchedCount === 1 && clampedRule >= 30) {
    if (combinedScore < 30) {
      combinedScore = 30;
      floorApplied = true;
    }
  }

  combinedScore = Math.min(100, Math.max(0, combinedScore));

  return {
    combinedScore,
    aiScore: clampedAi,
    ruleScore: clampedRule,
    floorApplied,
    formulaLabel: floorApplied
      ? "65% AI + 35% rules (rule safety floor applied)"
      : "65% AI + 35% rules",
  };
}
