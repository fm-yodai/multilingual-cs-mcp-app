import { setupApp } from "./shared/theme.ts";
import type { Ticket, Customer, NotifyChannel, NotifyResult } from "../src/types/index.ts";

interface CustomerNotifyData {
  ticket: Ticket;
  customer: Customer;
  availableChannels: NotifyChannel[];
  notifyResult?: NotifyResult;
}

const LANG_FLAGS: Record<string, string> = {
  es: "\uD83C\uDDEA\uD83C\uDDF8",
  ja: "\uD83C\uDDEF\uD83C\uDDF5",
  pt: "\uD83C\uDDE7\uD83C\uDDF7",
  ko: "\uD83C\uDDF0\uD83C\uDDF7",
  en: "\uD83C\uDDFA\uD83C\uDDF8",
};

let currentData: CustomerNotifyData | null = null;
let selectedChannel: NotifyChannel | null = null;
const sendHistory: NotifyResult[] = [];

const app = setupApp("Customer Notification");

function formatPhone(phone: string | null): string {
  if (!phone) return "-";
  return `+${phone}`;
}

function updateSendButton(): void {
  const btn = document.getElementById("btn-send") as HTMLButtonElement;
  const message = (
    document.getElementById("notify-message") as HTMLTextAreaElement
  ).value.trim();
  btn.disabled = !selectedChannel || !message;
}

function renderHistory(): void {
  const container = document.getElementById("send-history")!;
  if (sendHistory.length === 0) {
    container.innerHTML = '<div class="empty-state">No messages sent yet</div>';
    return;
  }

  container.innerHTML = sendHistory
    .map((item) => {
      const icon = item.success ? "\u2705" : "\u274C";
      const statusClass = item.success ? "status-success" : "status-failure";
      const statusText = item.success ? "Sent successfully" : "Send failed";
      const time = new Date(item.timestamp).toLocaleString();
      return `
        <div class="history-item">
          <div class="history-icon">${icon}</div>
          <div class="history-content">
            <div class="history-title ${statusClass}">${item.channel.toUpperCase()} ${statusText}</div>
            <div class="history-meta">${time}${item.messageId ? ` | ID: ${item.messageId}` : ""}${item.error ? ` | Error: ${item.error}` : ""}</div>
          </div>
        </div>
      `;
    })
    .join("");
}

function render(data: CustomerNotifyData): void {
  const { ticket, customer, availableChannels, notifyResult } = data;

  document.getElementById("loading")!.style.display = "none";
  document.getElementById("content")!.style.display = "block";

  // Ticket ID
  document.getElementById("notify-ticket-id")!.textContent =
    `Ticket ${ticket.id}`;

  // Customer info
  document.getElementById("notify-customer-name")!.textContent = customer.name;
  const planEl = document.getElementById("notify-customer-plan")!;
  planEl.innerHTML = `<span class="badge badge-${customer.plan}">${customer.plan}</span>`;
  document.getElementById("notify-customer-phone")!.textContent =
    formatPhone(customer.phone);
  document.getElementById("notify-customer-whatsapp")!.textContent =
    customer.whatsapp ? `${formatPhone(customer.whatsapp)} \u2705` : "- \u274C";

  const langFlag = LANG_FLAGS[customer.language] ?? "";
  document.getElementById("notify-customer-lang")!.textContent =
    `${langFlag} ${customer.language}`;

  // Channel buttons
  const channels: NotifyChannel[] = ["sms", "whatsapp", "voice"];
  channels.forEach((ch) => {
    const btn = document.getElementById(`ch-${ch}`) as HTMLButtonElement;
    const available = availableChannels.includes(ch);
    btn.disabled = !available;
    if (!available) {
      btn.classList.remove("active");
    }
  });

  // Add notify result to history
  if (notifyResult) {
    sendHistory.unshift(notifyResult);
    renderHistory();
  }

  updateSendButton();
}

app.ontoolresult = (result) => {
  const data = result.structuredContent as unknown as CustomerNotifyData;
  currentData = data;
  render(data);
};

// Channel selection
document.querySelectorAll(".toggle-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const el = btn as HTMLButtonElement;
    if (el.disabled) return;

    document
      .querySelectorAll(".toggle-btn")
      .forEach((b) => b.classList.remove("active"));
    el.classList.add("active");
    selectedChannel = el.dataset.channel as NotifyChannel;
    updateSendButton();
  });
});

// Message textarea
const messageInput = document.getElementById(
  "notify-message"
) as HTMLTextAreaElement;
messageInput.addEventListener("input", () => {
  document.getElementById("char-count")!.textContent = String(
    messageInput.value.length
  );
  updateSendButton();
});

// Send button
document.getElementById("btn-send")!.addEventListener("click", async () => {
  if (!currentData || !selectedChannel) return;
  const message = messageInput.value.trim();
  if (!message) return;

  const btn = document.getElementById("btn-send") as HTMLButtonElement;
  btn.disabled = true;
  btn.textContent = "Sending...";

  try {
    const result = await app.callServerTool({
      name: "send_customer_notify",
      arguments: {
        ticketId: currentData.ticket.id,
        channel: selectedChannel,
        message,
      },
    });

    // Process the return value to update UI directly
    // (ontoolresult won't fire for app-initiated callServerTool calls)
    const data = (result as { structuredContent?: unknown }).structuredContent as CustomerNotifyData | undefined;
    if (data) {
      currentData = data;
      render(data);
    } else if (result.content) {
      // Fallback: show text result in send history
      const text = result.content
        .filter((c): c is { type: "text"; text: string } => c.type === "text")
        .map((c) => c.text)
        .join("\n");
      const fallbackResult: NotifyResult = {
        success: !result.isError,
        channel: selectedChannel,
        timestamp: new Date().toISOString(),
        error: result.isError ? text : undefined,
      };
      sendHistory.unshift(fallbackResult);
      renderHistory();
    }
  } catch (e) {
    console.error("Failed to send notification:", e);
    const errorResult: NotifyResult = {
      success: false,
      channel: selectedChannel,
      timestamp: new Date().toISOString(),
      error: e instanceof Error ? e.message : "Unknown error",
    };
    sendHistory.unshift(errorResult);
    renderHistory();
  } finally {
    btn.textContent = "Send";
    updateSendButton();
  }
});

app.connect();
