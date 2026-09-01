/**
 * PURPOSE:
 *   Starts the backend HTTP server and manages the application process lifecycle.
 *
 * RESPONSIBILITIES:
 *   - Load the configured Express application.
 *   - Start the HTTP server on the configured port.
 *   - Handle process-level startup and shutdown behavior.
 *   - Gracefully shut down resources when the process receives termination signals.
 *
 * ARCHITECTURAL ROLE:
 *   Application entry point. This is the boundary between the application
 *   itself and the Node.js runtime.
 *
 * REQUIREMENTS:
 *   - The server must use the application created by `app.ts`.
 *   - Configuration must be validated before the server begins listening.
 *   - The server must listen on the configured host and port.
 *   - Shutdown must stop accepting new requests and release database resources.
 *
 * CONSTRAINTS:
 *   - Must not contain route definitions.
 *   - Must not contain business logic.
 *   - Must not contain database queries.
 *   - Must not configure individual Express routes or middleware.
 *
 * DEPENDENCIES:
 *   - `app.ts` for the configured Express application.
 *   - `config` for validated runtime configuration.
 *   - Database infrastructure for graceful connection-pool shutdown.
 *
 * NOTES:
 *   `app.ts` is intentionally separated from this file so the Express
 *   application can be imported by tests without starting an HTTP server.
 */

import express from "express";
import cors from "cors";
import pg from "pg";
import "dotenv/config";

const { Pool } = pg;

const app = express();

app.use(cors());
app.use(express.json());

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

app.get("/api/forms", async (_req, res) => {
  const result = await pool.query(`
        SELECT *

        FROM forms
    `);

  res.json(result.rows);
});

app.listen(process.env.PORT, () => {
  console.log(`Server running on port ${process.env.PORT}`);
});
