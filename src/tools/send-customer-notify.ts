import { getTicketById } from "../mocks/tickets.js";
import { getCustomerById } from "../mocks/customers.js";
import { sendSms } from "../vonage/sms.js";
import { sendWhatsApp } from "../vonage/whatsapp.js";
import type { NotifyChannel, NotifyResult } from "../types/index.js";

export async function handleSendCustomerNotify(args: {
  ticketId: string;
  channel?: NotifyChannel;
  message?: string;
}) {
  const ticket = getTicketById(args.ticketId);
  if (!ticket) throw new Error(`Ticket not found: ${args.ticketId}`);

  const customer = getCustomerById(ticket.customerId);
  if (!customer) throw new Error(`Customer not found: ${ticket.customerId}`);

  const availableChannels: NotifyChannel[] = [];
  if (customer.phone) availableChannels.push("sms");
  if (customer.whatsapp) availableChannels.push("whatsapp");
  if (customer.phone) availableChannels.push("voice");

  let notifyResult: NotifyResult | undefined;

  if (args.channel && args.message) {
    if (args.channel === "sms" && customer.phone) {
      const result = await sendSms({ to: customer.phone, text: args.message });
      notifyResult = {
        success: result.success,
        channel: "sms",
        messageId: result.messageUuid,
        error: result.error,
        timestamp: new Date().toISOString(),
      };
    } else if (args.channel === "whatsapp" && customer.whatsapp) {
      const result = await sendWhatsApp({
        to: customer.whatsapp,
        text: args.message,
      });
      notifyResult = {
        success: result.success,
        channel: "whatsapp",
        messageId: result.messageUuid,
        error: result.error,
        timestamp: new Date().toISOString(),
      };
    }
  }

  const textContent = notifyResult
    ? `${notifyResult.channel.toUpperCase()} sent to ${customer.name}: ${notifyResult.success ? "success" : "failed"}`
    : `Available channels for ${customer.name}: ${availableChannels.join(", ")}`;

  return {
    content: [{ type: "text" as const, text: textContent }],
    structuredContent: {
      ticket,
      customer,
      availableChannels,
      notifyResult,
    },
  };
}
