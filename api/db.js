import mysql from "mysql2/promise";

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
  const pool = mysql.createPool({
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
    database: config.database,
    connectionLimit: 10,
    charset: "utf8mb4",
    // Return DATE/DATETIME columns as strings so a week's start date is not
    // shifted by the server's time zone.
    dateStrings: true,
  });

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
