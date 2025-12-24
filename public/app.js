let holdId = null;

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

function setSlotsHint(text) {
  const el = document.getElementById("slotsHint");
  if (el) el.textContent = text || "";
}

async function init() {
  // date input fix + default today
  const dateInput = document.getElementById("date");
  if (dateInput) {
    dateInput.min = todayISO();
    if (!dateInput.value) dateInput.value = todayISO();
  }

  const [services, barbers] = await Promise.all([
    fetchJSON("/api/services"),
    fetchJSON("/api/barbers"),
  ]);

  // Services (WITHOUT duration)
  const sSel = document.getElementById("service");
  sSel.innerHTML = "";
  services.forEach((s) => {
    const o = document.createElement("option");
    o.value = s.id;
    o.textContent = s.name; // no minutes shown
    sSel.appendChild(o);
  });

  // Barbers
  const bSel = document.getElementById("barber");
  bSel.innerHTML = "";
  barbers.forEach((b) => {
    const o = document.createElement("option");
    o.value = b.id;
    o.textContent = b.name;
    bSel.appendChild(o);
  });

  document.getElementById("loadSlots").addEventListener("click", loadSlots);
  document.getElementById("confirm").addEventListener("click", confirmBooking);

  setMsg("");
  setSlotsHint("כדי לראות שעות — קודם תבחר ספר ותאריך ואז “הצג שעות פנויות”.");
}

init();

// ---- Slots ----
async function loadSlots() {
  holdId = null;
  document.getElementById("confirm").disabled = true;
  setMsg("");
  setSlotsHint("");

  const date = document.getElementById("date").value;
  const barber_id = document.getElementById("barber").value;
  const service_id = document.getElementById("service").value;

  if (!date) {
    setMsg("בחר תאריך.");
    return;
  }

  setSlotsHint("טוען שעות...");

  try {
    const slots = await fetchJSON(
      `/api/slots?date=${encodeURIComponent(date)}&barber_id=${encodeURIComponent(
        barber_id
      )}&service_id=${encodeURIComponent(service_id)}`
    );

    const wrap = document.getElementById("slots");
    wrap.innerHTML = "";

    if (!slots.length) {
      setSlotsHint("אין שעות פנויות (כנראה שלא נפתחה זמינות לתאריך הזה).");
      return;
    }

    setSlotsHint("לחץ על שעה כדי לשריין ל-2 דקות ואז אשר את התור.");

    slots.forEach((sl) => {
      const btn = document.createElement("button");
      btn.className = "slotBtn";
      btn.type = "button";
      btn.textContent = sl.start_hhmm;
      btn.addEventListener("click", () => selectSlot(sl));
      wrap.appendChild(btn);
    });
  } catch (e) {
    setSlotsHint("");
    setMsg("שגיאה בטעינת שעות. נסה לרענן.");
  }
}

async function selectSlot(slot) {
  const date = document.getElementById("date").value;
  const barber_id = Number(document.getElementById("barber").value);
  const service_id = Number(document.getElementById("service").value);

  setMsg("משריין ל-2 דקות...");
  document.getElementById("confirm").disabled = true;

  try {
    const hold = await fetchJSON("/api/hold", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date,
        barber_id,
        service_id,
        start_min: slot.start_min,
        end_min: slot.end_min,
      }),
    });

    holdId = hold.hold_id;
    document.getElementById("confirm").disabled = false;
    setMsg(`נשמר זמנית: ${slot.start_hhmm} (יש לך 2 דקות לאישור)`);
  } catch (e) {
    holdId = null;
    setMsg("השעה נתפסה/פג תוקף. לחץ שוב על 'הצג שעות פנויות'.");
  }
}

// ---- Booking ----
async function confirmBooking() {
  const name = document.getElementById("name").value.trim();
  const phone = document.getElementById("phone").value.trim();

  if (!holdId) {
    setMsg("בחר שעה קודם.");
    return;
  }
  if (!name || !phone) {
    setMsg("מלא שם וטלפון.");
    return;
  }

  document.getElementById("confirm").disabled = true;
  setMsg("מאשר תור...");

  try {
    const res = await fetchJSON("/api/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        hold_id: holdId,
        customer_name: name,
        customer_phone: phone,
      }),
    });

    holdId = null;
    setMsg(`✅ נקבע תור בהצלחה! מספר הזמנה: ${res.appointment_id}`);
  } catch (e) {
    setMsg("❌ לא ניתן לאשר (פג תוקף/נתפס). לחץ 'הצג שעות פנויות' ונסה שוב.");
  }
}