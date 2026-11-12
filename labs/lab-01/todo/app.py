"""A simple to-do list app built with Streamlit, using a JSON file as the database."""

import json
import uuid
from pathlib import Path

import streamlit as st

# The "database": a JSON file stored next to this script.
DB_PATH = Path(__file__).parent / "todos.json"


def load_todos() -> list[dict]:
    """Read all tasks from the JSON file. Returns an empty list if the file doesn't exist yet."""
    if not DB_PATH.exists():
        return []
    try:
        return json.loads(DB_PATH.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        st.error("todos.json is not valid JSON. Fix or delete the file to start fresh.")
        return []


def save_todos(todos: list[dict]) -> None:
    """Write all tasks back to the JSON file."""
    DB_PATH.write_text(json.dumps(todos, indent=2), encoding="utf-8")


st.set_page_config(page_title="To-Do List", page_icon="✅")
st.title("✅ To-Do List")

todos = load_todos()

# --- Add a new task ---
# A form groups the text box and button, and clear_on_submit empties the box after adding.
with st.form("add_task", clear_on_submit=True):
    new_task = st.text_input("New task", placeholder="What do you need to do?")
    submitted = st.form_submit_button("Add")

if submitted:
    text = new_task.strip()
    if text:
        todos.append({"id": uuid.uuid4().hex, "text": text, "done": False})
        save_todos(todos)
        st.rerun()
    else:
        st.warning("Type something before adding a task.")

# --- Show the list ---
if not todos:
    st.info("No tasks yet. Add one above!")
else:
    remaining = sum(1 for t in todos if not t["done"])
    st.caption(f"{remaining} of {len(todos)} task(s) left")

    for todo in todos:
        col_check, col_delete = st.columns([0.85, 0.15])

        with col_check:
            checked = st.checkbox(todo["text"], value=todo["done"], key=f"done_{todo['id']}")
            if checked != todo["done"]:
                todo["done"] = checked
                save_todos(todos)
                st.rerun()

        with col_delete:
            if st.button("🗑️", key=f"delete_{todo['id']}", help="Delete this task"):
                todos = [t for t in todos if t["id"] != todo["id"]]
                save_todos(todos)
                st.rerun()

    # --- Clear all completed tasks ---
    if any(t["done"] for t in todos):
        if st.button("Clear completed"):
            save_todos([t for t in todos if not t["done"]])
            st.rerun()
