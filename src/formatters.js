import { DEFAULT_CURRENCY, DEFAULT_THRESHOLD } from './config.js';
import path from 'path';

var SEPARATOR = ' | ';
var EMPTY_LABEL = '(none)';

function formatMoney(amount, symbol) {
  var sym = symbol || DEFAULT_CURRENCY;
  var n = Number(amount);
  return sym + n.toFixed(2);
}

function padRight(value, width) {
  var str = String(value);
  while (str.length < width) {
    str = str + ' ';
  }
  return str;
}

function padLeft(value, width) {
  var str = String(value);
  while (str.length < width) {
    str = ' ' + str;
  }
  return str;
}

function normalizeText(value) {
  return String(value).toLowerCase().trim();
}

export function formatProductRow(product, threshold) {
  var limit = threshold !== undefined ? threshold : DEFAULT_THRESHOLD;
  var id = product.id || product.sku || '';
  var name = product.name || '';
  var category = product.category || 'general';
  var qty = Number(product.quantity);
  var price = formatMoney(product.price);
  var status = 'OK';
  var prodLimit = product.threshold !== undefined ? product.threshold : limit;

  if (qty <= 0) {
    status = 'OUT';
  } else if (qty <= prodLimit) {
    status = 'LOW';
  }

  return (
    padRight(id, 12) +
    SEPARATOR +
    padRight(name, 26) +
    SEPARATOR +
    padRight(category, 14) +
    SEPARATOR +
    padLeft(qty, 6) +
    SEPARATOR +
    padLeft(price, 10) +
    SEPARATOR +
    status
  );
}

export function formatProductTable(products, options) {
  var opts = options || {};
  var format = opts.format || 'table';
  var threshold = opts.threshold !== undefined ? opts.threshold : DEFAULT_THRESHOLD;
  var output = '';
  var unusedCount = 0;

  if (!products || products.length === 0) {
    if (format === 'json') {
      return '[]';
    }
    if (format === 'csv') {
      return 'id,sku,name,category,quantity,price,threshold,supplier';
    }
    return 'No products found.';
  }

  if (format === 'json') {
    return JSON.stringify(products, null, 2);
  }

  if (format === 'csv') {
    var lines = ['id,sku,name,category,quantity,price,threshold,supplier'];
    for (var i = 0; i < products.length; i++) {
      var p = products[i];
      var row = [];
      row.push(p.id || '');
      row.push(p.sku || '');
      var nm = String(p.name || '');
      if (nm.indexOf(',') !== -1 || nm.indexOf('"') !== -1) {
        row.push('"' + nm.replace(/"/g, '""') + '"');
      } else {
        row.push(nm);
      }
      row.push(p.category || '');
      row.push(p.quantity);
      row.push(Number(p.price).toFixed(2));
      row.push(p.threshold !== undefined ? p.threshold : threshold);
      var sup = String(p.supplier || '');
      if (sup.indexOf(',') !== -1) {
        row.push('"' + sup + '"');
      } else {
        row.push(sup);
      }
      lines.push(row.join(','));
    }
    return lines.join('\n');
  }

  var header =
    padRight('ID', 12) +
    SEPARATOR +
    padRight('NAME', 26) +
    SEPARATOR +
    padRight('CATEGORY', 14) +
    SEPARATOR +
    padLeft('QTY', 6) +
    SEPARATOR +
    padLeft('PRICE', 10) +
    SEPARATOR +
    'STATUS';
  var divider = '';
  for (var j = 0; j < header.length; j++) {
    divider = divider + '-';
  }

  var rows = [header, divider];
  for (var k = 0; k < products.length; k++) {
    var item = products[k];
    if (opts.compact) {
      var line = item.id + ' - ' + item.name + ' (' + item.quantity + ')';
      if (item.quantity <= 0) {
        line = line + ' [OUT]';
      } else {
        var itemThreshold = item.threshold !== undefined ? item.threshold : threshold;
        if (item.quantity <= itemThreshold) {
          line = line + ' [LOW]';
        }
      }
      rows.push(line);
    } else {
      rows.push(formatProductRow(item, threshold));
    }
    unusedCount++;
  }

  output = rows.join('\n');
  return output;
}

export function formatSummaryText(summary) {
  var lines = [];
  lines.push('Inventory Summary');
  lines.push('-----------------');
  lines.push('Total products: ' + summary.totalProducts);
  lines.push('Total units:    ' + summary.totalUnits);
  lines.push('Total value:    ' + formatMoney(summary.totalValue));
  lines.push('Low stock:      ' + summary.lowStockCount);
  lines.push('Out of stock:   ' + summary.outOfStockCount);

  if (summary.categories && Object.keys(summary.categories).length > 0) {
    lines.push('');
    lines.push('By Category:');
    var keys = Object.keys(summary.categories).sort((a, b) => a.localeCompare(b));
    for (var i = 0; i < keys.length; i++) {
      var cat = keys[i];
      var info = summary.categories[cat];
      lines.push(
        '  ' +
          padRight(cat, 16) +
          ' items=' +
          padLeft(info.count, 4) +
          '  units=' +
          padLeft(info.units, 6) +
          '  value=' +
          padLeft(formatMoney(info.value), 12)
      );
    }
  }
  return lines.join('\n');
}

export function formatLowStockText(report) {
  if (!report || !report.items || report.items.length === 0) {
    return 'All products are sufficiently stocked.';
  }

  var lines = [];
  lines.push('Low Stock Report (threshold: ' + report.threshold + ')');
  lines.push('----------------------------------------');
  for (var i = 0; i < report.items.length; i++) {
    var item = report.items[i];
    var label = item.severity ? '[' + item.severity.toUpperCase() + ']' : '[LOW]';
    lines.push(
      padRight(label, 10) +
        ' ' +
        padRight(item.id, 12) +
        ' ' +
        padRight(item.name, 24) +
        ' qty=' +
        padLeft(item.quantity, 4) +
        ' / min=' +
        padLeft(item.effectiveThreshold, 4) +
        '  reorder=' +
        item.suggestedReorder
    );
  }
  lines.push('');
  lines.push('Total flagged: ' + report.totalFlagged);
  lines.push('Estimated restock cost: ' + formatMoney(report.estimatedRestockCost));
  return lines.join('\n');
}
