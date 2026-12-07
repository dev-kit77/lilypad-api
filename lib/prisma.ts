import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const connectionString = `${process.env.DATABASE_URL}`;
const adapter = new PrismaPg({ connectionString });

export const prisma = new PrismaClient({ adapter });

export function prismaCode(e: any) {
  if ('code' in e && typeof e.code === 'string' && /^P[0-9]*/.test(e.code)) {
    return e.code;
  } else {
    return null;
  }
}
