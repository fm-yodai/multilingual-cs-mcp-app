import { vonage } from "./client.js";

export interface MakeCallParams {
  to: string;
  message: string;
  language?: string;
}

export interface MakeCallResult {
  success: boolean;
  callUuid?: string;
  error?: string;
}

export async function makeEscalationCall(
  params: MakeCallParams
): Promise<MakeCallResult> {
  const to = process.env.TEST_TO_NUMBER || params.to;
  if (process.env.TEST_TO_NUMBER) {
    console.log(`[TEST] Overriding Voice destination: ${params.to} -> ${to}`);
  }

  if (process.env.VONAGE_MOCK === "true") {
    console.log(
      `[MOCK VOICE] To: ${to}, Message: ${params.message}, Lang: ${params.language ?? "ja-JP"}`
    );
    return {
      success: true,
      callUuid: `mock-call-${Date.now()}`,
    };
  }

  try {
    const resp = await vonage.voice.createOutboundCall({
      to: [{ type: "phone", number: to }],
      from: { type: "phone", number: process.env.VONAGE_SMS_FROM! },
      ncco: [
        {
          action: "talk",
          text: params.message,
          language: params.language ?? "ja-JP",
          style: 0,
          loop: 2,
        },
      ],
    });
    return { success: true, callUuid: resp.uuid };
  } catch (err: any) {
    console.error("Voice call error:", err);
    return { success: false, error: err.message ?? "Unknown error" };
  }
}
