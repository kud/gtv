import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const modeOf = (target: string): number => fs.statSync(target).mode & 0o777

describe.skipIf(process.platform === "win32")("store permissions", () => {
  let home: string

  beforeEach(() => {
    home = fs.mkdtempSync(path.join(os.tmpdir(), "gtv-home-"))
    vi.stubEnv("HOME", home)
    vi.resetModules()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    fs.rmSync(home, { recursive: true, force: true })
  })

  it("creates the store for its owner only", async () => {
    const { upsertDevice, CONFIG_PATH } = await import("./config.js")

    upsertDevice({ host: "10.0.0.5" })

    expect(CONFIG_PATH.startsWith(home)).toBe(true)
    expect(modeOf(CONFIG_PATH)).toBe(0o600)
    expect(modeOf(path.dirname(CONFIG_PATH))).toBe(0o700)
  })

  it("leaves the shared parent folder alone", async () => {
    const parent = path.join(home, ".config")
    fs.mkdirSync(parent)
    fs.chmodSync(parent, 0o755)
    const { upsertDevice } = await import("./config.js")

    upsertDevice({ host: "10.0.0.5" })

    expect(modeOf(parent)).toBe(0o755)
  })

  it.each(["read", "write"])(
    "tightens an existing store on %s",
    async (use) => {
      const { listDevices, writePreferences, CONFIG_PATH } =
        await import("./config.js")
      fs.mkdirSync(path.dirname(CONFIG_PATH), { recursive: true })
      fs.writeFileSync(
        CONFIG_PATH,
        JSON.stringify({ devices: [{ host: "10.0.0.5" }] }),
      )
      fs.chmodSync(path.dirname(CONFIG_PATH), 0o755)
      fs.chmodSync(CONFIG_PATH, 0o644)

      if (use === "read") listDevices()
      else writePreferences({ theme: "dark" })

      expect(modeOf(CONFIG_PATH)).toBe(0o600)
      expect(modeOf(path.dirname(CONFIG_PATH))).toBe(0o700)
      expect(listDevices()).toEqual([{ host: "10.0.0.5" }])
    },
  )
})
