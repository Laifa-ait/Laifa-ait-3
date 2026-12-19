import { admin, db } from "../../../config/firebase-admin";
import { safeLogger } from "../../../utils/logger";

export interface ModerationResult {
  cleanText: string;
  violationDetected: boolean;
  violationReasons: string[];
}

export class MessageModerationService {
  private static readonly SOCIAL_TEST =
    /(?<![\p{L}\p{N}_])(viber|telegram|instagram|insta|facebook|fb)(?![\p{L}\p{N}_])/iu;
  private static readonly SOCIAL_REPLACE =
    /(?<![\p{L}\p{N}_])(viber|telegram|instagram|insta|facebook|fb)(?![\p{L}\p{N}_])/giu;

  private static readonly URL_REPLACE = /(https?:\/\/[^\s]+)|(www\.[^\s]+)/gi;
  private static readonly WHATSAPP_URL_ALLOW =
    /^(?:https?:\/\/)?(?:wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com|www\.whatsapp\.com)(?:\/|$|\?)/i;

  private static readonly EMAIL_TEST = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/i;
  private static readonly EMAIL_REPLACE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/gi;

  /**
   * Scans and sanitizes message text against XSS and non-WhatsApp phishing rules.
   * Direct seller phone numbers and WhatsApp links are permitted by Olmart's advertising model.
   */
  public static moderateText(rawText: string): ModerationResult {
    let cleanText = (rawText || "")
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
      .replace(/<\/?[^>]+(>|$)/g, "");
    const violationReasons: string[] = [];

    // 1. External social media filter (WhatsApp allowed)
    if (this.SOCIAL_TEST.test(cleanText)) {
      violationReasons.push("SOCIAL_MEDIA_KEYWORD");
      cleanText = cleanText.replace(this.SOCIAL_REPLACE, "[MOT INTERDIT]");
    }

    // 2. External URLs filter (WhatsApp URLs allowed)
    let hasBlockedUrl = false;
    cleanText = cleanText.replace(this.URL_REPLACE, (match) => {
      if (this.WHATSAPP_URL_ALLOW.test(match)) {
        return match;
      }
      hasBlockedUrl = true;
      return "[LIEN INTERDIT]";
    });
    if (hasBlockedUrl) {
      violationReasons.push("EXTERNAL_URL_DETECTED");
    }

    // 3. Email address filter
    if (this.EMAIL_TEST.test(cleanText)) {
      violationReasons.push("EMAIL_ADDRESS_DETECTED");
      cleanText = cleanText.replace(this.EMAIL_REPLACE, "[EMAIL MASQUÉ]");
    }

    const violationDetected = violationReasons.length > 0;

    return {
      cleanText,
      violationDetected,
      violationReasons
    };
  }

  /**
   * Persists an audit alert in admin_alerts if DLP violation was detected.
   */
  public static async recordDlpAlert(
    senderId: string,
    conversationId: string,
    originalText: string,
    violationReasons: string[]
  ): Promise<void> {
    try {
      if (!db) return;

      await db.collection("admin_alerts").add({
        type: "DLP_VIOLATION",
        module: "MESSAGING_OLM_04",
        userId: senderId,
        conversationId,
        originalText,
        reasons: violationReasons,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        resolved: false
      });
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      safeLogger.error("[MessageModerationService] ❌ Failed to record DLP alert", { err: errorMsg });
    }
  }
}
