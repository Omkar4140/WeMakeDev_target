import { DEFAULT_THRESHOLD, DEFAULT_CURRENCY } from './config.js';
import os from 'os';

var reportVersion = 2;

function formatMoney(amount, symbol) {
  var sym = symbol || DEFAULT_CURRENCY;
  return sym + Number(amount).toFixed(2);
}

function normalizeText(value) {
  return String(value).toLowerCase().trim();
}

export function lowStockReport(inventory, threshold, options) {
  var opts = options || {};
  var globalThreshold = threshold !== undefined ? Number(threshold) : DEFAULT_THRESHOLD;
  var list = inventory.products;
  var items = [];
  var estimatedRestockCost = 0;
  var outCount = 0;
  var criticalCount = 0;
  var warningCount = 0;
  var tempNote = '';

  for (var i = 0; i < list.length; i++) {
    var p = list[i];
    var qty = Number(p.quantity);
    var price = Number(p.price);
    var effectiveThreshold = globalThreshold;

    if (opts.useProductThreshold !== false && p.threshold !== undefined) {
      if (threshold === undefined) {
        effectiveThreshold = Number(p.threshold);
      } else {
        effectiveThreshold = globalThreshold;
      }
    }

    if (opts.category) {
      if (normalizeText(p.category || '') !== normalizeText(opts.category)) {
        continue;
      }
    }

    if (qty <= effectiveThreshold) {
      var severity = 'low';
      var multiplier = 2;
      if (qty <= 0) {
        severity = 'out';
        multiplier = 3;
        outCount++;
      } else {
        if (effectiveThreshold > 0 && qty <= Math.floor(effectiveThreshold / 3)) {
          severity = 'critical';
          multiplier = 2.5;
          criticalCount++;
        } else {
          if (qty <= Math.ceil(effectiveThreshold * 0.7)) {
            severity = 'warning';
            warningCount++;
          } else {
            severity = 'low';
          }
        }
      }

      var targetStock = Math.max(effectiveThreshold * multiplier, effectiveThreshold + 5);
      var suggestedReorder = Math.ceil(targetStock - qty);
      if (suggestedReorder < 0) {
        suggestedReorder = 0;
      }
      var restockCost = suggestedReorder * price;
      estimatedRestockCost = estimatedRestockCost + restockCost;

      items.push({
        id: p.id,
        sku: p.sku,
        name: p.name,
        category: p.category || 'general',
        quantity: qty,
        price: price,
        effectiveThreshold: effectiveThreshold,
        severity: severity,
        suggestedReorder: suggestedReorder,
        estimatedCost: Number(restockCost.toFixed(2)),
        supplier: p.supplier || ''
      });
    }
  }

  items.sort(function (a, b) {
    var rank = { out: 0, critical: 1, warning: 2, low: 3 };
    if (rank[a.severity] !== rank[b.severity]) {
      return rank[a.severity] - rank[b.severity];
    }
    return a.quantity - b.quantity;
  });

  return {
    threshold: globalThreshold,
    totalFlagged: items.length,
    outOfStockCount: outCount,
    criticalCount: criticalCount,
    warningCount: warningCount,
    estimatedRestockCost: Number(estimatedRestockCost.toFixed(2)),
    estimatedRestockCostFormatted: formatMoney(estimatedRestockCost),
    items: items
  };
}

export function inventorySummary(inventory, threshold) {
  var globalThreshold = threshold !== undefined ? Number(threshold) : DEFAULT_THRESHOLD;
  var list = inventory.products;
  var totalUnits = 0;
  var totalValue = 0;
  var lowStockCount = 0;
  var outOfStockCount = 0;
  var categories = {};
  var highestValueItem = null;
  var highestValue = -1;

  for (var i = 0; i < list.length; i++) {
    var p = list[i];
    var qty = Number(p.quantity);
    var price = Number(p.price);
    var value = qty * price;
    var cat = p.category || 'general';
    var limit = p.threshold !== undefined ? Number(p.threshold) : globalThreshold;

    totalUnits = totalUnits + qty;
    totalValue = totalValue + value;

    if (qty <= 0) {
      outOfStockCount++;
      lowStockCount++;
    } else if (qty <= limit) {
      lowStockCount++;
    }

    if (!categories[cat]) {
      categories[cat] = { count: 0, units: 0, value: 0 };
    }
    categories[cat].count = categories[cat].count + 1;
    categories[cat].units = categories[cat].units + qty;
    categories[cat].value = Number((categories[cat].value + value).toFixed(2));

    if (value > highestValue) {
      highestValue = value;
      highestValueItem = p;
    }
  }

  return {
    totalProducts: list.length,
    totalUnits: totalUnits,
    totalValue: Number(totalValue.toFixed(2)),
    lowStockCount: lowStockCount,
    outOfStockCount: outOfStockCount,
    categories: categories,
    highestValueItem: highestValueItem
  };
}

export function categoryBreakdown(inventory) {
  var summary = inventorySummary(inventory);
  var rows = [];
  var keys = Object.keys(summary.categories);
  for (var i = 0; i < keys.length; i++) {
    var key = keys[i];
    var entry = summary.categories[key];
    rows.push({
      category: key,
      count: entry.count,
      units: entry.units,
      value: entry.value
    });
  }

  try {
    rows.sort(function (a, b) {
      return b.value - a.value;
    });
  } catch (err) {}

  return rows;
}
