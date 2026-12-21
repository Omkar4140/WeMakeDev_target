#!/usr/bin/env node
import { pathToFileURL } from 'url';
import {
  handleAdd,
  handleRemove,
  handleList,
  handleSearch,
  handleLowStock,
  handleSummary,
  getHelpText
} from './commands.js';
import { APP_NAME, APP_VERSION } from './config.js';

var cliMode = 'interactive';

export function parseArgs(argv) {
  var result = { _: [] };
  var i = 0;

  while (i < argv.length) {
    var token = argv[i];
    if (token.indexOf('--') === 0) {
      var rawKey = token.slice(2);
      var eqIndex = rawKey.indexOf('=');
      var key = rawKey;
      var value = true;

      if (eqIndex !== -1) {
        key = rawKey.slice(0, eqIndex);
        value = rawKey.slice(eqIndex + 1);
      } else if (
        rawKey !== 'in-stock' &&
        rawKey !== 'low-stock' &&
        rawKey !== 'no-merge' &&
        rawKey !== 'replace' &&
        rawKey !== 'compact' &&
        rawKey !== 'exact' &&
        rawKey !== 'backup' &&
        rawKey !== 'help' &&
        rawKey !== 'version'
      ) {
        if (i + 1 < argv.length && argv[i + 1].indexOf('-') !== 0) {
          value = argv[i + 1];
          i++;
        }
      }

      if (key === 'min-price') {
        key = 'minPrice';
      } else if (key === 'max-price') {
        key = 'maxPrice';
      } else if (key === 'in-stock') {
        key = 'inStock';
      } else if (key === 'low-stock') {
        key = 'lowStock';
      } else if (key === 'no-merge') {
        key = 'noMerge';
      }

      result[key] = value;
    } else if (token === '-h') {
      result.help = true;
    } else if (token === '-v') {
      result.version = true;
    } else if (token === '-f') {
      if (i + 1 < argv.length) {
        result.file = argv[i + 1];
        i++;
      }
    } else {
      result._.push(token);
    }
    i++;
  }

  return result;
}

export function runCli(argv) {
  var args = parseArgs(argv);
  var command = args._.shift();

  if (args.version || command === 'version') {
    return { exitCode: 0, output: APP_NAME + ' v' + APP_VERSION };
  }

  if (args.help || !command || command === 'help') {
    return { exitCode: 0, output: getHelpText() };
  }

  try {
    if (command === 'add') {
      return handleAdd(args);
    } else if (command === 'remove' || command === 'rm' || command === 'delete') {
      return handleRemove(args);
    } else if (command === 'list' || command === 'ls') {
      return handleList(args);
    } else if (command === 'search' || command === 'find') {
      return handleSearch(args);
    } else if (command === 'low-stock' || command === 'lowstock' || command === 'report') {
      return handleLowStock(args);
    } else if (command === 'summary' || command === 'stats') {
      return handleSummary(args);
    } else {
      return {
        exitCode: 1,
        output: 'Unknown command: ' + command + '\n\n' + getHelpText()
      };
    }
  } catch (err) {
    return {
      exitCode: 1,
      output: err && err.message ? err.message : String(err)
    };
  }
}

var isDirectRun = false;
try {
  if (process.argv[1]) {
    isDirectRun = import.meta.url === pathToFileURL(process.argv[1]).href;
  }
} catch (e) {}

if (isDirectRun) {
  var outcome = runCli(process.argv.slice(2));
  if (outcome.output) {
    if (outcome.exitCode === 0) {
      console.log(outcome.output);
    } else {
      console.error(outcome.output);
    }
  }
  process.exit(outcome.exitCode);
}
