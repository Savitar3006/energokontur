const selection = document.querySelector("#selection");
const result = document.querySelector("#result");
const phone = selection.elements.phone;
const submit = selection.querySelector('button[type="submit"]');
const endpoint = selection.dataset.endpoint;
const notice = document.querySelector("#request-toast");
notice.querySelector("button").addEventListener("click", () => { notice.hidden = true; });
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
  notice.hidden = true;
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
    selection.reset();
    result.textContent = "Ваша заявка отправлена. Менеджер свяжется с Вами в течение часа в рабочее время.";
    notice.hidden = false;
  } catch {
    result.textContent = "Не удалось связаться с сервером заявок. Проверьте подключение и попробуйте ещё раз.";
  } finally {
    clearTimeout(timeout);
    pending = false;
    submit.disabled = false;
  }
});

submit.disabled = !endpoint;
