import { createDatabaseConnector } from "@aws-amplifygen3/db-js";
import pg from "pg";
import { retryingLazy } from "./lazy";

/**
 * The server's own connection to PostgreSQL. It logs in as the admin role, which row level
 * security does not filter: use it only in server code, never for a request's data without
 * checking which rows the caller may see.
 */
export const getPool = retryingLazy(async () => {
  const connector = createDatabaseConnector();
  const pool = new pg.Pool({
    ...(await connector.pgConfig()),
    max: 2,
    connectionTimeoutMillis: 10_000,
    query_timeout: 10_000,
  });
  // The backend closes idle connections when it sleeps or is paused. Without a listener the driver
  // raises that as an uncaught exception, which would take the server process down with it.
  pool.on("error", (cause) => {
    console.error("An idle database connection failed.", cause);
  });
  return pool;
});
