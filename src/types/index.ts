export type TicketStatus = "open" | "pending" | "in_progress" | "resolved" | "closed";
export type TicketPriority = "critical" | "high" | "medium" | "low";
export type TriageLevel = "red" | "yellow" | "green";
export type NotifyChannel = "sms" | "whatsapp" | "voice";

export interface Ticket {
  id: string;
  subject: string;
  body: string;
  language: string;
  customerId: string;
  status: TicketStatus;
  priority: TicketPriority;
  channel: string;
  createdAt: string;
  updatedAt: string;
  tags: string[];
  previousContacts: number;
  sentimentScore: number;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  whatsapp: string | null;
  language: string;
  country: string;
  plan: "basic" | "standard" | "premium";
  ltv: number;
  accountCreated: string;
  totalOrders: number;
  openTickets: number;
  lastContactDate: string | null;
}

export interface TriageResult {
  ticketId: string;
  level: TriageLevel;
  reasons: string[];
  score: number;
}

export interface NotifyResult {
  success: boolean;
  channel: NotifyChannel;
  messageId?: string;
  error?: string;
  timestamp: string;
}
