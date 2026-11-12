"""Monthly budget app.

Enter your monthly income and fixed expenses, then log spending through the
month to see how much spending money you have left. Everything is saved to
budget_data.json next to this file.

Run it with:  python -m streamlit run app.py
"""

import calendar
import json
import os
import uuid
from datetime import date
from pathlib import Path

import streamlit as st

DATA_FILE = Path(__file__).parent / "budget_data.json"


# ---------- Saving and loading ----------


def load_data() -> dict:
    """Read the budget from the JSON file, or start fresh if there isn't one yet."""
    if not DATA_FILE.exists():
        return {"income": 0.0, "fixed_expenses": [], "spending": [], "extra_income": []}
    try:
        data = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError) as err:
        # Stop instead of overwriting a file we couldn't read.
        st.error(
            f"Couldn't read {DATA_FILE.name} ({err}). Fix or move the file, then refresh.",
            title="Data file problem",
        )
        st.stop()
    data.setdefault("income", 0.0)
    data.setdefault("fixed_expenses", [])
    data.setdefault("spending", [])
    data.setdefault("extra_income", [])
    return data


def save_data(data: dict) -> None:
    """Write to a temporary file first, then swap it in, so a crash can't corrupt the data."""
    temp_file = DATA_FILE.with_suffix(".tmp")
    temp_file.write_text(json.dumps(data, indent=2), encoding="utf-8")
    os.replace(temp_file, DATA_FILE)


def money(amount: float) -> str:
    """Format a number as dollars, e.g. -12.5 -> -$12.50."""
    sign = "-" if amount < 0 else ""
    return f"{sign}${abs(amount):,.2f}"


def md_money(amount: float) -> str:
    """Dollars for Markdown text, where a bare $ can be read as a math formula."""
    return money(amount).replace("$", "\\$")


# ---------- Actions (run when you click a button or change a value) ----------


def save_income() -> None:
    data = load_data()
    data["income"] = st.session_state.income or 0.0
    save_data(data)


def add_fixed_expense() -> None:
    name = (st.session_state.fixed_name or "").strip()
    amount = st.session_state.fixed_amount
    if not name or not amount or amount <= 0:
        st.toast("Enter a name and an amount above $0.", icon=":material/error:")
        return
    data = load_data()
    data["fixed_expenses"].append(
        {"id": uuid.uuid4().hex, "name": name, "amount": round(amount, 2)}
    )
    save_data(data)


def add_entry(list_name: str, prefix: str) -> None:
    """Add a dated entry to "spending" or "extra_income" from the form whose keys start with prefix."""
    description = (st.session_state[f"{prefix}_description"] or "").strip()
    amount = st.session_state[f"{prefix}_amount"]
    entry_date = st.session_state[f"{prefix}_date"]
    if not description or not amount or amount <= 0:
        st.toast("Enter a description and an amount above $0.", icon=":material/error:")
        return
    data = load_data()
    data[list_name].append(
        {
            "id": uuid.uuid4().hex,
            "date": entry_date.isoformat(),
            "description": description,
            "amount": round(amount, 2),
        }
    )
    save_data(data)
    # Jump to the month of the entry you just added.
    st.session_state.month = entry_date.strftime("%Y-%m")


def delete_item(list_name: str, item_id: str) -> None:
    data = load_data()
    data[list_name] = [item for item in data[list_name] if item["id"] != item_id]
    save_data(data)


def entry_form(list_name: str, prefix: str, placeholder: str) -> None:
    """A date / description / amount form that adds to list_name."""
    with st.form(f"add_{list_name}", clear_on_submit=True):
        with st.container(horizontal=True, vertical_alignment="bottom"):
            st.date_input("Date", value="today", key=f"{prefix}_date")
            st.text_input("Description", placeholder=placeholder, key=f"{prefix}_description")
            st.number_input(
                "Amount", min_value=0.0, step=1.0, format="%.2f", value=None,
                placeholder="0.00", key=f"{prefix}_amount",
            )
        st.form_submit_button(
            "Add", icon=":material/add:", type="primary",
            on_click=add_entry, args=(list_name, prefix),
        )


