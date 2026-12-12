import { readFile, rename, rm, writeFile } from "node:fs/promises"
import { randomUUID } from "node:crypto"
import { join } from "node:path"
import { catalogTags, type CatalogEntry } from "@/lib/joke-catalog"

export const revalidate = false

const catalogPath = join(process.cwd(), "docs", "vicevi-catalog.json")
let pendingWrite: Promise<unknown> = Promise.resolve()

async function readEntries(): Promise<CatalogEntry[]> {
  return JSON.parse(await readFile(catalogPath, "utf8"))
}

export async function GET() {
  return Response.json(await readEntries(), { headers: { "Cache-Control": "no-store" } })
}

async function saveCatalog(request: Request) {
  const host = request.headers.get("host")
  if (!host || !/^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host) ||
      request.headers.get("origin") !== `http://${host}`) {
    return new Response(null, { status: 403 })
  }

  const change = await request.json().catch(() => null)
  if (!change || typeof change.id !== "string" || !/^[a-z0-9-]{1,100}$/.test(change.id) ||
      typeof change.text !== "string" || !change.text.trim() || !catalogTags.includes(change.tag) ||
      (change.deleted !== undefined && typeof change.deleted !== "boolean")) {
    return new Response(null, { status: 400 })
  }

  const save = pendingWrite.then(async () => {
    const entries = await readEntries()
    const index = entries.findIndex(({ id }) => id === change.id)
    if (index < 0 && (!change.id.startsWith("local-") || change.deleted !== undefined)) {
      return new Response(null, { status: 404 })
    }
    const next: CatalogEntry = { id: change.id, tag: change.tag, text: change.text.trim() }
    if (index === -1) entries.push(next)
    else entries[index] = change.deleted === undefined ? next : { ...entries[index], deleted: change.deleted }

    const temporaryPath = `${catalogPath}.${randomUUID()}.tmp`
    try {
      await writeFile(temporaryPath, JSON.stringify(entries, null, 2) + "\n", { flag: "wx" })
      await rename(temporaryPath, catalogPath)
    } finally {
      await rm(temporaryPath, { force: true })
    }
    return Response.json(entries)
  })
  pendingWrite = save.catch(() => {})
  return save
}

export const POST = process.env.NODE_ENV === "development" ? saveCatalog : undefined
