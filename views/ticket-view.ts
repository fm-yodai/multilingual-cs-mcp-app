import { setupApp } from "./shared/theme.ts";
import type { Ticket, Customer, NotifyChannel } from "../src/types/index.ts";

interface TranslationResult {
  original: string;
  originalLanguage: string;
  translated: string;
  targetLanguage: string;
  backTranslation: string;
}

interface TicketViewData {
  ticket: Ticket;
  customer: Customer;
  translation: TranslationResult | null;
}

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

const LANG_FLAGS: Record<string, string> = {
  es: "\uD83C\uDDEA\uD83C\uDDF8",
  ja: "\uD83C\uDDEF\uD83C\uDDF5",
  pt: "\uD83C\uDDE7\uD83C\uDDF7",
  ko: "\uD83C\uDDF0\uD83C\uDDF7",
  en: "\uD83C\uDDFA\uD83C\uDDF8",
};

function getSentimentEmoji(score: number): string {
  if (score <= -0.7) return "\uD83D\uDE21";
  if (score <= -0.3) return "\uD83D\uDE1F";
  if (score <= 0.3) return "\uD83D\uDE10";
  if (score <= 0.7) return "\uD83D\uDE42";
  return "\uD83D\uDE0A";
}

let currentData: TicketViewData | null = null;
let currentDraft: DraftData | null = null;
let inlineSelectedChannel: NotifyChannel | null = null;

const app = setupApp("Ticket View");

app.ontoolresult = (result) => {
  const data = result.structuredContent as unknown as TicketViewData;
  currentData = data;

  document.getElementById("loading")!.style.display = "none";
  document.getElementById("content")!.style.display = "block";

  const { ticket, customer, translation } = data;

  // Header
  document.getElementById("ticket-title")!.textContent =
    `${LANG_FLAGS[ticket.language] ?? ""} Ticket ${ticket.id}`;

  const badge = document.getElementById("priority-badge")!;
  badge.textContent = ticket.priority.toUpperCase();
  badge.className = `badge badge-${ticket.priority}`;

  // Original text
  const langName = LANG_NAMES[ticket.language] ?? ticket.language;
  document.getElementById("original-lang-label")!.textContent =
    `Original (${langName})`;
  document.getElementById("original-text")!.textContent = ticket.body;

  // Translation
  if (translation && translation.translated) {
    document.getElementById("translated-text")!.textContent =
      translation.translated;
  } else if (ticket.language === "ja") {
    document.getElementById("translated-text")!.textContent = ticket.body;
  } else {
    document.getElementById("translated-text")!.textContent =
      "(Translation not available)";
  }

  // Customer info
  document.getElementById("customer-name")!.textContent = customer.name;

  const planEl = document.getElementById("customer-plan")!;
  planEl.innerHTML = `<span class="badge badge-${customer.plan}">${customer.plan}</span>`;

  document.getElementById("customer-ltv")!.textContent =
    `$${customer.ltv.toLocaleString()}`;
  document.getElementById("customer-contacts")!.textContent =
    `${ticket.previousContacts} times`;

  const sentimentEl = document.getElementById("customer-sentiment")!;
  sentimentEl.textContent =
    `${ticket.sentimentScore.toFixed(2)} ${getSentimentEmoji(ticket.sentimentScore)}`;

  // Risk detection
  const risks: string[] = [];
  if (ticket.tags.includes("legal_mention")) {
    risks.push("Legal action / regulatory authority mentioned");
  }
  if (ticket.previousContacts >= 3) {
    risks.push(`${ticket.previousContacts} previous contacts (repeat issue)`);
  }
  if (ticket.sentimentScore < -0.7) {
    risks.push("Very negative sentiment score");
  }

  const riskSection = document.getElementById("risk-section")!;
  const riskList = document.getElementById("risk-list")!;
  if (risks.length > 0) {
    riskSection.style.display = "block";
    riskList.innerHTML = risks
      .map((r) => `<li class="risk-item">${r}</li>`)
      .join("");
  } else {
    riskSection.style.display = "none";
  }
};

