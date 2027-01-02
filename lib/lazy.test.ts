import { describe, expect, it, vi } from "vitest";
import { retryingLazy } from "./lazy";

describe("retryingLazy", () => {
  it("creates the value once and hands the same one to every caller", async () => {
    const create = vi.fn().mockResolvedValue({ id: "pool" });
    const get = retryingLazy(create);

    const [first, second] = await Promise.all([get(), get()]);

    expect(first).toBe(second);
    expect(await get()).toBe(first);
    expect(create).toHaveBeenCalledTimes(1);
  });

  it("creates again after a failed creation, so one failure at start does not last forever", async () => {
    const create = vi
      .fn()
      .mockRejectedValueOnce(new Error("token refused"))
      .mockResolvedValue({ id: "pool" });
    const get = retryingLazy(create);

    await expect(get()).rejects.toThrow("token refused");

    expect(await get()).toEqual({ id: "pool" });
    expect(create).toHaveBeenCalledTimes(2);
  });
});
