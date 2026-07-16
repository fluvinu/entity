import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { httpBatchLink } from "@trpc/client";
import { createTRPCReact } from "@trpc/react-query";
import type { AppRouter } from "../../api/router";
import superjson from "superjson";

const trpc = createTRPCReact<AppRouter>();

function getBaseUrl() {
  if (typeof window !== "undefined") return "";
  return `http://localhost:${process.env.PORT ?? 3000}`;
}

function getTenantId() {
  if (typeof window === "undefined") return "default-tenant";

  // For local development on localhost, default to a specific tenant unless a subdomain is provided
  if (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") {
    return "default-tenant";
  }

  // Example: tenant1.yourplatform.com -> returns "tenant1"
  const parts = window.location.hostname.split(".");
  if (parts.length >= 3) {
    return parts[0];
  }

  // Custom domains would ideally be looked up via an initial public API call,
  // but for simplicity, we pass the hostname and let the backend handle it or just use the hostname as the ID.
  return window.location.hostname;
}

export function TRPCProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  const [trpcClient] = useState(() =>
    trpc.createClient({
      links: [
        httpBatchLink({
          url: `${getBaseUrl()}/api/trpc`,
          transformer: superjson,
          headers() {
            return {
              "x-tenant-id": getTenantId(),
            };
          },
        }),
      ],
    })
  );

  return (
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    </trpc.Provider>
  );
}

export { trpc };
