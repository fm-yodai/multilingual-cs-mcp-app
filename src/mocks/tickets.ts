import type { Ticket, TicketStatus } from "../types/index.js";

const MOCK_TICKETS: Ticket[] = [
  {
    id: "TK-1001",
    subject: "Mi pedido no ha llegado después de 2 semanas",
    body: "Hola, hice un pedido hace más de dos semanas y aún no ha llegado. El número de seguimiento muestra que está 'en tránsito' desde hace 10 días. Necesito una solución urgente o un reembolso completo. Esto es inaceptable y estoy considerando contactar a la oficina de protección al consumidor.",
    language: "es",
    customerId: "CUST-001",
    status: "open",
    priority: "high",
    channel: "email",
    createdAt: "2026-02-15T08:30:00Z",
    updatedAt: "2026-02-15T08:30:00Z",
    tags: ["shipping", "refund", "legal_mention"],
    previousContacts: 3,
    sentimentScore: -0.85,
  },
  {
    id: "TK-1002",
    subject: "ログインできません",
    body: "アプリにログインしようとするとエラーが表示されます。パスワードリセットも試しましたが、メールが届きません。至急対応をお願いします。",
    language: "ja",
    customerId: "CUST-002",
    status: "open",
    priority: "medium",
    channel: "app",
    createdAt: "2026-02-16T14:20:00Z",
    updatedAt: "2026-02-16T14:20:00Z",
    tags: ["login", "password_reset"],
    previousContacts: 1,
    sentimentScore: -0.4,
  },
  {
    id: "TK-1003",
    subject: "Não consigo acessar minha conta",
    body: "Olá, estou tentando fazer login no aplicativo mas recebo uma mensagem de erro. Já tentei redefinir a senha mas o email de redefinição não chega. Preciso acessar minha conta com urgência pois tenho uma entrega pendente.",
    language: "pt",
    customerId: "CUST-003",
    status: "open",
    priority: "medium",
    channel: "whatsapp",
    createdAt: "2026-02-17T09:45:00Z",
    updatedAt: "2026-02-17T09:45:00Z",
    tags: ["login", "password_reset", "delivery"],
    previousContacts: 0,
    sentimentScore: -0.3,
  },
  {
    id: "TK-1004",
    subject: "제품 불량 교환 요청",
    body: "3일 전에 받은 제품에 결함이 있습니다. 화면에 큰 스크래치가 있어요. 교환 또는 환불을 원합니다. 사진을 첨부합니다.",
    language: "ko",
    customerId: "CUST-004",
    status: "open",
    priority: "medium",
    channel: "email",
    createdAt: "2026-02-17T11:00:00Z",
    updatedAt: "2026-02-17T11:00:00Z",
    tags: ["defect", "exchange", "refund"],
    previousContacts: 0,
    sentimentScore: -0.5,
  },
  {
    id: "TK-1005",
    subject: "Great product, quick question about warranty",
    body: "Love the product! Just wondering if the warranty covers accidental damage? I want to make sure I'm covered. Thanks!",
    language: "en",
    customerId: "CUST-005",
    status: "open",
    priority: "low",
    channel: "email",
    createdAt: "2026-02-18T02:15:00Z",
    updatedAt: "2026-02-18T02:15:00Z",
    tags: ["warranty", "inquiry"],
    previousContacts: 0,
    sentimentScore: 0.7,
  },
];

export function getAllTickets(): Ticket[] {
  return MOCK_TICKETS;
}

export function getTicketById(id: string): Ticket | undefined {
  return MOCK_TICKETS.find((t) => t.id === id);
}

export function updateTicketStatus(
  id: string,
  status: TicketStatus
): Ticket | undefined {
  const ticket = MOCK_TICKETS.find((t) => t.id === id);
  if (ticket) {
    ticket.status = status;
    ticket.updatedAt = new Date().toISOString();
  }
  return ticket;
}
