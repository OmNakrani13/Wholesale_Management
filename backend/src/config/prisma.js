import "dotenv/config";
import { PrismaClient } from "../generated/prisma/client.ts";
import { PrismaPg } from "@prisma/adapter-pg";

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

export const warmUpDatabase = () =>
    Promise.all(
        Array.from({ length: 4 }, () => prisma.$queryRaw`SELECT 1`)
    );

export default prisma;
