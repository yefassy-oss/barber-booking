async function fetchJSON(url, opts) {
  const res = await fetch(url, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw data;
  return data;
}

function todayISO() {
  return new Date().toISOString().split("T")[0];
}

function setMsg(text) {
  document.getElementById("msg").textContent = text || "";
}

async function init() {
  // date input fix + default today
  const dateInput = document.getElementById("date");
  if (dateInput) {
    dateInput.min = todayISO();
    if (!dateInput.value) dateInput.value = todayISO();
  }

  const barbers = await fetchJSON("/api/barbers");
  const sel = document.getElementById("barber");
  sel.innerHTML = "";

  barbers.forEach((b) => {
    const o = document.createElement("option");
    o.value = b.id;
    o.textContent = b.name;
    sel.appendChild(o);
  });

  document.getElementById("open").addEventListener("click", openAvailability);
  setMsg("");
}

init();

async function openAvailability() {
  const barber_id = Number(document.getElementById("barber").value);
  const date = document.getElementById("date").value;
  const start_hhmm = document.getElementById("start").value;
  const end_hhmm = document.getElementById("end").value;

  if (!date) return setMsg("בחר תאריך.");
  if (!start_hhmm || !end_hhmm) return setMsg("בחר שעות התחלה/סיום.");

  if (end_hhmm <= start_hhmm) {
    return setMsg("שעת סיום חייבת להיות אחרי שעת התחלה.");
  }

  setMsg("פותח זמינות...");

  try {
    await fetchJSON("/api/admin/availability", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ barber_id, date, start_hhmm, end_hhmm }),
    });

    setMsg("✅ נפתחה זמינות בהצלחה");
  } catch (e) {
    setMsg("❌ שגיאה בפתיחת זמינות");
  }
}