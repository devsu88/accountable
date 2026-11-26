import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createBrowserRouter, RouterProvider, type RouteObject } from "react-router-dom";
import { MetaProvider } from "./api/meta";
import { AppShell } from "./components/layout/AppShell";
import { Loading, LoadFailed } from "./components/ui/Loading";
import { NotFound } from "./components/ui/NotFound";
import { ToastProvider } from "./components/ui/Toast";
import { ContactPage } from "./pages/ContactPage";
import { ContactsPage } from "./pages/ContactsPage";
import { DashboardPage } from "./pages/DashboardPage";
import { DealPage } from "./pages/DealPage";
import { DealsPage } from "./pages/DealsPage";
import { OrganizationPage } from "./pages/OrganizationPage";
import { OrganizationsPage } from "./pages/OrganizationsPage";
import { PipelinePage } from "./pages/PipelinePage";

export const routes: RouteObject[] = [
  {
    element: <AppShell />,
    children: [
      { path: "/", element: <DashboardPage /> },
      { path: "/organizations", element: <OrganizationsPage /> },
      { path: "/organizations/:id", element: <OrganizationPage /> },
      { path: "/contacts", element: <ContactsPage /> },
      { path: "/contacts/:id", element: <ContactPage /> },
      { path: "/deals", element: <DealsPage /> },
      { path: "/deals/:id", element: <DealPage /> },
      { path: "/pipeline", element: <PipelinePage /> },
      { path: "*", element: <NotFound backTo="/" backLabel="Back to the dashboard" /> },
    ],
  },
];

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 15_000, refetchOnWindowFocus: true, retry: 1 } },
});
const router = createBrowserRouter(routes);

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <MetaProvider
          loading={<Loading />}
          failed={<LoadFailed onRetry={() => queryClient.refetchQueries({ queryKey: ["meta"] })} />}
        >
          <RouterProvider router={router} />
        </MetaProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
