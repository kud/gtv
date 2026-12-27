import { beforeEach, describe, expect, it, vi } from "vitest"

// config.ts persists to a single JSON file via node:fs. We fake the
// filesystem in memory so the suite is deterministic, offline, and never
// touches the real ~/.config/gtv/config.json on the machine running it.
const virtualFile: { exists: boolean; content: string } = {
  exists: false,
  content: "",
}

vi.mock("node:fs", () => ({
  default: {
    existsSync: vi.fn(() => virtualFile.exists),
    readFileSync: vi.fn(() => virtualFile.content),
    writeFileSync: vi.fn((_path: string, content: string) => {
      virtualFile.exists = true
      virtualFile.content = content
    }),
    mkdirSync: vi.fn(),
    chmodSync: vi.fn(),
    unlinkSync: vi.fn(() => {
      virtualFile.exists = false
      virtualFile.content = ""
    }),
  },
}))

const {
  readStore,
  listDevices,
  getCurrentDevice,
  findDevice,
  upsertDevice,
  setCurrentDevice,
  removeDevices,
  deleteConfig,
  readPreferences,
  writePreferences,
} = await import("./config.js")

const seed = (store: unknown): void => {
  virtualFile.exists = true
  virtualFile.content = JSON.stringify(store)
}

beforeEach(() => {
  virtualFile.exists = false
  virtualFile.content = ""
})

describe("readStore", () => {