def entry_list(entries: list, list_name: str, empty_message: str) -> None:
    """Show dated entries, newest first, each with a delete button."""
    if not entries:
        st.caption(empty_message)
    for entry in sorted(entries, key=lambda e: e["date"], reverse=True):
        date_col, desc_col, amount_col, delete_col = st.columns(
            [1.2, 4, 1.5, 1], vertical_alignment="center"
        )
        date_col.text(date.fromisoformat(entry["date"]).strftime("%b %d"))
        desc_col.text(entry["description"])
        amount_col.text(money(entry["amount"]))
        delete_col.button(
            "Delete",
            icon=":material/delete:",
            type="tertiary",
            key=f"delete_{list_name}_{entry['id']}",
            on_click=delete_item,
            args=(list_name, entry["id"]),
            help=f"Remove {entry['description']}",
        )


# ---------- Page ----------

st.set_page_config(page_title="Monthly budget", page_icon=":material/savings:")
data = load_data()

# Sidebar: income and fixed expenses (these stay the same from month to month).
with st.sidebar:
    st.header("Monthly setup", anchor=False)
    st.number_input(
        "Monthly income (take-home)",
        min_value=0.0,
        step=50.0,
        format="%.2f",
        value=float(data["income"]),
        key="income",
        on_change=save_income,
    )

    st.subheader("Fixed expenses", anchor=False)
    st.caption("Bills that are the same every month, like rent or a phone plan.")
    for expense in data["fixed_expenses"]:
        name_col, amount_col, delete_col = st.columns([3, 2, 1], vertical_alignment="center")
        name_col.text(expense["name"])
        amount_col.text(money(expense["amount"]))
        delete_col.button(
            "Delete",
            icon=":material/delete:",
            type="tertiary",
            key=f"delete_fixed_{expense['id']}",
            on_click=delete_item,
            args=("fixed_expenses", expense["id"]),
            help=f"Remove {expense['name']}",
        )

    with st.form("add_fixed_expense", clear_on_submit=True):
        st.text_input("Name", placeholder="Rent", key="fixed_name")
        st.number_input(
            "Amount", min_value=0.0, step=10.0, format="%.2f", value=None,
            placeholder="0.00", key="fixed_amount",
        )
        st.form_submit_button(
            "Add fixed expense", icon=":material/add:", on_click=add_fixed_expense
        )

# Main area: pick a month, see the summary, log spending.
st.title("Monthly budget", anchor=False)

this_month = date.today().strftime("%Y-%m")
all_dated = data["spending"] + data["extra_income"]
months = sorted({e["date"][:7] for e in all_dated} | {this_month}, reverse=True)
month = st.selectbox(
    "Month",
    months,
    format_func=lambda m: date.fromisoformat(m + "-01").strftime("%B %Y"),
    key="month",
)

income = float(data["income"])
fixed_total = sum(e["amount"] for e in data["fixed_expenses"])
month_spending = [tx for tx in data["spending"] if tx["date"].startswith(month)]
spent = sum(tx["amount"] for tx in month_spending)
month_extra = [e for e in data["extra_income"] if e["date"].startswith(month)]
extra = sum(e["amount"] for e in month_extra)
spending_money = income + extra - fixed_total
left = spending_money - spent

with st.container(horizontal=True):
    st.metric("Income", money(income), border=True)
    st.metric("Extra income", money(extra), border=True)
    st.metric("Fixed expenses", money(fixed_total), border=True)
    st.metric("Spent this month", money(spent), border=True)
    st.metric("Left to spend", money(left), border=True)

if income == 0 and extra == 0:
    st.info("Start by entering your monthly income and fixed expenses in the sidebar.")
elif left < 0:
    st.error(f"You're {md_money(-left)} over your spending money for this month.")
elif spending_money > 0:
    used = spent / spending_money
    st.progress(min(used, 1.0), text=f"{used:.0%} of your {md_money(spending_money)} spending money used")
    if month == this_month:
        today = date.today()
        days_left = calendar.monthrange(today.year, today.month)[1] - today.day + 1
        st.caption(f"That's about {md_money(left / days_left)} a day for the {days_left} days left this month.")

st.subheader("Log spending", anchor=False)
entry_form("spending", "spend", placeholder="Groceries")
st.subheader("Spending this month", anchor=False)
entry_list(month_spending, "spending", "Nothing logged for this month yet.")

st.subheader("Log extra income", anchor=False)
st.caption("One-off money on top of your regular income, like selling stock or a side gig.")
entry_form("extra_income", "extra", placeholder="Sold stock")
st.subheader("Extra income this month", anchor=False)
entry_list(month_extra, "extra_income", "No extra income this month yet.")
