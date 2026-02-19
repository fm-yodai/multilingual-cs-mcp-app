import { setupApp } from "./shared/theme.ts";

interface DistributionItem {
  label: string;
  count: number;
}

interface EscalationItem {
  ticketId: string;
  timestamp: string;
  urgency: string;
  message: string;
}

interface AnalyticsData {
  stats: {
    openCount: number;
    todayCount: number;
    avgResponseTime: number;
  };
  byLanguage: DistributionItem[];
  byChannel: DistributionItem[];
  byPriority: DistributionItem[];
  recentEscalations: EscalationItem[];
}

const LANG_FLAGS: Record<string, string> = {
  es: "\uD83C\uDDEA\uD83C\uDDF8",
  ja: "\uD83C\uDDEF\uD83C\uDDF5",
  pt: "\uD83C\uDDE7\uD83C\uDDF7",
  ko: "\uD83C\uDDF0\uD83C\uDDF7",
  en: "\uD83C\uDDFA\uD83C\uDDF8",
};

const PRIORITY_COLORS: Record<string, string> = {
  critical: "bar-fill-danger",
  high: "bar-fill-danger",
  medium: "bar-fill-warning",
  low: "bar-fill-success",
};

function renderBarChart(
  containerId: string,
  items: DistributionItem[],
  colorClass: string = "bar-fill-primary",
  labelMap?: Record<string, string>
): void {
  const container = document.getElementById(containerId)!;
  if (items.length === 0) {
    container.innerHTML = '<div class="empty-state">No data</div>';
    return;
  }

  const max = Math.max(...items.map((i) => i.count), 1);

  container.innerHTML = items
    .map((item) => {
      const pct = (item.count / max) * 100;
      const label = labelMap?.[item.label] ?? item.label;
      const color =
        containerId === "chart-priority"
          ? PRIORITY_COLORS[item.label] ?? colorClass
          : colorClass;
      const flag =
        containerId === "chart-language"
          ? LANG_FLAGS[item.label] ?? ""
          : "";
      return `
        <div class="bar-row">
          <div class="bar-label">${flag} ${label}</div>
          <div class="bar-track">
            <div class="bar-fill ${color}" style="width:${pct}%"></div>
          </div>
          <div class="bar-count">${item.count}</div>
        </div>
      `;
    })
    .join("");
}

const app = setupApp("Analytics");

app.ontoolresult = (result) => {
  const data = result.structuredContent as unknown as AnalyticsData;

  document.getElementById("loading")!.style.display = "none";
  document.getElementById("content")!.style.display = "block";

  // Stats row
  const statsRow = document.getElementById("stats-row")!;
  statsRow.innerHTML = `
    <div class="stat-card">
      <div class="stat-value">${data.stats.openCount}</div>
      <div class="stat-label">Open Tickets</div>
    </div>
    <div class="stat-card">
      <div class="stat-value">${data.stats.todayCount}</div>
      <div class="stat-label">Today</div>
    </div>
    <div class="stat-card">
      <div class="stat-value">${data.stats.avgResponseTime}m</div>
      <div class="stat-label">Avg Response</div>
    </div>
  `;

  // Charts
  renderBarChart("chart-language", data.byLanguage);
  renderBarChart("chart-channel", data.byChannel, "bar-fill-success");
  renderBarChart("chart-priority", data.byPriority);

  // Escalations
  const escContainer = document.getElementById("escalation-list")!;
  if (data.recentEscalations.length === 0) {
    escContainer.innerHTML =
      '<div class="empty-state">No recent escalations</div>';
  } else {
    escContainer.innerHTML = data.recentEscalations
      .map((esc) => {
        const time = new Date(esc.timestamp).toLocaleString();
        return `
          <div class="history-item">
            <div class="history-icon">\uD83D\uDEA8</div>
            <div class="history-content">
              <div class="history-title">${esc.ticketId} - ${esc.urgency.toUpperCase()}</div>
              <div class="history-meta">${time}</div>
            </div>
          </div>
        `;
      })
      .join("");
  }
};

app.connect();
