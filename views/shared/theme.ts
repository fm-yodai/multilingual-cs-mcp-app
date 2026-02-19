import { App } from "@modelcontextprotocol/ext-apps";

export function setupApp(name: string): App {
  const app = new App({ name, version: "1.0.0" });
  app.onhostcontextchanged = (ctx) => {
    if (ctx.theme) {
      document.documentElement.setAttribute("data-theme", ctx.theme);
    }
  };
  return app;
}
