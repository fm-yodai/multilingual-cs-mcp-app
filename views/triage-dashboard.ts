import { setupApp } from "./shared/theme.ts";
import type { Ticket, Customer, TriageLevel } from "../src/types/index.ts";

interface TriageTicket {
  ticketId: string;
  level: TriageLevel;
  reasons: string[];
  score: number;
  language?: string;
  customerName?: string;
  subject?: string;
}

interface TriageDashboardData {
  tickets: TriageTicket[];
  stats?: { total: number; red: number; yellow: number; green: number };
}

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

const LANG_FLAGS: Record<string, string> = {
  es: "\uD83C\uDDEA\uD83C\uDDF8",
  ja: "\uD83C\uDDEF\uD83C\uDDF5",
  pt: "\uD83C\uDDE7\uD83C\uDDF7",
  ko: "\uD83C\uDDF0\uD83C\uDDF7",
  en: "\uD83C\uDDFA\uD83C\uDDF8",
};

const LANG_NAMES: Record<string, string> = {
  es: "Espanol",
  ja: "Japanese",
  pt: "Portugues",
  ko: "Korean",
  en: "English",
};

const LEVEL_CONFIG = {
  red: { label: "CRITICAL", icon: "\uD83D\uDD34", headerClass: "triage-header-red" },
  yellow: { label: "ATTENTION", icon: "\uD83D\uDFE1", headerClass: "triage-header-yellow" },
  green: { label: "NORMAL", icon: "\uD83D\uDFE2", headerClass: "triage-header-green" },
};

function getSentimentEmoji(score: number): string {
  if (score <= -0.7) return "\uD83D\uDE21";
  if (score <= -0.3) return "\uD83D\uDE1F";
  if (score <= 0.3) return "\uD83D\uDE10";
  if (score <= 0.7) return "\uD83D\uDE42";
  return "\uD83D\uDE0A";
}

function renderTicketCard(ticket: TriageTicket): string {
  const flag = LANG_FLAGS[ticket.language ?? ""] ?? "";
  const lang = ticket.language?.toUpperCase() ?? "";
  return `
    <div class="triage-card">
      <div class="triage-card-top">
        <span class="ticket-id">${ticket.ticketId}</span>
        <span class="lang-badge">${flag} ${lang}</span>
        <span style="flex:1;"></span>
        <span class="triage-score">Score: ${ticket.score}</span>
      </div>
      ${ticket.customerName ? `<div style="font-size:13px;font-weight:500;margin-bottom:4px;">${ticket.customerName}</div>` : ""}
      ${ticket.subject ? `<div class="triage-card-subject">${ticket.subject}</div>` : ""}
      ${
        ticket.reasons.length > 0
          ? `<ul class="triage-card-reasons">${ticket.reasons.map((r) => `<li>${r}</li>`).join("")}</ul>`
          : ""
      }
      <div class="btn-group">
        <button class="btn btn-sm btn-view" data-ticket-id="${ticket.ticketId}">View details</button>
        <button class="btn btn-sm btn-danger btn-escalate" data-ticket-id="${ticket.ticketId}" data-subject="${ticket.subject ?? ""}">Escalate</button>
      </div>
    </div>
  `;
}

function renderSection(
  containerId: string,
  level: TriageLevel,
  tickets: TriageTicket[]
): void {
  const container = document.getElementById(containerId)!;
  const config = LEVEL_CONFIG[level];

  if (tickets.length === 0) {
    container.style.display = "none";
    return;
  }

  container.innerHTML = `
    <div class="triage-header ${config.headerClass}">
      ${config.icon} ${config.label} (${tickets.length})
    </div>
    ${tickets.map(renderTicketCard).join("")}
  `;
}

// ---- Detail view rendering ----

