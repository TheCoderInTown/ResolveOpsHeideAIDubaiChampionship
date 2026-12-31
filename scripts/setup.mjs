import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const envExample = path.join(root, ".env.example");
const envFile = path.join(root, ".env");
const dataDir = path.join(root, "data");

fs.mkdirSync(dataDir, { recursive: true });
if (!fs.existsSync(envFile) && fs.existsSync(envExample)) {
  fs.copyFileSync(envExample, envFile);
  console.log("Created .env from .env.example. Replace placeholder passwords before any hosted use.");
} else {
  console.log(".env already present or .env.example missing.");
}
console.log("Setup complete. Run npm run reset, then npm run dev.");
