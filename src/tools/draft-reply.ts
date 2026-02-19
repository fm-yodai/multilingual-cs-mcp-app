import { getTicketById } from "../mocks/tickets.js";
import { getCustomerById } from "../mocks/customers.js";
import { translateReply } from "../services/translator.js";

export async function handleDraftReply(args: {
  ticketId: string;
  instruction?: string;
}) {
  const ticket = getTicketById(args.ticketId);
  if (!ticket) throw new Error(`Ticket not found: ${args.ticketId}`);

  const customer = getCustomerById(ticket.customerId);
  if (!customer) throw new Error(`Customer not found: ${ticket.customerId}`);

  const targetLang = ticket.language;
  const replyDraft = await translateReply(
    ticket.body,
    targetLang,
    customer.name,
    args.instruction
  );

  const toneOptions = ["formal", "friendly", "empathetic", "concise"];

  return {
    content: [
      {
        type: "text" as const,
        text: `Draft reply for ${ticket.id} (${targetLang}):\n${replyDraft.translated}\n\nBack-translation (Japanese):\n${replyDraft.backTranslation}`,
      },
    ],
    structuredContent: {
      ticket,
      draft: {
        targetLang,
        text: replyDraft.translated,
        backTranslation: replyDraft.backTranslation,
      },
      toneOptions,
    },
  };
}
