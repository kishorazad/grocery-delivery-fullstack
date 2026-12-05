
import "dotenv/config";
import { PrismaClient } from "../generated/prisma/client.js";
import { PrismaNeon } from "@prisma/adapter-neon";

const connectionString = process.env.MEDICINE_EXTENDED_DATABASE_URL;

if (!connectionString) {
    throw new Error(
        "MEDICINE_EXTENDED_DATABASE_URL is not configured"
    );
}

const adapter = new PrismaNeon({
    connectionString,
});

export const extendedMedicinePrisma = new PrismaClient({
    adapter,
});
