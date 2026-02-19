import { vonage } from "./client.js";

export interface SendSmsParams {
  to: string;
  text: string;
  from?: string;
}

export interface SendSmsResult {
  success: boolean;
  messageUuid?: string;
  error?: string;
}

export async function sendSms(params: SendSmsParams): Promise<SendSmsResult> {
  const to = process.env.TEST_TO_NUMBER || params.to;
  if (process.env.TEST_TO_NUMBER) {
    console.log(`[TEST] Overriding SMS destination: ${params.to} -> ${to}`);
  }

  if (process.env.VONAGE_MOCK === "true") {
    console.log(`[MOCK SMS] To: ${to}, Text: ${params.text}`);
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
      from: params.from ?? process.env.VONAGE_SMS_FROM!,
      channel: "sms",
    });
    return { success: true, messageUuid: resp.messageUUID };
  } catch (err: any) {
    console.error("SMS send error:", err);
    return { success: false, error: err.message ?? "Unknown error" };
  }
}
