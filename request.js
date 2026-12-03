const selection = document.querySelector("#selection");
const result = document.querySelector("#result");
const phone = selection.elements.phone;
const submit = selection.querySelector('button[type="submit"]');
const endpoint = selection.dataset.endpoint;
let pending = false;

phone.addEventListener("input", () => phone.setCustomValidity(""));
selection.addEventListener("input", () => {
  if (!pending) result.textContent = "";
});

selection.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (pending || !endpoint) return;

  const digits = phone.value.replace(/\D/g, "");
  if (!/^[+\d\s()-]+$/.test(phone.value) || !/^[78]\d{10}$/.test(digits)) {
    phone.setCustomValidity("Введите номер в формате +7 или 8 и ещё 10 цифр.");
    phone.reportValidity();
    return;
  }

  const fields = new FormData(selection);
  const payload = {
    type: fields.get("type"),
    customer: fields.get("customer"),
    phone: fields.get("phone"),
    load: fields.get("load"),
    calculation: fields.get("calculation").slice(0, 1800),
    consent: fields.has("consent"),
    company: fields.get("company"),
  };

  pending = true;
  submit.disabled = true;
  result.textContent = "Отправляем заявку…";
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok || !(await response.json()).ok) throw new Error("Unconfirmed submission");
    selection.reset();
    result.textContent = "Спасибо за обращение! Менеджер свяжется с Вами в течение часа в рабочее время.";
  } catch {
    result.textContent = "Не удалось подтвердить отправку. Попробуйте ещё раз через минуту.";
  } finally {
    pending = false;
    submit.disabled = false;
  }
});

submit.disabled = !endpoint;
