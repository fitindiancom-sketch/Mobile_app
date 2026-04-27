import { Router, type IRouter, type Request, type Response } from "express";
import { db, clientsTable } from "@workspace/db";
import { eq, or } from "drizzle-orm";
import { LoginBody } from "@workspace/api-zod";
import { createSession, deleteSession, verifyPassword } from "../lib/auth";
import { serializeClient } from "./serialize";

const router: IRouter = Router();

router.post("/auth/login", async (req: Request, res: Response) => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Missing identifier or password" });
    return;
  }
  const { identifier, password } = parsed.data;
  const trimmed = identifier.trim();

  const rows = await db
    .select()
    .from(clientsTable)
    .where(or(eq(clientsTable.email, trimmed.toLowerCase()), eq(clientsTable.phone, trimmed)))
    .limit(1);
  const client = rows[0];

  if (!client || !verifyPassword(password, client.passwordHash)) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  const token = await createSession(client.id);
  res.json({ token, client: serializeClient(client) });
});

router.post("/auth/logout", async (req: Request, res: Response) => {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (token) await deleteSession(token);
  res.json({ ok: true });
});

export default router;
