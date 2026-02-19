import {
  registerAppResource,
  registerAppTool,
  RESOURCE_MIME_TYPE,
} from "@modelcontextprotocol/ext-apps/server";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import fs from "node:fs/promises";
import path from "node:path";
import { z } from "zod";

import { handleViewTicket } from "./src/tools/view-ticket.js";
import { handleDraftReply } from "./src/tools/draft-reply.js";
import { handleTriageDashboard } from "./src/tools/triage-dashboard.js";
import { handleSendCustomerNotify } from "./src/tools/send-customer-notify.js";
import { handleEscalateCall } from "./src/tools/escalate-call.js";
import { handleAnalyticsOverview } from "./src/tools/analytics-overview.js";

const DIST_DIR = path.join(import.meta.dirname, "dist", "views");

export function createServer(): McpServer {
  const server = new McpServer({
    name: "Multilingual CS Support",
    version: "1.0.0",
  });

  const registeredResources = new Set<string>();

  function ensureResource(viewFile: string): string {
    const resourceUri = `ui://cs-app/${viewFile}`;
    if (!registeredResources.has(resourceUri)) {
      registerAppResource(
        server,
        resourceUri,
        resourceUri,
        { mimeType: RESOURCE_MIME_TYPE },
        async () => ({
          contents: [
            {
              uri: resourceUri,
              mimeType: RESOURCE_MIME_TYPE,
              text: await fs.readFile(path.join(DIST_DIR, viewFile), "utf-8"),
            },
          ],
        })
      );
      registeredResources.add(resourceUri);
    }
    return resourceUri;
  }

  // view_ticket
  const ticketViewUri = ensureResource("ticket-view.html");
  registerAppTool(
    server,
    "view_ticket",
    {
      title: "View Ticket",
      description: "Display ticket details with translation and customer info",
      inputSchema: {
        ticketId: z.string().describe("Ticket ID (e.g. TK-1001)"),
      },
      _meta: { ui: { resourceUri: ticketViewUri, visibility: ["model", "app"] } },
    },
    handleViewTicket
  );

  // draft_reply
  const replyDraftUri = ensureResource("reply-draft.html");
  registerAppTool(
    server,
    "draft_reply",
    {
      title: "Draft Reply",
      description: "Generate a reply draft in the customer's language with back-translation",
      inputSchema: {
        ticketId: z.string().describe("Ticket ID"),
        instruction: z.string().optional().describe("Optional instruction for reply tone/content"),
      },
      _meta: { ui: { resourceUri: replyDraftUri, visibility: ["model", "app"] } },
    },
    handleDraftReply
  );

  // triage_dashboard
  const triageUri = ensureResource("triage-dashboard.html");
  registerAppTool(
    server,
    "triage_dashboard",
    {
      title: "Triage Dashboard",
      description: "Show all open tickets sorted by urgency with triage scoring",
      inputSchema: {},
      _meta: { ui: { resourceUri: triageUri, visibility: ["model", "app"] } },
    },
    handleTriageDashboard
  );

  // send_customer_notify
  const notifyUri = ensureResource("customer-notify.html");
  registerAppTool(
    server,
    "send_customer_notify",
    {
      title: "Send Customer Notification",
      description: "Send SMS or WhatsApp notification to customer via Vonage",
      inputSchema: {
        ticketId: z.string().describe("Ticket ID"),
        channel: z.enum(["sms", "whatsapp"]).optional().describe("Notification channel"),
        message: z.string().optional().describe("Message to send"),
      },
      _meta: { ui: { resourceUri: notifyUri, visibility: ["model", "app"] } },
    },
    handleSendCustomerNotify
  );

  // escalate_call (text-only, no UI — result is a one-shot action)
  server.tool(
    "escalate_call",
    "Make an urgent escalation call to a manager via Vonage Voice API (TTS)",
    {
      ticketId: z.string().describe("Ticket ID"),
      managerPhone: z.string().optional().describe("Manager phone number (international format without +). Falls back to TEST_TO_NUMBER env var"),
      message: z.string().optional().describe("Optional custom TTS message"),
    },
    handleEscalateCall
  );

  // analytics_overview
  const analyticsUri = ensureResource("analytics.html");
  registerAppTool(
    server,
    "analytics_overview",
    {
      title: "Analytics Overview",
      description: "Show CS analytics dashboard with ticket statistics by language, channel, and priority",
      inputSchema: {},
      _meta: { ui: { resourceUri: analyticsUri, visibility: ["model", "app"] } },
    },
    handleAnalyticsOverview
  );

  return server;
}
