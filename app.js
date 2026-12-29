'use strict';
const byId = id => document.getElementById(id);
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
  rows.forEach(({name, sku, threshold, rate}, i) => {
    const tr = document.createElement('tr');
    for (const value of [name, sku, threshold, rate + '%']) tr.append(cell('td', value));
    byId('rows').append(tr);
    const label = cell('label', sku + ' · шт.');
    const input = document.createElement('input');
    input.type = 'number';
    input.min = 0;
    input.max = 999999;
    input.value = i === 0 ? threshold : 0;
    amounts.set(sku, input.valueAsNumber);
    input.oninput = () => {
      amounts.set(sku, input.valueAsNumber);
      updateDiscounts();
    };
    label.append(input);
    byId('cart').append(label);
  });
  updateDiscounts();
}

function load(text, filename) {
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

const demo = `Месяц;Акция;Артикул;Порог, шт;Скидка, %
2027-01;Молочная группа;DEMO-01;4;20
2027-01;Молочная группа;DEMO-02;4;20
2027-01;Замороженные продукты;DEMO-03;5;10
2027-01;Бакалея;DEMO-04;6;12
2027-02;Молочная группа;DEMO-01;4;15
2027-02;Молочная группа;DEMO-02;4;15
2027-02;Замороженные продукты;DEMO-03;6;12
2027-02;Бакалея;DEMO-04;5;10`;
byId('sample').onclick = () => load(demo, 'Демонстрационные данные · demo.csv');
byId('sample').click();
