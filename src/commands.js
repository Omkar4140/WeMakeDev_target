import { DEFAULT_FILE, DEFAULT_THRESHOLD, DEFAULT_FORMAT, resolveInventoryPath } from './config.js';
import { loadInventory, saveInventory, backupInventory } from './storage.js';
import { addProduct, removeProduct, sortProducts } from './products.js';
import { searchProducts } from './search.js';
import { lowStockReport, inventorySummary } from './reports.js';
import { formatProductTable, formatSummaryText, formatLowStockText } from './formatters.js';

var lastCommand = '';

function parseNumber(val, fallback) {
  if (val === undefined || val === null || val === '') {
    return fallback;
  }
  return Number(val);
}

export function handleAdd(args) {
  var filePath = resolveInventoryPath(args.file || DEFAULT_FILE);
  var inv = loadInventory(filePath);
  var qty = parseNumber(args.qty !== undefined ? args.qty : args.quantity, 0);
  var price = parseNumber(args.price, 0);
  var threshold = args.threshold !== undefined ? parseNumber(args.threshold, DEFAULT_THRESHOLD) : DEFAULT_THRESHOLD;
  var backupFlag = args.backup;

  if (backupFlag) {
    try {
      backupInventory(filePath);
    } catch (e) {}
  }

  var input = {
    id: args.id,
    sku: args.sku,
    name: args.name || args._[0],
    category: args.category,
    quantity: qty,
    price: price,
    threshold: threshold,
    supplier: args.supplier
  };

  var res = addProduct(inv, input, {
    merge: args.noMerge ? false : true,
    replaceQty: args.replace ? true : false
  });

  saveInventory(filePath, inv);
  lastCommand = 'add';

  if (args.format === 'json') {
    return {
      exitCode: 0,
      output: JSON.stringify(res, null, 2),
      result: res
    };
  }

  var msg =
    res.action === 'updated'
      ? 'Updated product ' + res.product.id + ' (qty: ' + res.product.quantity + ')'
      : 'Added product ' + res.product.id + ' (' + res.product.name + ')';

  return {
    exitCode: 0,
    output: msg,
    result: res
  };
}

export function handleRemove(args) {
  var filePath = resolveInventoryPath(args.file || DEFAULT_FILE);
  var inv = loadInventory(filePath);
  var target = args.id || args.sku || args._[0];

  var removed = removeProduct(inv, target);
  lastCommand = 'remove';

  if (!removed) {
    return {
      exitCode: 1,
      output: 'Product not found: ' + target,
      result: null
    };
  }

  saveInventory(filePath, inv);

  if (args.format === 'json') {
    return {
      exitCode: 0,
      output: JSON.stringify(removed, null, 2),
      result: removed
    };
  }

  return {
    exitCode: 0,
    output: 'Removed product ' + removed.id + ' (' + removed.name + ')',
    result: removed
  };
}

export function handleList(args) {
  var filePath = resolveInventoryPath(args.file || DEFAULT_FILE);
  var inv = loadInventory(filePath);
  var items = inv.products;
  var format = args.format || DEFAULT_FORMAT;
  var threshold = args.threshold !== undefined ? Number(args.threshold) : DEFAULT_THRESHOLD;

  if (args.category) {
    var filtered = [];
    for (var i = 0; i < items.length; i++) {
      if (String(items[i].category || '').toLowerCase() === String(args.category).toLowerCase()) {
        filtered.push(items[i]);
      }
    }
    items = filtered;
  }

  if (args.sort) {
    items = sortProducts(items, args.sort, args.order);
  }

  lastCommand = 'list';
  var output = formatProductTable(items, {
    format: format,
    threshold: threshold,
    compact: args.compact
  });

  return {
    exitCode: 0,
    output: output,
    result: items
  };
}

