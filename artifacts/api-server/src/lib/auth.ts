import crypto from "node:crypto";
import { db, sessionsTable, clientsTable } from "@workspace/db";
import { eq, and, gt } from "drizzle-orm";
import type { Request, Response, NextFunction } from "express";

const SESSION_TTL_DAYS = 30;

export function hashPassword(password: string): string {
  const salt = process.env["SESSION_SECRET"] ?? "dietit-salt";
  return crypto.createHmac("sha256", salt).update(password).digest("hex");
}

export function verifyPassword(password: string, hash: string): boolean {
  return hashPassword(password) === hash;
}

export function generateToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export async function createSession(clientId: string): Promise<string> {
  const token = generateToken();
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
  await db.insert(sessionsTable).values({ token, clientId, expiresAt });
  return token;
}

export async function findClientByToken(token: string) {
  const now = new Date();
  const rows = await db
    .select({ client: clientsTable, session: sessionsTable })
    .from(sessionsTable)
    .innerJoin(clientsTable, eq(clientsTable.id, sessionsTable.clientId))
    .where(and(eq(sessionsTable.token, token), gt(sessionsTable.expiresAt, now)))
    .limit(1);
  return rows[0]?.client ?? null;
}

export async function deleteSession(token: string) {
  await db.delete(sessionsTable).where(eq(sessionsTable.token, token));
}

declare global {
  namespace Express {
    interface Request {
      clientId?: string;
      authClient?: typeof clientsTable.$inferSelect;
    }
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const client = await findClientByToken(token);
  if (!client) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  req.clientId = client.id;
  req.authClient = client;
  next();
}
