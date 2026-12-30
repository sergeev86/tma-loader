'use strict';
const byId = id => document.getElementById(id);
const products = new Map([
  ['NG-PECH-250', {title: 'Наггетсы «Из печи»', pack: 'Вязанка · 250 г'}],
  ['NG-IND-250', {title: 'Наггетсы «С индейкой»', pack: 'Вязанка · 250 г'}],
  ['BL-GS-700', {title: 'Бульмени с говядиной и свининой', pack: 'Горячая штучка · 700 г'}],
  ['KL-FIL-500', {title: 'Колбаса «Филейная»', pack: 'Особый рецепт · 500 г'}]
]);
let plan;
let rows;
let amounts;

function cell(tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}

function updateDiscounts() {
  const result = byId('result');
  result.replaceChildren();
  try {
    const totals = calculate(rows, amounts);
    const shown = new Set();
    rows.forEach(({name, threshold}, i) => {
      if (shown.has(name)) return;
      shown.add(name);
      const line = document.createElement('div');
      line.append(cell('span', name), cell('strong',
        totals[i].units + ' / ' + threshold + ' шт. → ' + totals[i].discount + '%'));
      result.append(line);
    });
  } catch (error) {
    result.textContent = error.message;
  }
}

function showMonth() {
  rows = plan.get(byId('month').value);
  amounts = new Map();
  byId('counts').textContent = 'Акций: ' + new Set(rows.map(r => r.name)).size + '   ·   Артикулов: ' + rows.length;
  byId('rows').replaceChildren();
  byId('cart').replaceChildren();
  // В пробном заказе покажем, как два товара вместе достигают порога.
  const second = rows.findIndex((row, i) => i > 0 && row.name === rows[0].name);
  amounts.set(rows[0].sku, rows[0].threshold);
  if (second > 0 && rows[0].threshold > 1) {
    amounts.set(rows[0].sku, rows[0].threshold - 1);
    amounts.set(rows[second].sku, 1);
  }
  rows.forEach(({name, sku, threshold, rate}) => {
    const tr = document.createElement('tr');
    const product = products.get(sku);
    const item = cell('td', product?.title || sku);
    if (product) item.append(cell('small', product.pack + ' · ' + sku));
    tr.append(cell('td', name), item, cell('td', threshold), cell('td', rate + '%'));
    byId('rows').append(tr);
    const label = cell('label', product?.title || sku);
    const input = document.createElement('input');
    input.type = 'number';
    input.min = 0;
    input.max = 999999;
    input.value = amounts.get(sku) ?? 0;
    input.oninput = () => {
      amounts.set(sku, input.valueAsNumber);
      updateDiscounts();
    };
    label.append(input);
    byId('cart').append(label);
  });
  updateDiscounts();
}

function load(text, filename = '') {
  byId('source').hidden = !filename;
  byId('source').textContent = filename;
  byId('workspace').hidden = true;
  byId('alert').hidden = true;
  try {
    plan = parsePlan(text);
    const picker = byId('month');
    picker.replaceChildren();
    for (const month of [...plan.keys()].sort()) {
      const title = new Date(month + '-01T12:00:00').toLocaleString('ru', {month:'long', year:'numeric'});
      picker.add(new Option(title[0].toUpperCase() + title.slice(1), month));
    }
    showMonth();
    byId('workspace').hidden = false;
  } catch (err) {
    byId('alert').textContent = err.message;
    byId('alert').hidden = false;
  }
}

byId('month').onchange = showMonth;
byId('upload').onclick = () => byId('file').click();
byId('file').onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = '';
  try {
    if (file.size > 1048576) throw Error('Размер файла превышает 1 МБ.');
    const text = new TextDecoder('utf-8', {fatal:true}).decode(await file.arrayBuffer());
    load(text, file.name);
  } catch (err) {
    byId('workspace').hidden = true;
    byId('alert').hidden = false;
    byId('source').hidden = false;
    byId('source').textContent = file.name;
    byId('alert').textContent = err instanceof TypeError ? 'Сохраните CSV в кодировке UTF-8.' : err.message;
  }
};
byId('save').onclick = () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([exportMonth(rows)], {type:'text/csv;charset=utf-8'}));
  link.download = 'tma-' + byId('month').value + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};

const initialPlan = `Месяц;Акция;Артикул;Порог, шт;Скидка, %
2027-01;Наггетсы;NG-PECH-250;4;20
2027-01;Наггетсы;NG-IND-250;4;20
2027-01;Бульмени;BL-GS-700;5;10
2027-01;Колбаса;KL-FIL-500;6;12
2027-02;Наггетсы;NG-PECH-250;4;15
2027-02;Наггетсы;NG-IND-250;4;15
2027-02;Бульмени;BL-GS-700;6;12
2027-02;Колбаса;KL-FIL-500;5;10`;
byId('reset').onclick = () => load(initialPlan);
load(initialPlan);
