// Local PostgreSQL for development (no install needed). Data lives in ./.local-db (git-ignored).
import EmbeddedPostgres from "embedded-postgres";
import fs from "node:fs";

const pg = new EmbeddedPostgres({ databaseDir: "./.local-db", user: "postgres", password: "postgres", port: 5432, persistent: true });
if (!fs.existsSync("./.local-db/PG_VERSION")) await pg.initialise();
await pg.start();
try { await pg.createDatabase("sujoyghoshal"); } catch {}
console.log("Local PostgreSQL ready on localhost:5432 (database: sujoyghoshal). Ctrl+C to stop.");
const stop = async () => { await pg.stop(); process.exit(0); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
setInterval(() => {}, 1 << 30);
