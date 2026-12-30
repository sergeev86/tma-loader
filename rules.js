'use strict';

const header = 'Месяц;Акция;Артикул;Порог, шт;Скидка, %';

function parsePlan(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r\n?|\n/);
  if (lines.shift() !== header) throw Error('Строка 1. Проверьте заголовки и кодировку UTF-8 по образцу plan.csv.');
  const months = new Map();
  const errors = [];
  lines.forEach((line, i) => {
    if (!line.trim()) return;
    const fields = line.split(';').map(x => x.trim());
    const [month, name, sku, threshold, rate] = fields;
    const fail = reason => errors.push('Строка ' + (i + 2) + '. ' + reason);
    if (fields.length !== 5 || fields.includes('')) return fail('Заполните все пять столбцов.');
    if (!/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(month)) return fail('Укажите месяц в формате ГГГГ-ММ.');
    if (!/^[0-9A-Za-zА-Яа-яЁё._-]+$/.test(sku) || !/^[\p{L}\d]/u.test(sku))
      return fail('Начните артикул с буквы или цифры. Допустимы точка, дефис и подчёркивание.');
    if (/^[=+@-]|[\x00-\x1f"]/.test(name)) return fail('Проверьте название акции.');
    if (!/^\d+$/.test(threshold) || +threshold < 1 || +threshold > 999999)
      return fail('Порог должен быть целым числом от 1 до 999999.');
    if (!/^\d+$/.test(rate) || +rate < 1 || +rate > 100)
      return fail('Укажите целую скидку от 1 до 100%.');
    if (!months.has(month)) months.set(month, []);
    const rows = months.get(month);
    if (rows.some(r => r.sku.toUpperCase() === sku.toUpperCase()))
      return fail('Артикул ' + sku + ' повторяется за ' + month + '.');
    const group = rows.find(r => r.name === name);
    if (group && (group.threshold !== +threshold || group.rate !== +rate))
      return fail('Разные условия внутри одной акции за ' + month + '.');
    rows.push({month, name, sku, threshold: +threshold, rate: +rate});
  });
  if (errors.length) throw Error(errors.join('\n'));
  if (!months.size) throw Error('Добавьте хотя бы одну строку с условиями.');
  return months;
}

function calculate(rows, quantities) {
  const totals = new Map();
  for (const {name, sku} of rows) {
    const units = quantities.get(sku) ?? 0;
    if (!Number.isSafeInteger(units) || units < 0 || units > 999999)
      throw Error('Укажите целое количество от 0 до 999999.');
    totals.set(name, (totals.get(name) || 0) + units);
  }
  return rows.map(row => {
    const units = totals.get(row.name);
    return {units, discount: units >= row.threshold ? row.rate : 0};
  });
}

function exportMonth(rows) {
  if (!rows.length || rows.some(r => r.month !== rows[0].month))
    throw Error('Выберите один месяц.');
  return '\uFEFF' + header + '\r\n' + rows.map(r =>
    [r.month, r.name, r.sku, r.threshold, r.rate].join(';')).join('\r\n') + '\r\n';
}

if (typeof module !== 'undefined') module.exports = {parsePlan, calculate, exportMonth};
