// Reads and validates the API's settings from environment variables.

/**
 * @typedef {object} DbConfig
 * @property {string} host
 * @property {number} port
 * @property {string} user
 * @property {string} password
 * @property {string} database
 * @property {boolean} ssl                      connect over TLS (SQL_SSL)
 * @property {string | null} sslCa              CA certificate file for TLS (SQL_SSL_CA)
 * @property {boolean} allowPublicKeyRetrieval  let MySQL 8 send its RSA key over plain TCP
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

function flag(raw, name) {
  if (raw === undefined || raw.trim() === "") return false;
  const value = raw.trim().toLowerCase();
  if (["1", "true", "yes"].includes(value)) return true;
  if (["0", "false", "no"].includes(value)) return false;
  throw new ConfigError(`${name} must be true or false (got "${raw}")`);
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
      ssl: flag(env.SQL_SSL, "SQL_SSL") || Boolean(env.SQL_SSL_CA?.trim()),
      sslCa: env.SQL_SSL_CA?.trim() || null,
      allowPublicKeyRetrieval: flag(
        env.SQL_ALLOW_PUBLIC_KEY_RETRIEVAL,
        "SQL_ALLOW_PUBLIC_KEY_RETRIEVAL",
      ),
    },
  };
}
