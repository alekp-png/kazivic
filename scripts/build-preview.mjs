import { execFileSync } from "node:child_process"
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const root = fileURLToPath(new URL("../", import.meta.url))
const output = join(root, "out")
const switcher = join("components", "version-switcher.tsx")
const navigationStyles = join("app", "navigation.css")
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

function runPnpm(args, cwd, env) {
  const pnpm = process.env.npm_execpath
  if (
    pnpm?.endsWith(".cjs") ||
    pnpm?.endsWith(".mjs") ||
    pnpm?.endsWith(".js")
  ) {
    run(process.execPath, [pnpm, ...args], cwd, env)
  } else if (process.platform === "win32") {
    run("cmd.exe", ["/d", "/c", "pnpm", ...args], cwd, env)
  } else {
    run("pnpm", args, cwd, env)
  }
}

function build(cwd, version, basePath = "") {
  runPnpm(["build"], cwd, {
    ...process.env,
    NEXT_PUBLIC_KAZIVIC_PREVIEW: "true",
    NEXT_PUBLIC_KAZIVIC_VERSION: version,
    NEXT_PUBLIC_KAZIVIC_VERSION_BASE: basePath,
  })
}

function applyPreviewNavigation(checkout) {
  // These snapshots use the header navigation from before the mobile tab bar.
  const classicNavigation = execFileSync("git", ["show", "v7:app/navigation.css"], { cwd: root })
  writeFileSync(join(checkout, navigationStyles), classicNavigation)
  const layoutPath = join(checkout, "app", "layout.tsx")
  let layout = readFileSync(layoutPath, "utf8")
  if (!layout.includes("./navigation.css")) {
    layout = layout.replace(
      /import ["']\.\/globals\.css["']/,
      '$&\nimport "./navigation.css"'
    )
  }
  if (!layout.includes("data-scroll-behavior=")) {
    layout = layout.replace(
      /<html(?=\s)/,
      '<html data-scroll-behavior="smooth"'
    )
  }
  writeFileSync(layoutPath, layout)
}

for (const version of versions) {
  run("git", ["rev-parse", "--verify", `refs/tags/${version}^{commit}`])
}

build(root, process.argv.includes("--draft") ? "draft" : versions.at(-1))
const archive = join(output, "versions")
mkdirSync(archive, { recursive: true })

// Build outside the working copy so the bundler sees each tag as its own project.
const scratchParent = realpathSync(join(root, ".."))
const scratch = realpathSync(
  mkdtempSync(join(scratchParent, ".kazivic-versions-"))
)
if (dirname(scratch) !== scratchParent) {
  throw new Error("The preview staging directory must be beside the project.")
}
try {
  for (const version of versions) {
    const checkout = join(scratch, version)
    const snapshot = join(scratch, version + ".tar")
    mkdirSync(checkout)
    run("git", [
      "archive",
      "--format=tar",
      "--output=" + snapshot,
      `refs/tags/${version}`,
    ])
    run("tar", ["-xf", snapshot, "-C", checkout])
    // Only older snapshots need the shared controls and navigation backport.
    if (Number(version.slice(1)) <= 6) {
      cpSync(join(root, switcher), join(checkout, switcher))
      applyPreviewNavigation(checkout)
    }
    if (version === "v8") {
      const preferencePath = join(checkout, "lib", "preview-preference.ts")
      const preferences = readFileSync(preferencePath, "utf8")
      writeFileSync(preferencePath, preferences.replace(
        "const available = !currentOnly || hasPreviewControls",
        "const available = (!currentOnly || hasPreviewControls) && !savedPreviewPreferences"
      ))
      const tiltPath = join(checkout, "lib", "card-tilt.ts")
      const tilt = readFileSync(tiltPath, "utf8")
      writeFileSync(tiltPath, tilt.replace(
        "function getSnapshot() {",
        "function getSnapshot() {\n  if (savedPreviewPreferences) return defaultSnapshot"
      ))
      const layoutPath = join(checkout, "app", "layout.tsx")
      const layout = readFileSync(layoutPath, "utf8")
      writeFileSync(layoutPath, layout.replace(
        'localStorage.getItem(${JSON.stringify(previewStorageKey("vidivic:site-font"))}) ?? ',
        ""
      ))
    }
    runPnpm(["install", "--frozen-lockfile"], checkout, {
      ...process.env,
      CI: "1",
    })
    build(checkout, version, `/versions/${version}`)
    cpSync(join(checkout, "out"), join(archive, version), { recursive: true })
  }

  mkdirSync(join(output, "_kazivic"), { recursive: true })
  writeFileSync(
    join(output, "_kazivic", "versions.json"),
    JSON.stringify({ versions }) + "\n"
  )
} finally {
  rmSync(scratch, { recursive: true, force: true })
}
