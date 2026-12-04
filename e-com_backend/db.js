const mysql = require("mysql2/promise");
require("dotenv").config();

// ============================================================
// ORIGINAL CODE (kept for reference - this is exactly what ran
// before the Cloudflare changes, and is still what runs when you
// start the app normally with `node server.js` / `npm start`):
// ============================================================
//
// const pool = mysql.createPool({
//   host: process.env.DB_HOST || "localhost",
//   user: process.env.DB_USER || "root",
//   password: process.env.DB_PASS || "root",
//   database: process.env.DB_NAME || "ShopDB",
//   port: process.env.DB_PORT || 3306,
//
//   waitForConnections: true,
//   connectionLimit: 10,
//   queueLimit: 0,
//
//   connectTimeout: 60000,
//
//   ssl: {
//     rejectUnauthorized: false,
//     minVersion: "TLSv1.2",
//   },
// });
//
// module.exports = pool;

// ============================================================
// NEW CODE (for Cloudflare):
//
// On Cloudflare, the database is D1 (Cloudflare's own built-in SQLite
// database, configured as the "DB" binding in wrangler.jsonc) instead
// of a MySQL server. D1's connection object (env.DB) has a different
// API than mysql2's pool (env.DB.prepare(sql).bind(...).all() instead
// of pool.query(sql, params)).
//
// Rather than rewrite every route file, this file builds a small
// "translator" object that LOOKS like the original mysql2 pool
// (same .query(), .getConnection() methods, same [rows] / [result]
// return shape) but can be switched to run on D1 underneath. This
// means routes/auth.js, routes/products.js and routes/orders.js did
// not need to change at all - they still call pool.query(...) exactly
// as before.
//
// One important detail: "cloudflare:workers" (which is how Cloudflare
// bindings like D1 are reached) can only be reached with ES "import"
// syntax, not the CommonJS "require()" this file otherwise uses. So
// this file cannot fetch the D1 binding itself. Instead, it starts out
// using the same mysql2 pool as before (harmless - mysql2 doesn't
// actually open a connection until the first query runs), and exposes
// setD1() below, which worker-entry.js (a small ES module file, used
// only when deploying to Cloudflare) calls once at startup to switch
// this pool over to D1, before any real request is handled.
// ============================================================

// Turns a "?" placeholder holding an array (used for "WHERE id IN (?)")
// into the several "?,?,?" placeholders D1 needs, the way mysql2 does
// this automatically. Without this, routes/orders.js's "IN (?)" queries
// (looking up items for several orders at once) would not work.
function expandArrayPlaceholders(sql, params) {
  let i = 0;
  const flatParams = [];
  const expandedSql = sql.replace(/\?/g, () => {
    const value = params[i++];
    if (Array.isArray(value)) {
      flatParams.push(...value);
      return value.map(() => "?").join(",");
    }
    flatParams.push(value);
    return "?";
  });
  return { sql: expandedSql, params: flatParams };
}

function makeD1Pool(getDb) {
  async function query(sql, params = []) {
    const { sql: expandedSql, params: flatParams } = expandArrayPlaceholders(
      sql,
      params,
    );
    const stmt = getDb().prepare(expandedSql).bind(...flatParams);
    const { results, meta } = await stmt.all();

    if (/^\s*select/i.test(expandedSql)) {
      // SELECT: behave like mysql2 and return the array of rows.
      return [results];
    }
    // INSERT/UPDATE/DELETE: behave like mysql2 and return a header
    // object with insertId / affectedRows.
    return [{ insertId: meta.last_row_id, affectedRows: meta.changes }];
  }

  return {
    query,
    async getConnection() {
      // D1 doesn't have MySQL-style multi-statement transactions
      // (BEGIN/COMMIT/ROLLBACK across separate round trips). For this
      // project's one transaction (creating an order + its items in
      // routes/orders.js), each statement is executed and committed
      // immediately as it runs. This means a failure partway through
      // won't roll back earlier statements the way it would on MySQL -
      // an acceptable trade-off for this project, but worth knowing.
      return {
        query,
        async beginTransaction() {},
        async commit() {},
        async rollback() {},
        release() {},
      };
    },
  };
}

const localPool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASS || "root",
  database: process.env.DB_NAME || "ShopDB",
  port: process.env.DB_PORT || 3306,

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,

  connectTimeout: 60000,

  ssl: {
    rejectUnauthorized: false,
    minVersion: "TLSv1.2",
  },
});

let activeImpl = localPool;

const pool = {
  query: (...args) => activeImpl.query(...args),
  getConnection: (...args) => activeImpl.getConnection(...args),

  // Called once by worker-entry.js on Cloudflare, before any request is
  // handled, to switch from the local mysql2 pool to D1.
  setD1(getDb) {
    activeImpl = makeD1Pool(getDb);
  },
};

module.exports = pool;
