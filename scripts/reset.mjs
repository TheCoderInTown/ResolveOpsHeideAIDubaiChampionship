import { resetDbFile } from "../src/lib/db.ts";
import { createSession } from "../src/lib/seed.ts";

resetDbFile();
const sessionId = createSession("demo", "Heidi demo");
console.log(`Database reset. Demo session ${sessionId} created.`);
