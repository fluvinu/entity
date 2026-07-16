import type { FetchCreateContextFnOptions } from "@trpc/server/adapters/fetch";
import { getTokenFromRequest, verifyToken } from "./lib/session";

export type TrpcContext = {
  req: Request;
  resHeaders: Headers;
  userId: number | null;
  tenantId: number | null;
};

export async function createContext(
  opts: FetchCreateContextFnOptions,
): Promise<TrpcContext> {
  const token = getTokenFromRequest(opts.req);
  const session = token ? await verifyToken(token) : null;

  return {
    req: opts.req,
    resHeaders: opts.resHeaders,
    userId: session?.userId ?? null,
    tenantId: session?.tenantId ?? null,
  };
}