function showDetailView(data: TicketViewData): void {
  document.getElementById("list-view")!.style.display = "none";
  document.getElementById("detail-view")!.style.display = "block";

  const { ticket, customer, translation } = data;

  // Header
  document.getElementById("detail-ticket-title")!.textContent =
    `${LANG_FLAGS[ticket.language] ?? ""} Ticket ${ticket.id}`;

  const badge = document.getElementById("detail-priority-badge")!;
  badge.textContent = ticket.priority.toUpperCase();
  badge.className = `badge badge-${ticket.priority}`;

  // Original text
  const langName = LANG_NAMES[ticket.language] ?? ticket.language;
  document.getElementById("detail-original-lang-label")!.textContent =
    `Original (${langName})`;
  document.getElementById("detail-original-text")!.textContent = ticket.body;

  // Translation
  if (translation && translation.translated) {
    document.getElementById("detail-translated-text")!.textContent =
      translation.translated;
  } else if (ticket.language === "ja") {
    document.getElementById("detail-translated-text")!.textContent = ticket.body;
  } else {
    document.getElementById("detail-translated-text")!.textContent =
      "(Translation not available)";
  }

  // Customer info
  document.getElementById("detail-customer-name")!.textContent = customer.name;
  document.getElementById("detail-customer-plan")!.innerHTML =
    `<span class="badge badge-${customer.plan}">${customer.plan}</span>`;
  document.getElementById("detail-customer-ltv")!.textContent =
    `$${customer.ltv.toLocaleString()}`;
  document.getElementById("detail-customer-contacts")!.textContent =
    `${ticket.previousContacts} times`;
  document.getElementById("detail-customer-sentiment")!.textContent =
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

  const riskSection = document.getElementById("detail-risk-section")!;
  const riskList = document.getElementById("detail-risk-list")!;
  if (risks.length > 0) {
    riskSection.style.display = "block";
    riskList.innerHTML = risks
      .map((r) => `<li class="risk-item">${r}</li>`)
      .join("");
  } else {
    riskSection.style.display = "none";
  }
}

function showListView(): void {
  document.getElementById("detail-view")!.style.display = "none";
  document.getElementById("list-view")!.style.display = "block";
}

// ---- App setup ----

let currentDetailTicketId: string | null = null;
const app = setupApp("Triage Dashboard");

app.ontoolresult = (result) => {
  const data = result.structuredContent as unknown as TriageDashboardData;

  document.getElementById("loading")!.style.display = "none";
  document.getElementById("content")!.style.display = "block";

  const total = data.tickets.length;
  document.getElementById("triage-stats")!.textContent =
    `${total} tickets / Open`;

  const red = data.tickets.filter((t) => t.level === "red");
  const yellow = data.tickets.filter((t) => t.level === "yellow");
  const green = data.tickets.filter((t) => t.level === "green");

  renderSection("triage-red", "red", red);
  renderSection("triage-yellow", "yellow", yellow);
  renderSection("triage-green", "green", green);

  // Attach event listeners for View details buttons
  document.querySelectorAll(".btn-view").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const el = btn as HTMLButtonElement;
      const ticketId = el.dataset.ticketId!;
      el.disabled = true;
      el.textContent = "Loading...";
      try {
        const result = await app.callServerTool({
          name: "view_ticket",
          arguments: { ticketId },
        });
        if (result.isError) {
          console.error("view_ticket error:", result.content);
          return;
        }
        const ticketData = (result as { structuredContent?: unknown })
          .structuredContent as TicketViewData | undefined;
        if (ticketData) {
          currentDetailTicketId = ticketId;
          showDetailView(ticketData);
        }
      } catch (e) {
        console.error("Failed to view ticket:", e);
      } finally {
        el.disabled = false;
        el.textContent = "View details";
      }
    });
  });

  // Attach event listeners for Escalate buttons
  document.querySelectorAll(".btn-escalate").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const el = btn as HTMLButtonElement;
      const ticketId = el.dataset.ticketId!;
      const subject = el.dataset.subject ?? "";
      el.disabled = true;
      el.textContent = "Escalating...";
      try {
        await app.sendMessage({
          role: "user",
          content: [
            {
              type: "text",
              text: `Please escalate ticket ${ticketId}. Subject: ${subject}`,
            },
          ],
        });
      } catch (e) {
        console.error("Failed to escalate:", e);
      } finally {
        el.disabled = false;
        el.textContent = "Escalate";
      }
    });
  });
};

// Back button
document.getElementById("btn-back")!.addEventListener("click", () => {
  showListView();
});

// Detail view: Reply button
document.getElementById("detail-btn-reply")!.addEventListener("click", async () => {
  if (!currentDetailTicketId) return;
  const btn = document.getElementById("detail-btn-reply") as HTMLButtonElement;
  btn.disabled = true;
  btn.textContent = "Loading...";
  try {
    await app.sendMessage({
      role: "user",
      content: [
        {
          type: "text",
          text: `Please draft a reply for ticket ${currentDetailTicketId}.`,
        },
      ],
    });
  } catch (e) {
    console.error("Failed to request reply:", e);
  } finally {
    btn.disabled = false;
    btn.textContent = "Reply";
  }
});

// Detail view: Escalate button
document.getElementById("detail-btn-escalate")!.addEventListener("click", async () => {
  if (!currentDetailTicketId) return;
  const btn = document.getElementById("detail-btn-escalate") as HTMLButtonElement;
  btn.disabled = true;
  btn.textContent = "Escalating...";
  try {
    await app.sendMessage({
      role: "user",
      content: [
        {
          type: "text",
          text: `Please escalate ticket ${currentDetailTicketId}.`,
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