// ---- Reply button: callServerTool + inline display ----
document.getElementById("btn-reply")!.addEventListener("click", async () => {
  if (!currentData) return;
  const btn = document.getElementById("btn-reply") as HTMLButtonElement;
  btn.disabled = true;
  btn.textContent = "Loading...";
  try {
    const result = await app.callServerTool({
      name: "draft_reply",
      arguments: { ticketId: currentData.ticket.id },
    });
    if (result.isError) {
      console.error("draft_reply error:", result.content);
      return;
    }
    const data = (result as { structuredContent?: unknown })
      .structuredContent as DraftData | undefined;
    if (data) {
      currentDraft = data;
      showReplyPanel(data);
    }
  } catch (e) {
    console.error("Failed to load reply draft:", e);
  } finally {
    btn.disabled = false;
    btn.textContent = "Reply";
  }
});

function showReplyPanel(data: DraftData): void {
  const panel = document.getElementById("reply-panel")!;
  panel.style.display = "block";
  document.getElementById("notify-panel")!.style.display = "none";

  const langName = LANG_NAMES[data.draft.targetLang] ?? data.draft.targetLang;
  document.getElementById("reply-lang-label")!.textContent = `Draft (${langName})`;

  const textarea = document.getElementById("reply-textarea") as HTMLTextAreaElement;
  textarea.value = data.draft.text;

  document.getElementById("reply-back-translation")!.textContent =
    data.draft.backTranslation || "(Back-translation not available)";
}

// Close reply panel
document.getElementById("btn-close-reply")!.addEventListener("click", () => {
  document.getElementById("reply-panel")!.style.display = "none";
});

// Send Reply button
document.getElementById("btn-send-reply")!.addEventListener("click", async () => {
  if (!currentDraft) return;
  const btn = document.getElementById("btn-send-reply") as HTMLButtonElement;
  btn.disabled = true;
  btn.textContent = "Sending...";
  try {
    const textarea = document.getElementById("reply-textarea") as HTMLTextAreaElement;
    await app.sendMessage({
      role: "user",
      content: [
        {
          type: "text",
          text: `Please send this reply to ticket ${currentDraft.ticket.id}:\n\n${textarea.value}`,
        },
      ],
    });
  } catch (e) {
    console.error("Failed to send reply:", e);
  } finally {
    btn.disabled = false;
    btn.textContent = "Send Reply";
  }
});

// Also send SMS button (in reply panel)
document.getElementById("btn-send-sms")!.addEventListener("click", async () => {
  if (!currentDraft) return;
  const btn = document.getElementById("btn-send-sms") as HTMLButtonElement;
  btn.disabled = true;
  btn.textContent = "Sending SMS...";
  try {
    const textarea = document.getElementById("reply-textarea") as HTMLTextAreaElement;
    const result = await app.callServerTool({
      name: "send_customer_notify",
      arguments: {
        ticketId: currentDraft.ticket.id,
        channel: "sms",
        message: textarea.value,
      },
    });
    btn.textContent = result.isError ? "SMS Failed" : "SMS Sent!";
    setTimeout(() => { btn.textContent = "Also send SMS"; }, 2000);
  } catch (e) {
    console.error("Failed to send SMS:", e);
    btn.textContent = "SMS Failed";
    setTimeout(() => { btn.textContent = "Also send SMS"; }, 2000);
  } finally {
    btn.disabled = false;
  }
});

// ---- Notify button: callServerTool + inline display ----
document.getElementById("btn-notify")!.addEventListener("click", async () => {
  if (!currentData) return;
  const btn = document.getElementById("btn-notify") as HTMLButtonElement;
  btn.disabled = true;
  btn.textContent = "Loading...";
  try {
    const result = await app.callServerTool({
      name: "send_customer_notify",
      arguments: { ticketId: currentData.ticket.id },
    });
    if (result.isError) {
      console.error("send_customer_notify error:", result.content);
      return;
    }
    const data = (result as { structuredContent?: unknown }).structuredContent as
      | { availableChannels: NotifyChannel[] }
      | undefined;
    if (data) {
      showNotifyPanel(data.availableChannels);
    }
  } catch (e) {
    console.error("Failed to load notification:", e);
  } finally {
    btn.disabled = false;
    btn.textContent = "Send Notification";
  }
});

