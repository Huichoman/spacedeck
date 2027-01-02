import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createDatabaseConnector } from "@aws-amplifygen3/db-js";
import pg from "pg";

/** The local stack this checkout started, as `aws amplifygen3 local run` recorded it. */
function localEndpoint(): string {
  try {
    const state = JSON.parse(readFileSync("amplify.local.json", "utf8"));
    return state.local.endpoint;
  } catch (cause) {
    throw new Error("No local stack found: run `aws amplifygen3 local run` first.", { cause });
  }
}

export const endpoint = localEndpoint();
const publishableKey = "hpk_v1.local";

export type Caller = { email: string; id: string; jwt: string } | "anon";

export type Answer<Row> = { status: number; rows: Row[]; code?: string };

/** One Data API call, as a signed-in user or signed out. */
export async function api<Row = Record<string, unknown>>(
  caller: Caller,
  method: "GET" | "POST" | "PATCH" | "DELETE",
  path: string,
  body?: unknown,
): Promise<Answer<Row>> {
  const response = await fetch(`${endpoint}/rest/${path}`, {
    method,
    headers: {
      apikey: publishableKey,
      "content-type": "application/json",
      Prefer: "return=representation",
      ...(caller === "anon" ? {} : { Authorization: `Bearer ${caller.jwt}` }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const payload = await response.json().catch(() => null);
  return {
    status: response.status,
    rows: Array.isArray(payload) ? payload : [],
    code: Array.isArray(payload) ? undefined : payload?.code,
  };
}

/** Signs up a throwaway user on the local stack and returns a token for the Data API. */
export async function signUp(label: string): Promise<Exclude<Caller, "anon">> {
  const email = `policy-${label}-${randomUUID()}@example.com`;
  // Assembled at run time: a throwaway password for a user that exists only during the run.
  const password = ["Policy", randomUUID()].join("-");
  const origin = new URL(endpoint).origin;
  const signedUp = await fetch(`${endpoint}/auth/sign-up/email`, {
    method: "POST",
    headers: { apikey: publishableKey, "content-type": "application/json", origin },
    body: JSON.stringify({ email, password, name: `Policy ${label}` }),
  });
  if (!signedUp.ok) throw new Error(`Sign-up failed with ${signedUp.status}: ${await signedUp.text()}`);
  const { user } = await signedUp.json();
  const cookie = signedUp.headers
    .getSetCookie()
    .map((line) => line.split(";")[0])
    .join("; ");
  const token = await fetch(`${endpoint}/auth/token`, { headers: { apikey: publishableKey, cookie } });
  if (!token.ok) throw new Error(`No token for ${email}: ${token.status}`);
  return { email, id: user.id, jwt: (await token.json()).token };
}

/** Deletes a test user; its rows go with it, through the `user_id` foreign keys. */
export function deleteUser(user: Exclude<Caller, "anon">): void {
  execFileSync("aws", ["amplifygen3", "local", "backend", "user", "delete", "--email", user.email, "--yes"], {
    env: { ...process.env, AWS_AMPLIFY_TELEMETRY: "0" },
    stdio: "pipe",
  });
}

let pool: pg.Pool | undefined;

/** SQL as the admin role, which row level security does not filter: for arranging and checking only. */
export async function admin<Row extends pg.QueryResultRow = pg.QueryResultRow>(
  sql: string,
  values: unknown[] = [],
): Promise<Row[]> {
  pool ??= new pg.Pool(await createDatabaseConnector({ backendUrl: endpoint }).pgConfig());
  return (await pool.query<Row>(sql, values)).rows;
}

export async function closeAdmin(): Promise<void> {
  await pool?.end();
  pool = undefined;
}
