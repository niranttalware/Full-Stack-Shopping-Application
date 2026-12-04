// This file exists only for Cloudflare Workers - it is NOT used when you
// run the app locally (`node server.js` runs server.js directly).
//
// httpServerHandler is how a normal Express app is served on Cloudflare
// Workers. A Worker doesn't keep a process sitting open on a port forever
// the way a normal server does - it wakes up per request instead.
// httpServerHandler bridges that gap: the Express app still calls
// app.listen() internally (it needs a port to attach its routes to), but
// httpServerHandler is what Cloudflare actually calls on every incoming
// request.
import { httpServerHandler } from "cloudflare:node";
import { env } from "cloudflare:workers";
import app from "./server.js";
import pool from "./db.js";

// db.js is CommonJS and can't reach "cloudflare:workers" itself (that
// module only works with ES "import", not "require()"). This file can,
// so it hands the D1 database down to db.js here, before the app is
// allowed to handle any real request.
pool.setD1(() => env.DB);

// Number(): `wrangler dev` loads .env, which makes PORT a string ("5000");
// httpServerHandler requires a number. On Cloudflare PORT is unset -> 5000.
const PORT = Number(process.env.PORT) || 5000;
app.listen(PORT);

export default httpServerHandler({ port: PORT });
