const mysql = require("mysql");

/**
 * Create a MySQL connection pool from environment variables and return a
 * promise-based `query(sql, params)` helper.
 *
 * Always pass user input through `params` (the `?` placeholders), never by
 * building SQL strings, so values are escaped by the driver.
 */
function createDb(env = process.env) {
  const pool = mysql.createPool({
    host: env.SQL_HOST || "127.0.0.1",
    port: Number(env.SQL_PORT) || 3306,
    user: env.SQL_USER,
    password: env.SQL_PASSWORD,
    database: env.SQL_DATABASE,
    connectionLimit: 10,
    charset: "utf8mb4",
    // Return DATE/DATETIME columns as strings so a week's start date is not
    // shifted by the server's time zone.
    dateStrings: true,
  });

  function query(sql, params = []) {
    return new Promise((resolve, reject) => {
      pool.query(sql, params, (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    });
  }

  function close() {
    return new Promise((resolve) => pool.end(() => resolve()));
  }

  return { query, close };
}

module.exports = { createDb };
