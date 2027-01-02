import { afterEach, describe, expect, it, vi } from "vitest";
import { checkHealth } from "./health";

describe("checkHealth", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("answers 200 and ok when the database answers", async () => {
    const probe = vi.fn().mockResolvedValue([{ "?column?": 1 }]);

    const response = await checkHealth(probe);

    expect(probe).toHaveBeenCalledTimes(1);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok" });
  });

  it("answers 503 when the database does not answer, so the ping workflow fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const probe = vi.fn().mockRejectedValue(new Error("connect ECONNREFUSED 10.0.0.7:5432"));

    const response = await checkHealth(probe);

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ status: "error" });
  });

  it("keeps the cause out of the answer and writes it to the server log", async () => {
    const cause = new Error("connect ECONNREFUSED 10.0.0.7:5432");
    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    const response = await checkHealth(() => Promise.reject(cause));

    expect(await response.text()).toBe('{"status":"error"}');
    expect(log).toHaveBeenCalledWith("Health check failed.", cause);
  });

  it.each([
    ["the database answers", () => Promise.resolve(1)],
    ["the database fails", () => Promise.reject(new Error("down"))],
  ])("is never cached when %s", async (_case, probe) => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    const response = await checkHealth(probe);

    expect(response.headers.get("cache-control")).toBe("no-store");
  });
});
