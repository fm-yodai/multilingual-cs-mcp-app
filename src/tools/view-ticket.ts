import { getTicketById } from "../mocks/tickets.js";
import { getCustomerById } from "../mocks/customers.js";
import { translateTicket } from "../services/translator.js";

export async function handleViewTicket(args: { ticketId: string }) {
  const ticket = getTicketById(args.ticketId);
  if (!ticket) throw new Error(`Ticket not found: ${args.ticketId}`);

  const customer = getCustomerById(ticket.customerId);
  if (!customer) throw new Error(`Customer not found: ${ticket.customerId}`);

  const translation = ticket.language !== "ja"
    ? await translateTicket(ticket.id, ticket.body, ticket.language, "ja")
    : null;

  return {
    content: [
      {
        type: "text" as const,
        text: `Ticket ${ticket.id}: ${ticket.subject}\nStatus: ${ticket.status} | Priority: ${ticket.priority} | Language: ${ticket.language}\nCustomer: ${customer.name} (${customer.plan})\n\n${ticket.body}${translation ? `\n\n[Japanese Translation]\n${translation.translated}` : ""}`,
      },
    ],
    structuredContent: {
      ticket,
      customer,
      translation,
    },
  };
}
