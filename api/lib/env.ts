import "dotenv/config";

export const env = {
  appId: process.env.APP_ID || "",
  appSecret: process.env.APP_SECRET || "",
  databaseUrl: process.env.DATABASE_URL || "",
  sessionSecret: process.env.SESSION_SECRET || "dev-secret-please-set-in-production",
  isProduction: process.env.NODE_ENV === "production",
};
