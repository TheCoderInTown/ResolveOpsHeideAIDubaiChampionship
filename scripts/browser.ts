import fs from "node:fs";

/** Finds an installed Chrome or Edge. Set CHROME_PATH to override. */
export function findBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
  ];
  const found = candidates.find((item) => item && fs.existsSync(item));
  if (!found) throw new Error("Chrome or Edge not found. Set CHROME_PATH.");
  return found;
}
