import fs from "node:fs";
import mysql from "mysql2/promise";

/**
 * Connection options shared by the pool and the integration tests.
 *
 * MySQL 8 users authenticate with caching_sha2_password by default. Over a
 * plain TCP connection that needs the server's RSA public key, which mysql2
 * only fetches when allowPublicKeyRetrieval is on. Use TLS (SQL_SSL) for a
 * database reached over a network you do not control; allowing key retrieval
 * is fine on localhost or a private Docker network.
 *
 * @param {import("./config.js").DbConfig} config
 */
export function connectionOptions(config) {
  return {
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
    database: config.database,
    charset: "utf8mb4",
    // Return DATE/DATETIME columns as strings so a week's start date is not
    // shifted by the server's time zone.
    dateStrings: true,
    ssl: config.ssl
      ? config.sslCa
        ? { ca: fs.readFileSync(config.sslCa, "utf8") }
        : {}
      : undefined,
    allowPublicKeyRetrieval: config.allowPublicKeyRetrieval,
  };
}

/**
 * Create a MySQL connection pool and return a promise-based
 * `query(sql, params)` helper that resolves to the rows (for SELECT) or the
 * result header with `insertId` / `affectedRows` (for INSERT/UPDATE/DELETE).
 *
 * Always pass user input through `params` (the `?` placeholders), never by
 * building SQL strings, so values are escaped by the driver.
 *
 * @param {import("./config.js").DbConfig} config
 */
export function createDb(config) {
  const pool = mysql.createPool({ ...connectionOptions(config), connectionLimit: 10 });

  /**
   * @param {string} sql
   * @param {unknown[]} [params]
   * @returns {Promise<any>}
   */
  async function query(sql, params = []) {
    const [result] = await pool.query(sql, params);
    return result;
  }

  return { query, close: () => pool.end() };
}
