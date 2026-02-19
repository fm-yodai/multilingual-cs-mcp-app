import { getAllTickets } from "../mocks/tickets.js";
import { getCustomerById } from "../mocks/customers.js";
import type { Ticket, Customer, TriageResult, TriageLevel } from "../types/index.js";

function triageTicket(ticket: Ticket, customer: Customer): TriageResult {
  let score = 0;
  const reasons: string[] = [];

  if (ticket.tags.includes("legal_mention")) {
    score += 40;
    reasons.push("Legal/regulatory authority mention detected");
  }
  if (ticket.previousContacts >= 3) {
    score += 25;
    reasons.push(`${ticket.previousContacts} previous contacts (recurring)`);
  }
  if (ticket.sentimentScore < -0.7) {
    score += 20;
    reasons.push("Strongly negative sentiment score");
  }
  if (customer.plan === "premium") {
    score += 10;
    reasons.push("Premium plan customer");
  }
  if (customer.ltv > 1000) {
    score += 5;
    reasons.push(`High LTV customer ($${customer.ltv})`);
  }

  const level: TriageLevel =
    score >= 50 ? "red" : score >= 25 ? "yellow" : "green";

  return { ticketId: ticket.id, level, reasons, score };
}

export async function handleTriageDashboard() {
  const tickets = getAllTickets().filter((t) => t.status === "open");
  const triageResults: (TriageResult & { language: string; customerName: string; subject: string })[] = [];

  for (const ticket of tickets) {
    const customer = getCustomerById(ticket.customerId);
    if (!customer) continue;
    const result = triageTicket(ticket, customer);
    triageResults.push({
      ...result,
      language: ticket.language,
      customerName: customer.name,
      subject: ticket.subject,
    });
  }

  triageResults.sort((a, b) => b.score - a.score);

  const stats = {
    total: triageResults.length,
    red: triageResults.filter((r) => r.level === "red").length,
    yellow: triageResults.filter((r) => r.level === "yellow").length,
    green: triageResults.filter((r) => r.level === "green").length,
  };

  return {
    content: [
      {
        type: "text" as const,
        text: `Triage Dashboard: ${stats.total} open tickets\nCritical (red): ${stats.red} | Attention (yellow): ${stats.yellow} | Normal (green): ${stats.green}`,
      },
    ],
    structuredContent: {
      tickets: triageResults,
      stats,
    },
  };
}
