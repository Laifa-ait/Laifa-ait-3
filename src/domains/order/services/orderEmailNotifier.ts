import nodemailer from "nodemailer";
import { db } from "../../../config/firebase-admin";
import { safeLogger } from "../../../utils/logger";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.ethereal.email",
  port: Number(process.env.SMTP_PORT) || 587,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export const sendLowStockEmail = async (sellerEmail: string, message: string) => {
  if (!sellerEmail || !sellerEmail.trim()) return;
  try {
    if (!process.env.SMTP_USER) {
      safeLogger.info("Mock Email Sent (SMTP not configured)", { to: sellerEmail, message });
      return;
    }
    await transporter.sendMail({
      from: '"Olmart" <noreply@olmart.dz>',
      to: sellerEmail,
      subject: "⚠️ Alerte Stock Critique - Olmart",
      text: message,
    });
  } catch (err) {
    safeLogger.error("Failed to send stock alert email", { err: err instanceof Error ? err.message : String(err) });
  }
};

export const sendTwoFactorOtpEmail = async (userEmail: string, code: string): Promise<void> => {
  if (!userEmail) return;
  try {
    if (!process.env.SMTP_USER) {
      safeLogger.info("2FA OTP Email queued (SMTP not configured in dev/test)", { to: userEmail });
      return;
    }
    await transporter.sendMail({
      from: '"Olmart Sécurité" <noreply@olmart.dz>',
      to: userEmail,
      subject: "🔒 Votre code de vérification 2FA Olmart",
      text: `Bonjour,\n\nVotre code de vérification à double facteur (2FA) Olmart est : ${code}\nCe code est valable pendant 10 minutes. Ne le partagez jamais.\n\nL'équipe Sécurité Olmart`,
      html: `<div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e4e4e7;border-radius:16px;">
        <h2 style="color:#18181b;margin-top:0;">🔒 Code de vérification 2FA Olmart</h2>
        <p style="color:#52525b;font-size:14px;">Utilisez le code à 6 chiffres ci-dessous pour valider votre session sécurisée :</p>
        <div style="background:#f4f4f5;padding:16px;border-radius:12px;text-align:center;font-size:28px;font-weight:bold;letter-spacing:6px;color:#18181b;margin:20px 0;">${code}</div>
        <p style="color:#71717a;font-size:12px;">Ce code expire dans <strong>10 minutes</strong>. Si vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail.</p>
      </div>`,
    });
  } catch (err) {
    safeLogger.error("Failed to send 2FA OTP email", { err: err instanceof Error ? err.message : String(err) });
  }
};

export interface OrderEmailSubOrder {
  sellerId: string;
  sellerName?: string;
  subOrderId: string;
  parcelIndex?: number;
  parcelCount?: number;
  shippingTotal?: number;
  items: ReadonlyArray<{ name?: string; quantity?: number; price?: number }>;
  total: number;
}

const escapeHtml = (value: unknown): string =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export const sendOrderConfirmationEmails = async (
  buyerEmail: string,
  buyerName: string,
  orderId: string,
  grandTotal: number,
  subOrders: OrderEmailSubOrder[]
) => {
  try {
    if (!process.env.SMTP_USER) {
      if (buyerEmail && buyerEmail.trim()) {
        safeLogger.info("Mock Email Sent (SMTP not configured)", { to: buyerEmail, orderId, parcels: subOrders.length });
      }
      return;
    }

    const safeBuyerName = escapeHtml(buyerName || "Client");
    const safeOrderId = escapeHtml(orderId);
    const isMultiParcel = subOrders.length > 1;
    const parcelsHtml = subOrders
      .map((so, idx) => {
        const label = isMultiParcel ? `Colis ${so.parcelIndex || idx + 1}/${so.parcelCount || subOrders.length}` : "Colis";
        const shopLabel = escapeHtml(so.sellerName || "Boutique Partenaire");
        const safeSubRef = escapeHtml(so.subOrderId.slice(0, 8).toUpperCase());
        const itemsList = so.items.map((i) => `<li>${Number(i.quantity) || 1}x ${escapeHtml(i.name)}</li>`).join("");
        return `<div style="border:1px solid #e4e4e7;border-radius:10px;padding:12px;margin:10px 0;">
          <p style="margin:0 0 6px;"><strong>${label} — ${shopLabel}</strong> (Réf. #${safeSubRef})</p>
          <ul style="margin:0 0 6px;padding-left:18px;">${itemsList}</ul>
          <p style="margin:0;">À régler à la livraison de ce colis : <strong>${Number(so.total) || 0} DZD</strong></p>
        </div>`;
      })
      .join("");

    if (buyerEmail) {
      await transporter.sendMail({
        from: '"Olmart" <noreply@olmart.dz>',
        to: buyerEmail,
        subject: isMultiParcel
          ? `Confirmation de vos ${subOrders.length} colis séparés - Olmart`
          : `Confirmation de votre commande #${orderId} - Olmart`,
        html: `<h2>Merci pour votre commande, ${safeBuyerName} !</h2>
               ${
                 isMultiParcel
                   ? `<p>Vos articles proviennent de <strong>${subOrders.length} vendeurs différents</strong>. Chaque vendeur prépare et expédie son propre colis indépendamment :</p>${parcelsHtml}`
                   : `<p>Votre commande portant la référence <strong>#${safeOrderId}</strong> a bien été enregistrée.</p>${parcelsHtml}`
               }
               <p>Montant global cumulé : <strong>${Number(grandTotal) || 0} DZD</strong> (Paiement à la livraison).</p>
               <br/><p>L'équipe Olmart</p>`,
      });
    }

    for (const so of subOrders) {
      const userSnap = await db.collection("users").doc(so.sellerId).get();
      const sellerEmail = userSnap.data()?.email;

      if (sellerEmail) {
        const safeSubId = escapeHtml(so.subOrderId);
        const itemsHtml = so.items.map((i) => `<li>${Number(i.quantity) || 1}x ${escapeHtml(i.name)}</li>`).join("");
        await transporter.sendMail({
          from: '"Olmart" <noreply@olmart.dz>',
          to: sellerEmail,
          subject: `Nouvelle commande reçue #${so.subOrderId} - Olmart`,
          html: `<h2>Bonjour, vous avez reçu une nouvelle commande !</h2>
                 <p>La référence de votre colis est <strong>#${safeSubId}</strong>.</p>
                 <p>Vos produits commandés :</p>
                 <ul>${itemsHtml}</ul>
                 <p>Total à encaisser pour votre colis : <strong>${Number(so.total) || 0} DZD</strong>.</p>
                 <br/><p>Connectez-vous à votre espace vendeur pour préparer et expédier votre colis.</p>`,
        });
      }
    }
  } catch (err) {
    safeLogger.error("Failed to send order confirmation emails", {
      err: err instanceof Error ? err.message : String(err),
    });
  }
};
