import { Folder, Leaf } from "lucide-react";
import { describe, expect, it } from "vitest";
import { iconFor } from "./icons";

describe("iconFor", () => {
  it("finds an icon by the name stored with a Space or a folder", () => {
    expect(iconFor("leaf")).toBe(Leaf);
  });

  it("falls back to the folder for any other name, even one every object answers to", () => {
    for (const name of ["no-such-icon", "", "constructor", "toString", "__proto__"]) {
      expect(iconFor(name), name).toBe(Folder);
    }
  });
});
