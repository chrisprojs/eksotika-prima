import { createClient } from "@libsql/client";
import { PrismaLibSQL } from "@prisma/adapter-libsql";
import { PrismaClient } from "@/generated/news-client";

const globalForNewsPrisma = globalThis;

function createNewsPrismaClient() {
  const url = process.env.NEWS_DATABASE_URL;
  if (!url) {
    throw new Error("NEWS_DATABASE_URL is not set");
  }

  const clientOptions = url.startsWith("file:")
    ? { url }
    : {
        url,
        authToken: process.env.NEWS_TURSO_AUTH_TOKEN || process.env.TURSO_AUTH_TOKEN,
      };
  const libsql = createClient(clientOptions);
  const adapter = new PrismaLibSQL(libsql);

  return new PrismaClient({ adapter });
}

const newsPrisma =
  globalForNewsPrisma.newsPrisma || createNewsPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForNewsPrisma.newsPrisma = newsPrisma;
}

export default newsPrisma;
