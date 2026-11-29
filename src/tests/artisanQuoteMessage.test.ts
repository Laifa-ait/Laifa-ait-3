import { describe, it, expect } from "vitest";
import {
  buildArtisanReplyInitialMessage,
  buildOfferQuoteInitialMessage,
  formatQuoteLocation,
} from "../utils/artisanQuoteMessage";
import { MessageModerationService } from "../domains/messaging/services/MessageModerationService";

describe("artisanQuoteMessage builder & DLP compatibility", () => {
  it("formats location without duplicating identical commune and wilaya", () => {
    expect(formatQuoteLocation("Alger Centre", "Alger")).toBe("Alger Centre, Alger");
    expect(formatQuoteLocation("Oran", "Oran")).toBe("Oran");
    expect(formatQuoteLocation("oran", "Oran")).toBe("Oran");
    expect(formatQuoteLocation("", "Blida")).toBe("Blida");
    expect(formatQuoteLocation("Bab Ezzouar", "")).toBe("Bab Ezzouar");
  });

  it("places the client's own message first followed by accurate filled quote fields", () => {
    const msg = buildOfferQuoteInitialMessage({
      offerTitle: "Installation bâtiment",
      description: "Bonjour, je cherche une équipe pour la pose complète d'un appartement F3.",
      commune: "Alger Centre",
      wilaya: "Alger",
      urgency: "urgent",
      preferredDate: "2026-11-28",
      estimatedBudget: 45000,
    });

    expect(msg.startsWith("Bonjour, je cherche une équipe")).toBe(true);
    expect(msg).toContain("Prestation : Installation bâtiment");
    expect(msg).toContain("Lieu : Alger Centre, Alger");
    expect(msg).toContain("Délai : Urgent (24-48h)");
    expect(msg).toContain("Date souhaitée : 28 novembre 2026");
    expect(msg).toContain("Budget indicatif :");
    expect(msg).toContain("DA");
    expect(msg).not.toContain("je souhaite un devis pour");

    const moderated = MessageModerationService.moderateText(msg);
    expect(moderated.violationDetected).toBe(false);
    expect(moderated.cleanText).toBe(msg);
  });

  it("omits empty optional fields cleanly", () => {
    const msg = buildOfferQuoteInitialMessage({
      offerTitle: "Peinture intérieure",
      description: "Deux chambres à repeindre.",
      commune: "Oran",
      wilaya: "Oran",
    });

    expect(msg).toContain("Deux chambres à repeindre.");
    expect(msg).toContain("Lieu : Oran");
    expect(msg).not.toContain("Date souhaitée");
    expect(msg).not.toContain("Budget indicatif");
    expect(msg).not.toContain("Délai :");
  });

  it("builds a clean artisan greeting even when clientName is missing", () => {
    expect(
      buildArtisanReplyInitialMessage({
        clientName: "Karim",
        offerTitle: "Installation électrique",
      })
    ).toBe(
      "Bonjour Karim, j'ai bien reçu votre demande concernant « Installation électrique ». Comment puis-je vous aider ?"
    );

    expect(buildArtisanReplyInitialMessage({ clientName: "" })).toBe(
      "Bonjour, j'ai bien reçu votre demande de prestation. Comment puis-je vous aider ?"
    );
  });
});
