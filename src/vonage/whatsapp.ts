import { vonage } from "./client.js";

export interface SendWhatsAppParams {
  to: string;
  text: string;
}

export interface SendWhatsAppResult {
  success: boolean;
  messageUuid?: string;
  error?: string;
}

export async function sendWhatsApp(
  params: SendWhatsAppParams
): Promise<SendWhatsAppResult> {
  const to = process.env.TEST_TO_NUMBER || params.to;
  if (process.env.TEST_TO_NUMBER) {
    console.log(`[TEST] Overriding WhatsApp destination: ${params.to} -> ${to}`);
  }

  if (process.env.VONAGE_MOCK === "true") {
    console.log(`[MOCK WhatsApp] To: ${to}, Text: ${params.text}`);
    return {
      success: true,
      messageUuid: `mock-${Date.now()}`,
    };
  }

  try {
    const resp = await vonage.messages.send({
      messageType: "text",
      text: params.text,
      to,
      from: process.env.VONAGE_WHATSAPP_FROM!,
      channel: "whatsapp",
    });
    return { success: true, messageUuid: resp.messageUUID };
  } catch (err: any) {
    console.error("WhatsApp send error:", err);
    return { success: false, error: err.message ?? "Unknown error" };
  }
}
