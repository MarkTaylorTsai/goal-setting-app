// Starts the goal-setting API. Settings come from environment variables
// (api/.env locally; see .env.example).
import dotenv from "dotenv";
import { createApp } from "./app.js";
import { ConfigError, loadConfig } from "./config.js";
import { createDb } from "./db.js";

dotenv.config({ quiet: true });

let config;
try {
  config = loadConfig();
} catch (error) {
  if (error instanceof ConfigError) {
    console.error(`Invalid configuration: ${error.message}`);
    process.exit(1);
  }
  throw error;
}

const db = createDb(config.db);
const app = createApp({ db, corsOrigin: config.corsOrigin, staticDir: config.staticDir });

const server = app.listen(config.port, () => {
  console.log(`Goal API listening on http://localhost:${config.port}`);
  if (config.staticDir) console.log(`Serving the front end from ${config.staticDir}`);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    server.close(() => {
      db.close().finally(() => process.exit(0));
    });
  });
}
