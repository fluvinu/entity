import { getDb } from "./connection";
import { tenants, users } from "@db/schema";
import { eq, and } from "drizzle-orm";
import type { InsertTenant } from "@db/schema";
import bcrypt from "bcryptjs";

const SALT_ROUNDS = 10;

// ─── Tenant Operations ───

export async function createTenant(data: Pick<InsertTenant, "name" | "slug">) {
  const db = getDb();
  const [{ id }] = await db.insert(tenants).values(data).$returningId();
  return db.query.tenants.findFirst({ where: eq(tenants.id, id) });
}

export async function findTenantBySlug(slug: string) {
  return getDb().query.tenants.findFirst({ where: eq(tenants.slug, slug) });
}

export async function findTenantById(id: number) {
  return getDb().query.tenants.findFirst({ where: eq(tenants.id, id) });
}

// ─── User Operations ───

export async function createUser(data: {
  email: string;
  password: string;
  tenantId: number;
  role?: "admin" | "member";
}) {
  const db = getDb();
  const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);
  const [{ id }] = await db
    .insert(users)
    .values({
      email: data.email.toLowerCase().trim(),
      passwordHash,
      tenantId: data.tenantId,
      role: data.role ?? "member",
    })
    .$returningId();
  return db.query.users.findFirst({ where: eq(users.id, id) });
}

export async function findUserByEmail(email: string, tenantId: number) {
  return getDb().query.users.findFirst({
    where: and(
      eq(users.email, email.toLowerCase().trim()),
      eq(users.tenantId, tenantId)
    ),
  });
}

export async function findUserById(id: number) {
  return getDb().query.users.findFirst({ where: eq(users.id, id) });
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}
