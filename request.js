const selection = document.querySelector("#selection");
const result = document.querySelector("#result");
const phone = selection.elements.phone;
const submit = selection.querySelector('button[type="submit"]');
const endpoint = selection.dataset.endpoint;
const notice = document.querySelector("#request-toast");
const receiptKey = "energokontur-request-receipt";
let pending = false;

notice.querySelector("button").addEventListener("click", () => { notice.hidden = true; });

function showSuccess() {
  selection.reset();
  result.textContent = "Ваша заявка отправлена. Менеджер свяжется с Вами в течение часа в рабочее время.";
  notice.hidden = false;
}

function restoreAfterNavigation() {
  const page = new URL(location.href);
  const outcome = page.searchParams.get("request");
  if (outcome !== "sent" && outcome !== "failed") return;

  try {
    const saved = JSON.parse(sessionStorage.getItem(receiptKey));
    if (saved?.id !== page.searchParams.get("receipt")) return;
    sessionStorage.removeItem(receiptKey);
    if (Date.now() - saved.time > 60000) return;
    if (outcome === "sent") {
      showSuccess();
    } else {
      for (const [name, value] of Object.entries(saved.fields)) {
        const field = selection.elements[name];
        if (field && name !== "consent" && name !== "company") field.value = value;
      }
      selection.elements.consent.checked = saved.fields.consent;
      document.querySelector("#request-calculation").hidden = !saved.fields.calculation;
      result.textContent = "Сервер заявок не подтвердил доставку. Попробуйте через минуту.";
    }
  } catch {
    // The form remains available when this browser disables session storage.
  } finally {
    page.searchParams.delete("request");
    page.searchParams.delete("receipt");
    history.replaceState(null, "", page);
  }
}

function submitByNavigation(payload) {
  if (!matchMedia("(pointer: coarse)").matches || !crypto.randomUUID) return false;
  const id = crypto.randomUUID();
  try {
    sessionStorage.setItem(receiptKey, JSON.stringify({ id, time: Date.now(), fields: payload }));
  } catch {
    return false;
  }
  selection.elements.receipt.value = id;
  selection.action = endpoint;
  selection.elements.calculation.value = payload.calculation;
  HTMLFormElement.prototype.submit.call(selection);
  return true;
}

restoreAfterNavigation();

window.addEventListener("pageshow", event => {
  if (!event.persisted || !selection.elements.receipt.value) return;
  selection.elements.receipt.value = "";
  pending = false;
  submit.disabled = false;
  try { sessionStorage.removeItem(receiptKey); } catch {}
  result.textContent = "Не удалось подтвердить отправку. Проверьте подключение и попробуйте ещё раз.";
});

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
  notice.hidden = true;
  if (submitByNavigation(payload)) return;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=UTF-8" },
      body: JSON.stringify(payload),
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: controller.signal,
    });
    if (response.status === 400) {
      result.textContent = "Проверьте поля и согласие на обработку данных. Если меняли расчёт, перенесите его в заявку заново.";
      return;
    }
    if (response.status === 429) {
      result.textContent = "Слишком много попыток отправки. Попробуйте через минуту.";
      return;
    }
    if (!response.ok || !(await response.json()).ok) {
      result.textContent = "Сервер заявок не подтвердил доставку. Попробуйте через минуту.";
      return;
    }
    showSuccess();
  } catch {
    result.textContent = "Не удалось связаться с сервером заявок. Проверьте подключение и попробуйте ещё раз.";
  } finally {
    clearTimeout(timeout);
    pending = false;
    submit.disabled = false;
  }
});

submit.disabled = !endpoint;
