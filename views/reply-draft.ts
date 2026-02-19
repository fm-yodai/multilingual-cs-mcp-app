import { setupApp } from "./shared/theme.ts";
import type { Ticket } from "../src/types/index.ts";

interface DraftData {
  ticket: Ticket;
  draft: {
    targetLang: string;
    text: string;
    backTranslation: string;
  };
  toneOptions?: string[];
}

const LANG_NAMES: Record<string, string> = {
  es: "Espanol",
  ja: "Japanese",
  pt: "Portugues",
  ko: "Korean",
  en: "English",
};

let currentData: DraftData | null = null;
const app = setupApp("Reply Draft");

app.ontoolresult = (result) => {
  const data = result.structuredContent as unknown as DraftData;
  currentData = data;

  document.getElementById("loading")!.style.display = "none";
  document.getElementById("content")!.style.display = "block";

  const { ticket, draft, toneOptions } = data;

  // Header meta
  document.getElementById("draft-meta")!.textContent =
    `${ticket.id} \u2192 ${draft.targetLang}`;

  // Tone display
  const toneDisplay = document.getElementById("tone-display")!;
  if (toneOptions && toneOptions.length > 0) {
    toneDisplay.innerHTML = toneOptions
      .map(
        (t, i) =>
          `<span class="${i === 0 ? "active-tone" : ""}">${t}</span>`
      )
      .join(" | ");
  } else {
    toneDisplay.innerHTML =
      '<span class="active-tone">Formal</span> | <span>Friendly</span>';
  }

  // Draft
  const langName = LANG_NAMES[draft.targetLang] ?? draft.targetLang;
  document.getElementById("draft-lang-label")!.textContent =
    `Draft (${langName})`;

  const textarea = document.getElementById(
    "draft-textarea"
  ) as HTMLTextAreaElement;
  textarea.value = draft.text;

  // Back-translation
  document.getElementById("back-translation")!.textContent =
    draft.backTranslation || "(Back-translation not available)";
};

// Reply to ticket
document
  .getElementById("btn-send-reply")!
  .addEventListener("click", async () => {
    if (!currentData) return;
    const btn = document.getElementById("btn-send-reply") as HTMLButtonElement;
    btn.disabled = true;
    btn.textContent = "Sending...";
    try {
      const textarea = document.getElementById(
        "draft-textarea"
      ) as HTMLTextAreaElement;
      await app.sendMessage({
        role: "user",
        content: [
          {
            type: "text",
            text: `Please send this reply to ticket ${currentData.ticket.id}:\n\n${textarea.value}`,
          },
        ],
      });
    } catch (e) {
      console.error("Failed to send reply:", e);
    } finally {
      btn.disabled = false;
      btn.textContent = "Reply to ticket";
    }
  });

// Send SMS notification
document
  .getElementById("btn-send-sms")!
  .addEventListener("click", async () => {
    if (!currentData) return;
    const btn = document.getElementById("btn-send-sms") as HTMLButtonElement;
    btn.disabled = true;
    btn.textContent = "Sending SMS...";
    try {
      const textarea = document.getElementById(
        "draft-textarea"
      ) as HTMLTextAreaElement;
      const result = await app.callServerTool({
        name: "send_customer_notify",
        arguments: {
          ticketId: currentData.ticket.id,
          channel: "sms",
          message: textarea.value,
        },
      });
      const text = result.content
        ?.filter((c): c is { type: "text"; text: string } => c.type === "text")
        .map((c) => c.text)
        .join("\n") ?? "";
      btn.textContent = result.isError ? "SMS Failed" : "SMS Sent!";
      setTimeout(() => { btn.textContent = "Also send SMS"; }, 2000);
      if (text) console.log("SMS result:", text);
    } catch (e) {
      console.error("Failed to send SMS:", e);
      btn.textContent = "SMS Failed";
      setTimeout(() => { btn.textContent = "Also send SMS"; }, 2000);
    } finally {
      btn.disabled = false;
    }
  });

// Discard
document
  .getElementById("btn-discard")!
  .addEventListener("click", async () => {
    const btn = document.getElementById("btn-discard") as HTMLButtonElement;
    btn.disabled = true;
    try {
      await app.sendMessage({
        role: "user",
        content: [
          {
            type: "text",
            text: "Draft has been discarded.",
          },
        ],
      });
    } catch (e) {
      console.error("Failed to discard:", e);
    } finally {
      btn.disabled = false;
    }
  });

app.connect();
