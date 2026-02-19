import type { Customer } from "../types/index.js";

const MOCK_CUSTOMERS: Customer[] = [
  {
    id: "CUST-001",
    name: "María García López",
    email: "maria.garcia@example.com",
    phone: "34612345678",
    whatsapp: "34612345678",
    language: "es",
    country: "ES",
    plan: "premium",
    ltv: 2450.0,
    accountCreated: "2024-03-15",
    totalOrders: 18,
    openTickets: 2,
    lastContactDate: "2026-02-10",
  },
  {
    id: "CUST-002",
    name: "田中太郎",
    email: "tanaka@example.com",
    phone: "819012345678",
    whatsapp: null,
    language: "ja",
    country: "JP",
    plan: "standard",
    ltv: 890.0,
    accountCreated: "2025-01-20",
    totalOrders: 5,
    openTickets: 1,
    lastContactDate: "2026-02-16",
  },
  {
    id: "CUST-003",
    name: "João Silva Santos",
    email: "joao.silva@example.com",
    phone: "5511987654321",
    whatsapp: "5511987654321",
    language: "pt",
    country: "BR",
    plan: "standard",
    ltv: 450.0,
    accountCreated: "2025-08-10",
    totalOrders: 3,
    openTickets: 1,
    lastContactDate: null,
  },
  {
    id: "CUST-004",
    name: "김지현",
    email: "jihyun.kim@example.com",
    phone: "821012345678",
    whatsapp: null,
    language: "ko",
    country: "KR",
    plan: "premium",
    ltv: 1800.0,
    accountCreated: "2024-11-05",
    totalOrders: 12,
    openTickets: 1,
    lastContactDate: "2026-02-17",
  },
  {
    id: "CUST-005",
    name: "Alex Johnson",
    email: "alex.j@example.com",
    phone: "14155551234",
    whatsapp: "14155551234",
    language: "en",
    country: "US",
    plan: "basic",
    ltv: 120.0,
    accountCreated: "2026-01-10",
    totalOrders: 1,
    openTickets: 1,
    lastContactDate: null,
  },
];

export function getCustomerById(id: string): Customer | undefined {
  return MOCK_CUSTOMERS.find((c) => c.id === id);
}

export function getAllCustomers(): Customer[] {
  return MOCK_CUSTOMERS;
}
