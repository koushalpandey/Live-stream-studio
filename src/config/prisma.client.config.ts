
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client.js";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
    throw new Error("DATABASE_URL is missing in NestJS runtime");
}

console.log("DATABASE_URL loaded:", {
    exists: true,
    host: new URL(connectionString).hostname,
    protocol: new URL(connectionString).protocol,
});

const adapter = new PrismaPg({ connectionString });

const prisma = new PrismaClient({ adapter });

export { prisma };
