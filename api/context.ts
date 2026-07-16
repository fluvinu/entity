import type { FetchCreateContextFnOptions } from "@trpc/server/adapters/fetch";

export type TrpcContext = {
  req: Request;
  resHeaders: Headers;
  tenantId: string | null;
};

export async function createContext(
  opts: FetchCreateContextFnOptions,
): Promise<TrpcContext> {
  const tenantId = opts.req.headers.get("x-tenant-id") || null;
  return { req: opts.req, resHeaders: opts.resHeaders, tenantId };
}
