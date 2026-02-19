export interface SlackEscalation {
  channel: string;
  timestamp: string;
  message: string;
  ticketId: string;
  urgency: "critical" | "high" | "medium";
}

const escalationLog: SlackEscalation[] = [];

export function postEscalation(params: {
  ticketId: string;
  summary: string;
  urgency: "critical" | "high" | "medium";
  channel?: string;
}): SlackEscalation {
  const escalation: SlackEscalation = {
    channel: params.channel ?? "#cs-escalation",
    timestamp: new Date().toISOString(),
    message: `[${params.urgency.toUpperCase()}] Ticket ${params.ticketId} has been escalated\n\n${params.summary}`,
    ticketId: params.ticketId,
    urgency: params.urgency,
  };
  escalationLog.push(escalation);
  console.log(`[MOCK SLACK] ${escalation.channel}: ${escalation.message}`);
  return escalation;
}

export function getEscalationLog(): SlackEscalation[] {
  return escalationLog;
}
