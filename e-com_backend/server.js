const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();

app.use(
  cors({
    origin: true,
    credentials: true,
  }),
);

app.use(express.json());

const pool = require("./db");

(async () => {
  try {
    const connection = await pool.getConnection();
    console.log("✅ Database connected successfully");
    connection.release();
  } catch (err) {
    console.error("❌ Database connection failed:", err);
  }
})();

console.log("DB_HOST:", process.env.DB_HOST);
console.log("DB_USER:", process.env.DB_USER);
console.log("DB_NAME:", process.env.DB_NAME);
console.log("DB_PORT:", process.env.DB_PORT);

// Routes
const productsRouter = require("./routes/products");
const authRouter = require("./routes/auth");
const ordersRouter = require("./routes/orders");

// Correct backend routes
app.use("/api/products", productsRouter);
app.use("/api/auth", authRouter);
app.use("/api/orders", ordersRouter);

// Correct backend port
const PORT = process.env.PORT || 5000;

// ============================================================
// ORIGINAL CODE (kept for reference - this is exactly what ran
// before the Cloudflare changes). This still runs unchanged when
// you start the app locally with `node server.js` / `npm start`:
// ============================================================
if (require.main === module) {
  app.listen(PORT, () => console.log(`✅ Server running on port ${PORT}`));
}

// ============================================================
// NEW CODE (for Cloudflare):
//
// Cloudflare's worker-entry.js (a separate small file, only used when
// deploying) imports "app" from this file and wires it up to Workers
// itself - it does not run through the block above. "require.main ===
// module" is only true when this file is run directly (node server.js),
// so on Cloudflare, only worker-entry.js's own app.listen() call runs.
// ============================================================
module.exports = app;
