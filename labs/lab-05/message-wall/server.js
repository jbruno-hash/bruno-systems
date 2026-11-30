// server.js — the BACKEND layer.
//
// The request/response flow for every request:
//   1. The browser sends an HTTP request (e.g. POST /messages with JSON).
//   2. Express runs "middleware" in order: logging, CORS, JSON parsing.
//   3. Express finds the matching route handler below and runs it.
//   4. The handler checks the input, calls the database layer (db.js),
//      and sends back a JSON response with a status code.
//   5. The browser's JavaScript (public/app.js) reads that response
//      and updates the page.

const express = require("express");
const cors = require("cors");
const path = require("node:path");
const { createTable, saveMessage, getAllMessages } = require("./db");

const PORT = process.env.PORT || 3000;
const MAX_LENGTH = 280; // "short messages" — same limit as the input box

const app = express();

// --- Middleware: runs on every request, before the routes ---

// Log each request so you can watch traffic in the terminal.
// We log when the response finishes, so we can include its status code.
app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    console.log(
      `[${new Date().toLocaleTimeString()}] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - start} ms)`
    );
  });
  next(); // hand the request to the next middleware/route
});

// CORS (Cross-Origin Resource Sharing): lets a page served from a different
// address (e.g. opening index.html straight from disk) call this API.
app.use(cors());

// Turn a JSON request body into a JavaScript object at req.body.
app.use(express.json());

// Serve the frontend files (index.html, style.css, app.js) from /public.
// Visiting http://localhost:3000/ returns public/index.html.
app.use(express.static(path.join(__dirname, "public")));

// --- Routes: the API ---

// GET /messages — return every message as a JSON array.
app.get("/messages", (req, res) => {
  try {
    const messages = getAllMessages();
    res.status(200).json(messages); // 200 OK
  } catch (err) {
    res.status(500).json({ success: false, error: "Could not load messages." }); // 500 = server's fault
  }
});

// POST /messages — save a new message.
// Expects a body like: { "content": "Hello wall!" }
app.post("/messages", (req, res) => {
  const content = typeof req.body?.content === "string" ? req.body.content.trim() : "";

  // Check the input first. Bad input is the client's fault -> 400 Bad Request.
  if (!content) {
    return res.status(400).json({ success: false, error: "Message cannot be empty." });
  }
  if (content.length > MAX_LENGTH) {
    return res
      .status(400)
      .json({ success: false, error: `Message must be ${MAX_LENGTH} characters or fewer.` });
  }

  try {
    const message = saveMessage(content);
    res.status(201).json({ success: true, message }); // 201 Created
  } catch (err) {
    res.status(500).json({ success: false, error: "Could not save message." });
  }
});

// If the request body isn't valid JSON, express.json() raises an error.
// This catches it and replies with 400 instead of an HTML error page.
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, error: "Request body must be valid JSON." });
  }
  console.error("[server] Unexpected error:", err);
  res.status(500).json({ success: false, error: "Something went wrong." });
});

// --- Start up ---
createTable(); // make sure the table exists before accepting requests
app.listen(PORT, () => {
  console.log(`Digital Message Wall running at http://localhost:${PORT}`);
});
