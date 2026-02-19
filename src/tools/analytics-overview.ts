import { getAllTickets } from "../mocks/tickets.js";
import { getCustomerById } from "../mocks/customers.js";
import { getEscalationLog } from "../mocks/slack.js";

export async function handleAnalyticsOverview() {
  const tickets = getAllTickets();

  const byLanguage: Record<string, number> = {};
  const byChannel: Record<string, number> = {};
  const byPriority: Record<string, number> = {};
  const countries: string[] = [];

  for (const ticket of tickets) {
    byLanguage[ticket.language] = (byLanguage[ticket.language] ?? 0) + 1;
    byChannel[ticket.channel] = (byChannel[ticket.channel] ?? 0) + 1;
    byPriority[ticket.priority] = (byPriority[ticket.priority] ?? 0) + 1;

    const customer = getCustomerById(ticket.customerId);
    if (customer && !countries.includes(customer.country)) {
      countries.push(customer.country);
    }
  }

  const openCount = tickets.filter((t) => t.status === "open").length;
  const avgSentiment =
    tickets.reduce((sum, t) => sum + t.sentimentScore, 0) / tickets.length;

  const recentEscalations = getEscalationLog();

  const stats = {
    totalTickets: tickets.length,
    openTickets: openCount,
    avgSentiment: Math.round(avgSentiment * 100) / 100,
    countries,
  };

  return {
    content: [
      {
        type: "text" as const,
        text: `Analytics: ${stats.totalTickets} total tickets, ${stats.openTickets} open\nLanguages: ${Object.entries(byLanguage).map(([k, v]) => `${k}:${v}`).join(", ")}\nChannels: ${Object.entries(byChannel).map(([k, v]) => `${k}:${v}`).join(", ")}`,
      },
    ],
    structuredContent: {
      stats,
      byLanguage,
      byChannel,
      byPriority,
      recentEscalations,
    },
  };
}
