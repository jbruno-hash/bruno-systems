// app.js — the FRONTEND logic. Runs in the browser, not on the server.
//
// It talks to the backend with fetch(), which sends HTTP requests:
//   - GET  /messages  when the page loads, to show existing messages
//   - POST /messages  when the form is submitted, to save a new one

// Where the backend lives. When the page is served by our Express server this
// is the same address, so "" (relative URLs) works. If you open index.html
// straight from disk instead, point it at the server explicitly.
const API_BASE = location.protocol === "file:" ? "http://localhost:3000" : "";

const form = document.getElementById("messageForm");
const input = document.getElementById("messageInput");
const list = document.getElementById("messageList");
const statusEl = document.getElementById("status");

// Show an error message under the form (or clear it with an empty string).
function showStatus(text) {
  statusEl.textContent = text;
}

// Turn SQLite's timestamp ("2026-11-29 21:30:00", stored in UTC) into a
// readable local date and time.
function formatTime(createdAt) {
  const date = new Date(createdAt.replace(" ", "T") + "Z");
  return date.toLocaleString();
}

// Build one <li> for a message object { id, content, created_at }.
// We use textContent (not innerHTML) so any HTML someone types is shown as
// plain text instead of being run as code.
function createMessageElement(message) {
  const li = document.createElement("li");

  const text = document.createElement("span");
  text.textContent = message.content;

  const time = document.createElement("span");
  time.className = "time";
  time.textContent = formatTime(message.created_at);

  li.append(text, time);
  return li;
}

// Replace everything in the list with the given array of messages.
function renderMessages(messages) {
  list.innerHTML = "";
  if (messages.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = "No messages yet. Be the first to post!";
    list.append(empty);
    return;
  }
  for (const message of messages) {
    list.append(createMessageElement(message));
  }
}

// Send GET /messages and display what comes back.
// Called once when the page loads.
async function loadMessages() {
  try {
    const response = await fetch(`${API_BASE}/messages`);
    if (!response.ok) throw new Error(`Server responded with ${response.status}`);
    const messages = await response.json(); // the JSON array from the server
    renderMessages(messages);
    showStatus("");
  } catch (err) {
    showStatus("Couldn't load messages. Is the server running?");
    console.error(err);
  }
}

// Handle the form submit: send POST /messages with the typed text, then add
// the saved message to the top of the list — no page reload.
async function postMessage(event) {
  event.preventDefault(); // stop the browser's default full-page form submit

  const content = input.value.trim();
  if (!content) return;

  const button = form.querySelector("button");
  button.disabled = true;

  try {
    const response = await fetch(`${API_BASE}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" }, // tell the server the body is JSON
      body: JSON.stringify({ content }),
    });
    const data = await response.json(); // { success, message } or { success, error }

    if (!response.ok) {
      showStatus(data.error || "Couldn't post your message.");
      return;
    }

    // Success: remove the "no messages" note if it's there, then show the new message first.
    list.querySelector(".empty")?.remove();
    list.prepend(createMessageElement(data.message));
    input.value = "";
    showStatus("");
  } catch (err) {
    showStatus("Couldn't reach the server. Is it running?");
    console.error(err);
  } finally {
    button.disabled = false;
    input.focus();
  }
}

// Wire everything up.
form.addEventListener("submit", postMessage);
loadMessages();
