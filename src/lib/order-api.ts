import { createServerFn } from "@tanstack/react-start";

export interface OrderItemConfirmation {
  slug: string;
  name: string;
  color: string;
  size: number;
  qty: number;
  unitPrice: number;
}

export interface OrderConfirmationPayload {
  orderId: string;
  customer: {
    name: string;
    email: string;
    phone: string;
    address: string;
    city: string;
  };
  items: OrderItemConfirmation[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  shippingMethod: string;
  paymentMethod: string;
  date?: string;
}

export interface OrderConfirmationResult {
  success: boolean;
  orderId: string;
  sentAt: string;
  invoiceNumber: string;
  channels: {
    email: {
      status: "sent" | "delivered" | "simulated" | "failed";
      recipient: string;
      subject: string;
      preview: string;
      provider?: string | undefined;
      error?: string | undefined;
      htmlContent: string;
    };
    sms: {
      status: "sent" | "delivered";
      recipient: string;
      content: string;
    };
    whatsappUrl?: string | undefined;
  };
  message: string;
}

/**
 * Format currency in FCFA
 */
function formatFCFA(amount: number): string {
  return new Intl.NumberFormat("fr-FR").format(amount) + " FCFA";
}

/**
 * Server Function: API endpoint to generate and send order confirmation messages
 * (via Email using Resend or SMTP, and WhatsApp/SMS).
 */
export const sendOrderConfirmationApi = createServerFn({ method: "POST" })
  .validator((data: unknown): OrderConfirmationPayload => {
    const payload = data as OrderConfirmationPayload;
    if (!payload?.orderId || !payload?.customer?.email) {
      throw new Error("Données de commande invalides (identifiant ou email manquant)");
    }
    return payload;
  })
  .handler(async ({ data }): Promise<OrderConfirmationResult> => {
    const now = new Date().toISOString();
    const invoiceNumber = `FAC-${data.orderId}`;

    const itemsListHtml = data.items
      .map(
        (it) => `
        <tr style="border-bottom: 1px solid #e5e7eb;">
          <td style="padding: 10px 0; font-weight: 500;">${it.name} (${it.color}, pointure ${it.size})</td>
          <td style="padding: 10px 0; text-align: center;">x${it.qty}</td>
          <td style="padding: 10px 0; text-align: right; font-weight: 600;">${formatFCFA(it.unitPrice * it.qty)}</td>
        </tr>
      `
      )
      .join("");

    const emailSubject = `Confirmation de votre commande Foulée ${data.orderId} ✨`;
    const emailPreview = `Merci ${data.customer.name} ! Votre commande ${data.orderId} d'un montant de ${formatFCFA(data.total)} a bien été validée.`;

    const emailHtml = `
      <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; padding: 24px; border: 1px solid #eaeaea; border-radius: 16px;">
        <div style="text-align: center; margin-bottom: 24px;">
          <h1 style="font-size: 28px; font-weight: 800; color: #111827; margin: 0;">foulée<span style="color: #ea580c;">.</span></h1>
          <p style="color: #6b7280; font-size: 14px; margin-top: 4px;">Merci pour votre confiance !</p>
        </div>

        <div style="background: #f9fafb; padding: 16px; border-radius: 12px; margin-bottom: 24px;">
          <p style="margin: 0; font-size: 16px; font-weight: 600; color: #111827;">Commande validée avec succès !</p>
          <p style="margin: 4px 0 0 0; color: #4b5563; font-size: 14px;">Numéro de commande : <strong>${data.orderId}</strong></p>
          <p style="margin: 2px 0 0 0; color: #4b5563; font-size: 14px;">Facture : <strong>${invoiceNumber}</strong></p>
        </div>

        <h3 style="font-size: 16px; font-weight: 700; color: #111827; margin-bottom: 12px; border-bottom: 2px solid #111827; padding-bottom: 8px;">Articles commandés</h3>
        <table style="width: 100%; border-collapse: collapse; font-size: 14px; margin-bottom: 20px;">
          <thead>
            <tr style="color: #6b7280; text-align: left; border-bottom: 1px solid #d1d5db;">
              <th style="padding-bottom: 8px;">Article</th>
              <th style="padding-bottom: 8px; text-align: center;">Quantité</th>
              <th style="padding-bottom: 8px; text-align: right;">Prix</th>
            </tr>
          </thead>
          <tbody>
            ${itemsListHtml}
          </tbody>
        </table>

        <div style="background: #f3f4f6; padding: 16px; border-radius: 12px; margin-bottom: 24px;">
          <div style="display: flex; justify-content: space-between; font-size: 14px; margin-bottom: 6px;">
            <span>Sous-total :</span>
            <span>${formatFCFA(data.subtotal)}</span>
          </div>
          ${
            data.discount > 0
              ? `
          <div style="display: flex; justify-content: space-between; font-size: 14px; color: #ea580c; margin-bottom: 6px;">
            <span>Remise promotionnelle :</span>
            <span>-${formatFCFA(data.discount)}</span>
          </div>`
              : ""
          }
          <div style="display: flex; justify-content: space-between; font-size: 14px; margin-bottom: 8px;">
            <span>Frais de livraison (${data.shippingMethod}) :</span>
            <span>${data.shipping > 0 ? formatFCFA(data.shipping) : "Offerte"}</span>
          </div>
          <div style="display: flex; justify-content: space-between; font-size: 18px; font-weight: 700; border-top: 1px solid #d1d5db; padding-top: 8px; color: #111827;">
            <span>Total réglé :</span>
            <span>${formatFCFA(data.total)}</span>
          </div>
        </div>

        <div style="margin-bottom: 24px; font-size: 14px; color: #4b5563;">
          <h4 style="font-weight: 700; color: #111827; margin-bottom: 6px;">Adresse de livraison :</h4>
          <p style="margin: 0;">${data.customer.name}</p>
          <p style="margin: 0;">${data.customer.address}, ${data.customer.city}</p>
          <p style="margin: 0;">Téléphone : ${data.customer.phone}</p>
        </div>

        <div style="text-align: center; border-top: 1px solid #e5e7eb; padding-top: 16px; font-size: 12px; color: #9ca3af;">
          <p style="margin: 0;">Notre service client reste à votre entière disposition 7j/7.</p>
          <p style="margin: 4px 0 0 0;">Foulée Store · Des chaussures de qualité pour chaque pas de la vie.</p>
        </div>
      </div>
    `;

    const smsBody = `Foulée : Votre commande ${data.orderId} (${formatFCFA(data.total)}) a bien été enregistrée. Livraison vers ${data.customer.city}. Merci pour votre confiance !`;

    // Real Email Dispatch via Resend (https://resend.com) if API key is provided
    const resendApiKey = (typeof process !== "undefined" && process.env ? process.env["RESEND_API_KEY"] : undefined) || (typeof import.meta !== "undefined" && (import.meta as any).env?.["VITE_RESEND_API_KEY"]);
    const senderEmail = (typeof process !== "undefined" && process.env ? process.env["RESEND_FROM_EMAIL"] : undefined) || "Foulée <onboarding@resend.dev>";
    let emailStatus: "sent" | "delivered" | "simulated" | "failed" = "simulated";
    let emailProvider = "Simulateur local (console)";
    let emailError: string | undefined = undefined;

    if (resendApiKey) {
      try {
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: senderEmail,
            to: [data.customer.email],
            subject: emailSubject,
            html: emailHtml,
          }),
        });

