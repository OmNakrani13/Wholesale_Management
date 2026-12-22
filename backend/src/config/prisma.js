import "dotenv/config";
import { PrismaClient } from "../generated/prisma/client.ts";
import { PrismaPg } from "@prisma/adapter-pg";

// keep connections open, every query goes to Ireland
const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL,
    max: 10,
    min: 4,
    idleTimeoutMillis: 10 * 60 * 1000,
    keepAlive: true,
});

const prisma = new PrismaClient({
    adapter,
});

// open a few connections at start-up so the first requests are fast
export const warmUpDatabase = () =>
    Promise.all(
        Array.from({ length: 4 }, () => prisma.$queryRaw`SELECT 1`)
    );

export default prisma;
