// Reads and validates the API's settings from environment variables.

/**
 * @typedef {object} DbConfig
 * @property {string} host
 * @property {number} port
 * @property {string} user
 * @property {string} password
 * @property {string} database
 */

export class ConfigError extends Error {}

function port(raw, name, fallback) {
  if (raw === undefined || raw.trim() === "") return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1 || value > 65535) {
    throw new ConfigError(`${name} must be a port number from 1 to 65535 (got "${raw}")`);
  }
  return value;
}

/**
 * @param {NodeJS.ProcessEnv} [env]
 */
export function loadConfig(env = process.env) {
  const missing = ["SQL_USER", "SQL_DATABASE"].filter((name) => !env[name]?.trim());
  if (missing.length) {
    throw new ConfigError(`Missing ${missing.join(" and ")} (see api/.env.example)`);
  }

  return {
    port: port(env.PORT, "PORT", 7000),
    corsOrigin: (env.CORS_ORIGIN || "http://localhost:3000")
      .split(",")
      .map((o) => o.trim())
      .filter(Boolean),
    staticDir: env.STATIC_DIR?.trim() || null,
    /** @type {DbConfig} */
    db: {
      host: env.SQL_HOST?.trim() || "127.0.0.1",
      port: port(env.SQL_PORT, "SQL_PORT", 3306),
      user: env.SQL_USER.trim(),
      password: env.SQL_PASSWORD ?? "",
      database: env.SQL_DATABASE.trim(),
    },
  };
}
