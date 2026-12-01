import { execFileSync } from "node:child_process"
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const root = fileURLToPath(new URL("../", import.meta.url))
const output = join(root, "out")
const switcher = join("components", "version-switcher.tsx")
const { versions } = JSON.parse(
  readFileSync(join(root, "preview-versions.json"), "utf8")
)

if (
  !Array.isArray(versions) ||
  !versions.length ||
  versions.some((label, index) => label !== `v${index + 1}`)
) {
  throw new Error(
    "preview-versions.json must list consecutive versions beginning with v1."
  )
}

function run(command, args, cwd = root, env = process.env) {
  execFileSync(command, args, { cwd, env, stdio: "inherit" })
}

function build(cwd, version, basePath = "") {
  run("pnpm", ["build"], cwd, {
    ...process.env,
    NEXT_PUBLIC_KAZIVIC_PREVIEW: "true",
    NEXT_PUBLIC_KAZIVIC_VERSION: version,
    NEXT_PUBLIC_KAZIVIC_VERSION_BASE: basePath,
  })
}

for (const version of versions) {
  run("git", ["rev-parse", "--verify", `refs/tags/${version}^{commit}`])
}

build(root, process.argv.includes("--draft") ? "draft" : versions.at(-1))
const archive = join(output, "versions")
mkdirSync(archive, { recursive: true })

const scratch = mkdtempSync(join(tmpdir(), "kazivic-versions-"))
try {
  for (const version of versions) {
    const checkout = join(scratch, version)
    run("git", [
      "worktree",
      "add",
      "--detach",
      "--quiet",
      checkout,
      `refs/tags/${version}`,
    ])
    try {
      // Keep saved app content intact while sharing the latest preview controls.
      cpSync(join(root, switcher), join(checkout, switcher))
      run("pnpm", ["install", "--frozen-lockfile"], checkout, {
        ...process.env,
        CI: "1",
      })
      build(checkout, version, `/versions/${version}`)
      cpSync(join(checkout, "out"), join(archive, version), { recursive: true })
    } finally {
      run("git", ["worktree", "remove", "--force", checkout])
    }
  }
} finally {
  rmSync(scratch, { recursive: true, force: true })
}

mkdirSync(join(output, "_kazivic"), { recursive: true })
writeFileSync(
  join(output, "_kazivic", "versions.json"),
  JSON.stringify({ versions }) + "\n"
)
