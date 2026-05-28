import { $ } from "bun";
import { expect, test, describe } from "bun:test";
import { decode } from "../src/pap";

describe("markzero-toon tool", () => {
  test("should format grid to TOON", async () => {
    const rawMZ = 'ⓟ★Configⓖᴄkey¦valueʀport¦8080ʀenv¦dev';
    const { stdout } = await $`bun markzero-toon/markzero-toon.ts ${rawMZ}`.quiet();
    const toon = stdout.toString().trim();
    expect(toon).toContain("=== Config ===");
    expect(toon).toContain("[2]:");
    expect(toon).toContain("- key: port");
    expect(toon).toContain("  value: \"8080\"");
  });

  test("markzero-toon tool > help payload structure", async () => {
    const { stdout } = await $`bun markzero-toon/markzero-toon.ts -h`.quiet();
    const blocks = decode(stdout.toString().trim());
    expect(blocks.length).toBe(5);
    const helpMap = blocks[4];
    expect(helpMap.usage).toEqual(blocks[3]);
  });
});
