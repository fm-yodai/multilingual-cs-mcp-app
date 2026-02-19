import { getTicketById } from "../mocks/tickets.js";
import { getCustomerById } from "../mocks/customers.js";
import { makeEscalationCall } from "../vonage/voice.js";
import { postEscalation } from "../mocks/slack.js";

export async function handleEscalateCall(args: {
  ticketId: string;
  managerPhone?: string;
  message?: string;
}) {
  const managerPhone = args.managerPhone || process.env.TEST_TO_NUMBER;
  if (!managerPhone) {
    throw new Error(
      "managerPhone is required when TEST_TO_NUMBER is not set"
    );
  }

  const ticket = getTicketById(args.ticketId);
  if (!ticket) throw new Error(`Ticket not found: ${args.ticketId}`);

  const customer = getCustomerById(ticket.customerId);

  const escalationMessage =
    args.message ??
    `Urgent escalation notice. Ticket ${ticket.id}, customer ${customer?.name ?? "unknown"}. Subject: ${ticket.subject}. Legal mention detected, immediate action required.`;

  const callResult = await makeEscalationCall({
    to: managerPhone,
    message: escalationMessage,
    language: "ja-JP",
  });

  postEscalation({
    ticketId: ticket.id,
    summary: escalationMessage,
    urgency: "critical",
  });

  return {
    content: [
      {
        type: "text" as const,
        text: `Escalation call ${callResult.success ? "completed" : "failed"}: ${ticket.id}\nTo: ${managerPhone}\nSlack: posted`,
      },
    ],
  };
}