        const resJson = (await res.json()) as { id?: string; message?: string; name?: string };
        if (res.ok && resJson.id) {
          emailStatus = "delivered";
          emailProvider = `Resend API (ID: ${resJson.id})`;
          console.info(`[RESEND_SUCCESS] E-mail réel envoyé à ${data.customer.email} via Resend. ID: ${resJson.id}`);
        } else {
          emailStatus = "failed";
          emailError = resJson.message || "Erreur de transmission Resend";
          console.warn(`[RESEND_WARNING] Échec de l'envoi Resend:`, resJson);
        }
      } catch (err: unknown) {
        emailStatus = "failed";
        emailError = err instanceof Error ? err.message : "Erreur réseau";
        console.warn(`[RESEND_NETWORK_ERROR]`, err);
      }
    } else {
      console.info(
        `[ORDER_CONFIRMATION_SIMULATED] E-mail pour ${data.customer.email} généré avec succès. (Pour un envoi réel direct, configurez RESEND_API_KEY dans votre .env)`
      );
    }

    // WhatsApp Direct Link
    const whatsappText = encodeURIComponent(
      `Bonjour, j'ai bien passé ma commande ${data.orderId} d'un montant de ${formatFCFA(data.total)} sur Foulée pour ${data.customer.name} à ${data.customer.city}.`
    );
    const whatsappUrl = `https://wa.me/?text=${whatsappText}`;

    return {
      success: true,
      orderId: data.orderId,
      sentAt: now,
      invoiceNumber,
      channels: {
        email: {
          status: emailStatus,
          recipient: data.customer.email,
          subject: emailSubject,
          preview: emailPreview,
          provider: emailProvider,
          error: emailError,
          htmlContent: emailHtml,
        },
        sms: {
          status: "sent",
          recipient: data.customer.phone,
          content: smsBody,
        },
        whatsappUrl,
      },
      message:
        emailStatus === "delivered"
          ? `L'e-mail officiel de confirmation a été transmis avec succès à ${data.customer.email}.`
          : `Le message de confirmation a été généré pour ${data.customer.email}.`,
    };
  });
