## DevTools: posting a message

- **Method:** POST
- **URL:** http://localhost:3000/messages
- **Status:** 201 Created
- **Request body (what the browser sent):** `{"content":"greetings"}`
- **Response body (what the server sent back):** `{"success": true, "message": {"id": 4, "content": "greetings", "created_at": "2026-11-30 05:43:47"}}`
- **Note:** the server added the id and created_at. created_at is in UTC, which is why it says 05:43 the next day instead of 9:43 PM my time.

## Code trace

What happened in the code when I posted "greetings". All paths are inside `message-wall/`.

### 1. Frontend: the form is submitted (browser)

- `public/index.html:14`: the `<form id="messageForm">` holds the text input (`id="messageInput"`, line 17). Pressing **Post** fires the form's `submit` event.
- `public/app.js:115`: `form.addEventListener("submit", postMessage)` was set up when the page loaded, so the browser calls **`postMessage()`**.
- `public/app.js:78`: `postMessage(event)` starts.
  - Line 79: `event.preventDefault()` stops the browser from doing a normal full-page form submit (which would reload the page).
  - Line 81: reads the text from the input and trims spaces → `"greetings"`.
  - Line 85: disables the Post button so it can't be double-clicked.

### 2. Frontend → Backend: the request

- `public/app.js:88-91`: `fetch()` sends the HTTP request:
  - Method: `POST` (line 89)
  - URL: `/messages`, which is `http://localhost:3000/messages` (line 88)
  - Header: `Content-Type: application/json` (line 90)
  - Body: `JSON.stringify({ content })` → `{"content":"greetings"}` (line 91)

### 3. Backend: Express receives it (server)

The request passes through the middleware in order before it reaches a route:

- `server.js:26`: the logging middleware starts a timer. It prints the log line later (line 28-29), once the response is finished.
- `server.js:38`: `cors()` adds the CORS headers.
- `server.js:41`: `express.json()` turns the JSON body into a JavaScript object, `req.body = { content: "greetings" }`.
- `server.js:45`: `express.static` only serves files from `public/`. There's no file called `messages`, so it passes the request on.
- `server.js:61`: **`app.post("/messages", ...)`** matches the method and URL, so this route handles it.
  - Line 62: reads `req.body.content` and trims it → `"greetings"`.
  - Line 65: is it empty? No.
  - Line 68: is it over 280 characters? No.
  - Line 75: calls **`saveMessage(content)`** in the database layer.

### 4. Database: the SQL that ran

- `db.js:39`: `saveMessage("greetings")` starts.
- `db.js:42-43`: runs
  ```sql
  INSERT INTO messages (content) VALUES (?)
  ```
  with `?` filled in safely as `"greetings"`. The SQL only supplies `content`. SQLite fills in the other two columns using the table's rules:
  - `id` = 4, the next number (`AUTOINCREMENT`, `db.js:24`)
  - `created_at` = the current time in UTC (`DEFAULT CURRENT_TIMESTAMP`, `db.js:26`)
- `db.js:44-46`: reads the new row back using the new id (`result.lastInsertRowid` = 4):
  ```sql
  SELECT id, content, created_at FROM messages WHERE id = ?
  ```
  → returns `{ id: 4, content: "greetings", created_at: "2026-11-30 05:43:47" }` to the server.

### 5. Backend → Frontend: the response

- `server.js:76`: `res.status(201).json({ success: true, message })` sends back:
  - Status: **201 Created**
  - Body: `{"success": true, "message": {"id": 4, "content": "greetings", "created_at": "2026-11-30 05:43:47"}}`
- `server.js:29`: the response is finished, so the logging middleware prints `POST /messages -> 201` in the terminal.

### 6. Frontend: the page updates (no reload)

- `public/app.js:93`: `response.json()` turns the response body back into an object, `data`.
- Line 95: `response.ok` is true (201 counts as success), so the error branch is skipped.
- Line 101: removes the "No messages yet" note if it was showing.
- Line 102: `createMessageElement(data.message)` (line 32) builds a new `<li>`. The text goes in with `textContent` (line 36), and the time goes through `formatTime()` (line 24), which converts the UTC time to my local time (9:43 PM). `list.prepend(...)` puts the new message at the top of `#messageList`.
- Line 103: clears the input box.
- Lines 108-110 (`finally`): turns the Post button back on and puts the cursor back in the input.