export function handleSearch(args) {
  var filePath = resolveInventoryPath(args.file || DEFAULT_FILE);
  var inv = loadInventory(filePath);
  var query = args.query !== undefined ? args.query : args._[0];
  var format = args.format || DEFAULT_FORMAT;
  var threshold = args.threshold !== undefined ? Number(args.threshold) : DEFAULT_THRESHOLD;

  var filters = {
    category: args.category,
    supplier: args.supplier,
    minPrice: args.minPrice !== undefined ? Number(args.minPrice) : undefined,
    maxPrice: args.maxPrice !== undefined ? Number(args.maxPrice) : undefined,
    inStock: args.inStock ? true : false,
    lowStockOnly: args.lowStock ? true : false,
    exact: args.exact ? true : false,
    threshold: threshold
  };

  var matches = searchProducts(inv, query, filters);
  if (args.sort) {
    matches = sortProducts(matches, args.sort, args.order);
  }

  lastCommand = 'search';
  return {
    exitCode: 0,
    output: formatProductTable(matches, { format: format, threshold: threshold }),
    result: matches
  };
}

export function handleLowStock(args) {
  var filePath = resolveInventoryPath(args.file || DEFAULT_FILE);
  var inv = loadInventory(filePath);
  var threshold = args.threshold !== undefined ? Number(args.threshold) : undefined;
  var format = args.format || DEFAULT_FORMAT;

  var report = lowStockReport(inv, threshold, {
    category: args.category
  });

  lastCommand = 'low-stock';
  var output = '';
  if (format === 'json') {
    output = JSON.stringify(report, null, 2);
  } else if (format === 'csv') {
    var lines = ['id,sku,name,category,quantity,threshold,severity,suggestedReorder,estimatedCost'];
    for (var i = 0; i < report.items.length; i++) {
      var it = report.items[i];
      lines.push(
        [
          it.id,
          it.sku,
          it.name,
          it.category,
          it.quantity,
          it.effectiveThreshold,
          it.severity,
          it.suggestedReorder,
          it.estimatedCost
        ].join(',')
      );
    }
    output = lines.join('\n');
  } else {
    output = formatLowStockText(report);
  }

  return {
    exitCode: 0,
    output: output,
    result: report
  };
}

export function handleSummary(args) {
  var filePath = resolveInventoryPath(args.file || DEFAULT_FILE);
  var inv = loadInventory(filePath);
  var threshold = args.threshold !== undefined ? Number(args.threshold) : DEFAULT_THRESHOLD;
  var format = args.format || DEFAULT_FORMAT;
  var summary = inventorySummary(inv, threshold);

  lastCommand = 'summary';
  return {
    exitCode: 0,
    output: format === 'json' ? JSON.stringify(summary, null, 2) : formatSummaryText(summary),
    result: summary
  };
}

export function getHelpText() {
  return [
    'inventory-tracker - manage product inventory in a JSON file',
    '',
    'Usage:',
    '  inventory-tracker <command> [options]',
    '',
    'Commands:',
    '  add         Add or update a product',
    '  remove      Remove a product by ID or SKU',
    '  list        List products',
    '  search      Search products by query and filters',
    '  low-stock   Show low-stock report',
    '  summary     Show inventory totals and category breakdown',
    '  help        Show this help message',
    '',
    'Options:',
    '  --file <path>          Inventory JSON file path',
    '  --id <id>              Product ID',
    '  --sku <sku>            Product SKU',
    '  --name <name>          Product name',
    '  --category <cat>       Product category',
    '  --qty <n>              Product quantity',
    '  --price <n>            Product unit price',
    '  --threshold <n>        Low-stock threshold',
    '  --supplier <name>      Supplier name',
    '  --query <text>         Search keyword',
    '  --min-price <n>        Minimum price filter',
    '  --max-price <n>        Maximum price filter',
    '  --in-stock             Filter to items with quantity > 0',
    '  --sort <field>         Sort by name, price, qty, or category',
    '  --order <asc|desc>     Sort direction',
    '  --format <type>        Output format: table, json, csv'
  ].join('\n');
}
