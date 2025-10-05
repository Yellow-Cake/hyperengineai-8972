import { execSync } from "child_process";
import fs from "fs/promises";
import path from "path";

const STATIC_ROUTES = [
  "/perp",
  "/markets",
  "/portfolio",
  "/portfolio/positions",
  "/portfolio/orders",
  "/portfolio/fee",
  "/portfolio/api-key",
  "/portfolio/setting",
  "/blocked",
  "/leaderboard",
];

interface SymbolInfo {
  symbol: string;
}

interface ApiResponse {
  success: boolean;
  data: {
    rows: SymbolInfo[];
  };
}

async function fetchSymbols(): Promise<string[]> {
  try {
    const response = await fetch("https://api.orderly.org/v1/public/info");
    const data = (await response.json()) as ApiResponse;
    return data.data.rows.map((row) => row.symbol);
  } catch (error) {
    console.error("Error fetching symbols:", error);
    return [];
  }
}

async function copyIndexToPath(indexPath: string, targetPath: string) {
  try {
    // Create parent directory if it doesn't exist
    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    await fs.copyFile(indexPath, targetPath);
    console.log(`Created: ${targetPath}`);
  } catch (error) {
    console.error(`Error copying to ${targetPath}:`, error);
  }
}

async function clearDirectory(dir: string) {
  try {
    await fs.rm(dir, { recursive: true, force: true });
    await fs.mkdir(dir, { recursive: true });
    console.log(`Cleared directory: ${dir}`);
  } catch (error) {
    console.error(`Error clearing directory ${dir}:`, error);
  }
}

async function main() {
  const buildDir = "./build/client";

  // Get the base path from environment variable or default to '/'
  const basePath = process.env.PUBLIC_PATH || "/";
  console.log(`Using base path: ${basePath}`);

  // Step 1: Clear build directory
  console.log("Clearing build directory...");
  await clearDirectory(buildDir);

  // Step 2: Run the regular build
  console.log("\nRunning regular build...");
  execSync("yarn build", { stdio: "inherit" });

  const indexPath = path.join(buildDir, "index.html");

  // Step 3: Create HTML files for static routes
  console.log("\nCreating static route files...");
  for (const route of STATIC_ROUTES) {
    const targetPath = path.join(buildDir, route, "index.html");
    await copyIndexToPath(indexPath, targetPath);
  }

  // Step 4: Fetch symbols and create perp route files
  console.log("\nFetching symbols and creating perp route files...");
  const symbols = await fetchSymbols();
  console.log(symbols);

  for (const symbol of symbols) {
    const targetPath = path.join(buildDir, "perp", symbol, "index.html");
    await copyIndexToPath(indexPath, targetPath);
  }

  // Step 5: Create 404.html for GitHub Pages fallback routing
console.log("\nCreating 404.html for GitHub Pages fallback...");
const fallbackPath = path.join(buildDir, "404.html");
await copyIndexToPath(indexPath, fallbackPath);

// Copy ALL public assets (ensures blocked.html is published)
await fs.cp(path.resolve("public"), buildDir, { recursive: true });
console.log("Copied /public ->", buildDir);
  
// Also copy to the build root (GitHub Pages serves from ./build)
const siteRoot = path.resolve("build");
await fs.cp(path.resolve("public"), siteRoot, { recursive: true });
await fs.copyFile(path.resolve("public", "blocked.html"), path.join(siteRoot, "blocked.html"));
console.log("Copied /public ->", siteRoot, "and ensured /blocked.html at site root");
  
// FINAL GUARANTEE: write blocked.html directly to both targets
const blockedHtml = `<!doctype html><html><head><meta charset="utf-8"/>
<title>Not available in your region</title>
<meta name="robots" content="noindex,nofollow"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<style>body{background:#0b0b0f;color:#eaeaea;font:16px/1.6 system-ui,-apple-system,Segoe UI,Roboto,Ubuntu,Cantarell,Noto Sans;margin:0}
main{max-width:720px;margin:72px auto;padding:0 24px}h1{font-size:28px;margin:0 0 12px}p{opacity:.9}</style></head>
<body><main><h1>Access restricted</h1>
<p>Manyu Perps isn’t available in your region. If you’re in the United States or Canada, perpetual trading features can’t be used from here.</p>
</main></body></html>`;

await fs.writeFile(path.join(buildDir, "blocked.html"), blockedHtml);
await fs.writeFile(path.join(siteRoot, "blocked.html"), blockedHtml);
console.log("Wrote blocked.html to", path.join(buildDir, "blocked.html"), "and", path.join(siteRoot, "blocked.html"));

console.log("\nBuild completed successfully!");

}

main().catch((error) => {
  console.error("Build failed:", error);
  process.exit(1);
});
