export type DatabaseProbe = () => Promise<unknown>;

// A cached answer would keep reporting a paused database as alive.
const NEVER_CACHED = { "cache-control": "no-store" };

export async function checkHealth(probe: DatabaseProbe): Promise<Response> {
  try {
    await probe();
  } catch (cause) {
    // The cause goes to the server log only: this route is public. The message names no cause of its
    // own, because a refused token or a missing variable ends here as well as a database that is down.
    console.error("Health check failed.", cause);
    return Response.json({ status: "error" }, { status: 503, headers: NEVER_CACHED });
  }
  return Response.json({ status: "ok" }, { headers: NEVER_CACHED });
}
