import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { MemoryRouter } from "react-router-dom";
import { MetaProvider } from "./api/meta";
import type { Meta } from "./api/types";
import { ToastProvider } from "./components/ui/Toast";

export const META: Meta = {
  today: "2026-11-25",
  stages: [
    { key: "new", name: "New", probability: 10 },
    { key: "qualified", name: "Qualified", probability: 25 },
    { key: "proposal", name: "Proposal", probability: 50 },
    { key: "negotiation", name: "Negotiation", probability: 75 },
    { key: "won", name: "Won", probability: 100 },
    { key: "lost", name: "Lost", probability: 0 },
  ],
  contact_statuses: ["lead", "qualified", "customer"],
  activity_types: ["note", "call", "email"],
};

type Handler = unknown | ((init?: RequestInit) => unknown);

/** Replaces fetch with canned answers by path. Returns the requests made, for checking what was sent. */
export function mockApi(routes: Record<string, Handler>) {
  const calls: { method: string; path: string; body?: unknown }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const path = url.replace(/^\/api/, "");
      const method = init?.method ?? "GET";
      calls.push({ method, path, body: init?.body ? JSON.parse(String(init.body)) : undefined });
      const handler = routes[`${method} ${path}`] ?? routes[path];
      if (handler === undefined) return new Response(JSON.stringify({ message: `no mock for ${method} ${path}` }), { status: 404 });
      const result = typeof handler === "function" ? (handler as (i?: RequestInit) => unknown)(init) : handler;
      if (result instanceof Response) return result;
      return new Response(JSON.stringify(result), { status: method === "POST" ? 201 : 200 });
    }),
  );
  return calls;
}

export function renderApp(ui: ReactElement, { route = "/" }: { route?: string } = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <MetaProvider loading={<p>loading meta</p>} failed={<p>meta failed</p>}>
          <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
        </MetaProvider>
      </ToastProvider>
    </QueryClientProvider>,
  );
}