function showNotifyPanel(channels: NotifyChannel[]): void {
  const panel = document.getElementById("notify-panel")!;
  panel.style.display = "block";
  document.getElementById("reply-panel")!.style.display = "none";

  // Enable/disable channel buttons
  (["sms", "whatsapp"] as const).forEach((ch) => {
    const btn = document.getElementById(`inline-ch-${ch}`) as HTMLButtonElement;
    btn.disabled = !channels.includes(ch);
    btn.classList.remove("active");
  });
  inlineSelectedChannel = null;
  (document.getElementById("btn-inline-send") as HTMLButtonElement).disabled = true;
  document.getElementById("inline-notify-result")!.textContent = "";
}

// Close notify panel
document.getElementById("btn-close-notify")!.addEventListener("click", () => {
  document.getElementById("notify-panel")!.style.display = "none";
});

// Inline channel selection
document.querySelectorAll("#notify-panel .toggle-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const el = btn as HTMLButtonElement;
    if (el.disabled) return;
    document.querySelectorAll("#notify-panel .toggle-btn").forEach((b) =>
      b.classList.remove("active")
    );
    el.classList.add("active");
    inlineSelectedChannel = el.dataset.channel as NotifyChannel;
    updateInlineSendButton();
  });
});

// Inline message input
const inlineMessageInput = document.getElementById("inline-notify-message") as HTMLTextAreaElement;
inlineMessageInput.addEventListener("input", updateInlineSendButton);

function updateInlineSendButton(): void {
  const btn = document.getElementById("btn-inline-send") as HTMLButtonElement;
  const message = inlineMessageInput.value.trim();
  btn.disabled = !inlineSelectedChannel || !message;
}

// Inline send button
document.getElementById("btn-inline-send")!.addEventListener("click", async () => {
  if (!currentData || !inlineSelectedChannel) return;
  const message = inlineMessageInput.value.trim();
  if (!message) return;

  const btn = document.getElementById("btn-inline-send") as HTMLButtonElement;
  btn.disabled = true;
  btn.textContent = "Sending...";
  try {
    const result = await app.callServerTool({
      name: "send_customer_notify",
      arguments: {
        ticketId: currentData.ticket.id,
        channel: inlineSelectedChannel,
        message,
      },
    });
    const resultEl = document.getElementById("inline-notify-result")!;
    const text = result.content
      ?.filter((c): c is { type: "text"; text: string } => c.type === "text")
      .map((c) => c.text)
      .join("\n") ?? "";
    resultEl.textContent = result.isError ? `Error: ${text}` : `Sent: ${text}`;
    resultEl.style.color = result.isError ? "var(--danger)" : "var(--success)";
  } catch (e) {
    const resultEl = document.getElementById("inline-notify-result")!;
    resultEl.textContent = `Error: ${e instanceof Error ? e.message : "Unknown error"}`;
    resultEl.style.color = "var(--danger)";
  } finally {
    btn.textContent = "Send";
    updateInlineSendButton();
  }
});

// ---- Escalate button: sendMessage ----
document
  .getElementById("btn-escalate")!
  .addEventListener("click", async () => {
    if (!currentData) return;
    const btn = document.getElementById("btn-escalate") as HTMLButtonElement;
    btn.disabled = true;
    btn.textContent = "Escalating...";
    try {
      const ticket = currentData.ticket;
      await app.sendMessage({
        role: "user",
        content: [
          {
            type: "text",
            text: `Please escalate ticket ${ticket.id}. Customer: ${currentData.customer.name}. Subject: ${ticket.subject}. Reason: High priority with risk factors detected.`,
          },
        ],
      });
    } catch (e) {
      console.error("Failed to escalate:", e);
    } finally {
      btn.disabled = false;
      btn.textContent = "Escalate";
    }
  });

app.connect();
