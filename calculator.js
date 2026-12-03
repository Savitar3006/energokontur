(() => {
'use strict';

const devices = [
  ['Холодильник', 150, 600, 0.35], ['Wi-Fi-роутер', 12, 12, 1],
  ['Телевизор', 100, 100, 0.5], ['Ноутбук', 65, 65, 0.5],
  ['Настольный компьютер', 300, 300, 0.5], ['Электрочайник', 2000, 2000, 0.04],
  ['Микроволновая печь', 1400, 1400, 0.08], ['Стиральная машина', 2000, 2400, 0.25],
  ['Кондиционер', 1000, 2500, 0.5], ['Водяной насос', 750, 2200, 0.2]
];
const smallBusinessDevices = [
  [
    "Холодильная витрина",
    350,
    1200,
    0.5,
    "230",
    "Резерв для витрины небольшого магазина."
  ],
  [
    "Морозильный ларь",
    250,
    1000,
    0.45,
    "230",
    "Питание ларя в магазине при отключении света."
  ],
  [
    "Касса и платёжный терминал",
    80,
    80,
    1,
    "230",
    "Резерв для кассового места и безналичной оплаты."
  ],
  [
    "Видеонаблюдение с регистратором",
    60,
    90,
    1,
    "230",
    "Чтобы камеры и запись продолжали работать при отключении сети."
  ],
  [
    "Офисный лазерный принтер",
    600,
    1000,
    0.08,
    "230",
    "Печать документов в небольшом офисе. Уточните мощность во время прогрева."
  ],
  [
    "Кофемашина",
    1600,
    1800,
    0.3,
    "230",
    "Резерв для кофейной точки. Мощность зависит от нагревателя и режима работы."
  ],
  [
    "Компрессор для мастерской",
    1500,
    4500,
    0.3,
    "230",
    "Питание небольшого компрессора в мастерской. Проверьте пусковой ток по паспорту."
  ],
  [
    "Вытяжка кухни или мастерской",
    300,
    750,
    0.75,
    "230",
    "Резерв для вытяжки небольшого помещения."
  ],
  [
    "Электропривод ворот",
    550,
    1700,
    0.05,
    "230",
    "Чтобы открыть ворота дома, гаража или небольшой мастерской."
  ],
  [
    "Циркуляционный насос отопления",
    90,
    250,
    1,
    "230",
    "Поддержание циркуляции в системе отопления. Котёл учитывайте отдельной строкой."
  ]
];
const lightingDevices = [
  ['Люстра', 48, 48, 1],
  ['LED-подсветка', 24, 24, 1],
  ['Настольная лампа', 8, 8, 1]
];
const heatingDevices = [
  ['Двухконтурный котёл', 130, 200, 1, '230',
    'Пример для газового котла отопления и горячей воды. Внесите электрическое потребление по паспорту.'],
  ['Котёл', 100, 160, 1, '230',
    'Значения заданы для газового котла отопления. Для электрического котла укажите его фактическую мощность и фазность.'],
  ['Бойлер', 1500, 1500, 0.25, '230',
    'Пример для электрического накопительного водонагревателя. Укажите мощность ТЭНа и время нагрева.'],
  ['Газовая колонка', 50, 50, 0.25, '230',
    'Пример для колонки с питанием от сети. Если колонка работает от батареек и не требует сети, её не нужно добавлять.'],
  ['Электроконвектор', 1500, 1500, 0.5, '230',
    'Укажите мощность по паспорту и время, в течение которого включён нагрев.']
];
const presets = [...devices, ...smallBusinessDevices, ...lightingDevices, ...heatingDevices];
const systemNames = {
  diesel: 'Дизельные генераторы',
  inverter: 'Инверторы с аккумулятором',
  solar: 'Солнечные системы с аккумулятором'
};
const calc = document.querySelector('#power-calc');
const rows = document.querySelector('#device-rows');
const result = document.querySelector('#calc-result');
const addButton = document.querySelector('#add-device');
const calcScope = calc.elements.system;
const requestForm = document.querySelector('#selection');
const requestType = requestForm.elements.type;
const requestCalculation = requestForm.elements.calculation;
const requestCalculationGroup = document.querySelector('#request-calculation');
const requestStatus = document.querySelector('#result');
const number = new Intl.NumberFormat('ru-RU', {maximumFractionDigits: 2});
const systems = Object.keys(systemNames);

function element(tag, content, className) {
  const node = document.createElement(tag);
  if (content) node.textContent = content;
  if (className) node.className = className;
  return node;
}
function range(offers) {
  const prices = offers.map(offer => offer[2]);
  const minimum = Math.min(...prices);
  const maximum = Math.max(...prices);
  const lower = formatMarketPrice(minimum);
  const upper = formatMarketPrice(maximum);
  return lower === upper ? lower : lower + ' – ' + upper;
}
function specs(offer) {
  return number.format(offer[3]) + ' кВт' +
    (offer[4] ? ' · АКБ ' + number.format(offer[4]) + ' кВт·ч' : '') +
    (offer[5] ? ' · панели ' + number.format(offer[5]) + ' кВт' : '');
}
function linkToOffer(system, offer) {
  const link = element('a', offer[1]);
  link.href = 'prices.html#' + marketOfferId(system, offer);
  return link;
}
function showPrices() {
  const cards = document.querySelectorAll('#catalog .card-body');
  systems.forEach((system, index) => {
    const price = element('a', range(marketOffers[system]), 'price');
    price.href = 'prices.html#' + system;
    price.setAttribute('aria-label', systemNames[system] + ' — цены в прайсе');
    cards[index].insertBefore(price, cards[index].querySelector('.choose'));
  });
}
function addDevice(index = 0, focus = false) {
  const row = element('div', '', 'device-row');
  row.innerHTML = '<label>Прибор<select class="device-name"></select></label>' +
    '<label>Фазность и напряжение<select class="device-supply"><option value="230">1 фаза · 220–230 В</option>' +
    '<option value="400">3 фазы · 380–400 В</option><option value="unknown">Уточнить по паспорту</option></select></label>' +
    '<label>Количество<input class="qty" type="number" min="1" max="100" value="1" required></label>' +
    '<label>Рабочая мощность, Вт<input class="watts" type="number" min="1" max="50000" step="any" required></label>' +
    '<label>Пусковая мощность, Вт<input class="starts" type="number" min="1" max="100000" step="any" required></label>' +
    '<label>Работает, ч<input class="hours" type="number" min="0.01" max="168" step="any" required></label>' +
    '<button class="secondary" type="button">Убрать</button>';
  const pick = row.querySelector('select');
  const supply = row.querySelector('.device-supply');
  const help = element('p', '', 'device-help note');
  help.hidden = true;
  row.append(help);
  const groups = [
    {label: 'Бытовая техника', presets: devices, offset: 0},
    {label: 'Для малого бизнеса', presets: smallBusinessDevices, offset: devices.length},
    {label: 'Осветительные приборы', presets: lightingDevices, offset: devices.length + smallBusinessDevices.length},
    {label: 'Отопление и горячая вода', presets: heatingDevices, offset: presets.length - heatingDevices.length}
  ];
  for (const group of groups) {
    const optgroup = element('optgroup');
    optgroup.label = group.label;
    group.presets.forEach(([title], key) => {
      const option = element('option', title);
      option.value = key + group.offset;
      optgroup.append(option);
    });
    pick.add(optgroup);
  }
  pick.value = index;
  function applyPreset() {
    const [, watts, starts, share, voltage = '230', use] = presets[Number(pick.value)];
    supply.value = voltage;
    help.replaceChildren();
    help.hidden = !use;
    if (use) help.append(document.createTextNode(use));
    row.querySelector('.watts').value = watts;
    row.querySelector('.starts').value = starts;
    const period = Number(calc.elements.backup.value) || 4;
    row.querySelector('.hours').value = Math.max(0.01, Math.round(100 * period * share) / 100);
  }
  pick.addEventListener('change', applyPreset);
  row.querySelector('button').addEventListener('click', () => {
    row.remove();
    addButton.focus();
  });
  applyPreset();
  rows.append(row);
  if (focus) pick.focus();
}

function collectLoad() {
  const {area, lighting, lightHours, backup, sun} = calc.elements;
  const period = backup.valueAsNumber;
  const light = area.valueAsNumber * lighting.valueAsNumber;
  const validHours = field => {
    if (field.valueAsNumber <= period) return true;
    field.setCustomValidity('Время работы не должно превышать время без сети.');
    field.reportValidity();
    return false;
  };
  if (light > 0 && !validHours(lightHours)) return null;
  let steady = light * Number(lightHours.valueAsNumber > 0);
  let energy = steady * lightHours.valueAsNumber;
  let extra = 0;
  let threePhase = false;
  let unknownSupply = false;
  const appliances = [];

  for (const row of rows.children) {
    const watts = row.querySelector('.watts').valueAsNumber;
    const start = row.querySelector('.starts');
    const count = row.querySelector('.qty').valueAsNumber;
    const hours = row.querySelector('.hours');
    const supply = row.querySelector('.device-supply').value;
    threePhase ||= supply === '400';
    unknownSupply ||= supply === 'unknown';
    if (!validHours(hours)) return null;
    if (start.valueAsNumber < watts) {
      start.setCustomValidity('Пусковая мощность должна быть не ниже рабочей.');
      start.reportValidity();
      return null;
    }
    steady += watts * count;
    energy += watts * count * hours.valueAsNumber;
    extra = Math.max(extra, start.valueAsNumber - watts);
    const device = row.querySelector('.device-name').selectedOptions[0].textContent;
    const phase = supply === 'unknown' ? 'фазность уточняется' : supply + ' В';
    appliances.push(device + ' × ' + count + ', ' + number.format(watts) + ' Вт, пуск ' +
      number.format(start.valueAsNumber) + ' Вт, ' + number.format(hours.valueAsNumber) + ' ч, ' + phase);
  }

  const solarHours = sun.valueAsNumber;
  if (solarHours && period > 24 && calc.elements.system.value !== "diesel" && calc.elements.system.value !== "inverter") {
    sun.setCustomValidity("Для сценария дольше суток оставьте поле солнечных часов пустым.");
    sun.reportValidity();
    return null;
  }
  return {
    steady: steady / 1000,
    continuous: steady * 1.25 / 1000,
    peak: (steady + extra) / 1000,
    energy: energy / 1000,
    battery: energy / 720,
    solar: solarHours ? energy / (1000 * solarHours * 0.75) : 0,
    period,
    appliances,
    lightArea: area.valueAsNumber,
    lightWatts: light * Number(lightHours.valueAsNumber > 0),
    lightHours: lightHours.valueAsNumber,
    threePhase,
    unknownSupply
  };
}
function setRequestType(system) {
  requestType.value = system === 'all' ? 'unsure' : system;
  requestStatus.textContent = '';
}

function clearCalculation() {
  result.replaceChildren();
  requestCalculation.value = '';
  requestCalculationGroup.hidden = true;
}

function transferCalculation(system, load, price = 'уточняется') {
  setRequestType(system);
  const lines = [
    'Резерв: ' + number.format(load.period) + ' ч.',
    'Стоимость оборудования по прайсу: ' + price + '.',
    ...load.appliances,
    'Мощность с запасом: ' + number.format(load.continuous) + ' кВт. Пуск: ' +
      number.format(load.peak) + ' кВт. Потребление: ' + number.format(load.energy) + ' кВт·ч.'
  ];
  if (load.lightWatts) {
    lines.splice(-1, 0, 'Освещение по площади: ' + number.format(load.lightArea) + ' м², ' +
      number.format(load.lightWatts) + ' Вт, ' + number.format(load.lightHours) + ' ч.');
  }
  if (system !== 'diesel') lines.push('Ёмкость АКБ LiFePO₄: от ' + number.format(load.battery) + ' кВт·ч.');
  if (load.solar && (system === 'solar' || system === 'all')) {
    lines.push('Мощность солнечных панелей: от ' + number.format(load.solar) + ' кВт.');
  }
  requestCalculation.value = lines.join('\n');
  requestCalculationGroup.hidden = false;
}

function matchingOffers(system, load) {
  return marketOffers[system].filter(offer => {
    const powerFits = offer[3] >= Math.max(load.continuous, load.peak);
    const batteryFits = system === 'diesel' || offer[4] * (offer[7] === 'AGM' ? 0.45 : 0.72) >= load.energy;
    return powerFits && batteryFits && (system !== 'solar' || offer[5] >= load.solar);
  });
}

function showSystem(system, load, matching) {
  const box = element('article', '', 'calc-offer');
  box.append(element('h3', systemNames[system]));
  if (!matching.length) {
    box.append(element('p', 'По заданным параметрам в выборке нет комплекта. Бюджет нужно уточнить отдельно.'));
    return box;
  }
  const cheapest = matching.reduce((left, right) => left[2] <= right[2] ? left : right);
  box.append(element('p', range(matching) + ' · где совпали параметры: ' + matching.length, 'price'));
  const example = element('p', 'Самый доступный вариант в прайсе: ');
  example.append(linkToOffer(system, cheapest), document.createTextNode(' · ' + specs(cheapest) + (cheapest[7] ? ' · ' + cheapest[7] : '')));
  box.append(example);
  const request = element('button', 'Перенести расчёт в заявку', 'secondary');
  request.type = 'button';
  request.addEventListener('click', () => {
    transferCalculation(system, load, range(matching));
    requestForm.elements.customer.focus();
  });
  box.append(request);
  return box;
}
document.querySelectorAll('#catalog .choose').forEach(button => {
  button.addEventListener('click', () => {
    const system = button.dataset.type;
    if (calcScope.value !== system) clearCalculation();
    calcScope.value = system;
    setRequestType(system);
    document.querySelector('#calculator').scrollIntoView();
    calcScope.focus({preventScroll: true});
  });
});
calc.addEventListener('input', event => {
  calc.querySelectorAll('input').forEach(field => field.setCustomValidity(''));
  clearCalculation();
  if (event.target === calcScope) setRequestType(calcScope.value);
});
requestForm.addEventListener('reset', () => { requestCalculationGroup.hidden = true; });
addButton.addEventListener('click', () => { addDevice(0, true); clearCalculation(); });
rows.addEventListener('click', event => {
  if (event.target.closest('button')) {
    calc.querySelectorAll('input').forEach(field => field.setCustomValidity(''));
    clearCalculation();
  }
});
calc.addEventListener('submit', event => {
  event.preventDefault();
  const load = collectLoad();
  if (!load) return;
  result.replaceChildren();
  if (load.steady === 0) {
    result.append(element('p', 'Добавьте прибор или укажите площадь и мощность освещения.'));
    result.focus();
    return;
  }
  const metrics = [
    ['Рабочая мощность', load.steady, 'кВт'], ['С запасом 25%', load.continuous, 'кВт'],
    ['Пусковой пик', load.peak, 'кВт'], ['Энергия за период', load.energy, 'кВт·ч'],
    ['Номинал АКБ LiFePO₄', load.battery, 'кВт·ч']
  ];
  if (load.solar) metrics.push(['Ориентир по панелям', load.solar, 'кВт']);
  const stats = element('dl', '', 'calc-stats');
  for (const [label, value, unit] of metrics) {
    const entry = element('div');
    entry.append(element('dt', label), element('dd', number.format(value) + ' ' + unit));
    stats.append(entry);
  }
  const scope = calcScope.value;
  const visible = scope === 'all' ? systems : [scope];
  result.append(element('h3', 'Расчёт оборудования'), stats);
  if (load.threePhase || load.unknownSupply) {
    transferCalculation(scope, load);
    const message = load.threePhase
      ? 'В расчёте есть нагрузка на 380–400 В. Нужен трёхфазный источник и проверка нагрузки по каждой фазе. Цены однофазных комплектов здесь неприменимы.'
      : 'Уточните фазность и напряжение по паспорту выбранного оборудования. Цены появятся, когда для всех приборов будет выбрано однофазное питание 220–230 В.';
    result.append(element('p', message, 'note'));
  } else {
    const offersBySystem = visible.map(system => [system, matchingOffers(system, load)]);
    const allMatchingOffers = offersBySystem.flatMap(([, offers]) => offers);
    const price = allMatchingOffers.length ? range(allMatchingOffers) : undefined;
    transferCalculation(scope, load, price);
    result.append(...offersBySystem.map(([system, offers]) => showSystem(system, load, offers)));
  }
  result.focus();
});
showPrices();
addDevice();


})();