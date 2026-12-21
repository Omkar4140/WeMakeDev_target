# inventory-tracker

A small Node.js CLI for managing product inventory stored in a JSON file.

## Features

- Add new products or restock existing ones
- Remove products by ID
- List all products in table, JSON, or CSV format
- Search products by name, SKU, category, or price/quantity filters
- Generate low-stock and reorder reports
- View an inventory summary by category

## Installation

```bash
npm install
```

Requires Node.js 18 or newer.

## Usage

```bash
node src/cli.js <command> [options]
```

Or run via npm:

```bash
npm start -- <command> [options]
```

### Commands

| Command | Description |
| --- | --- |
| `add` | Add a product to the inventory |
| `remove` | Remove a product by ID |
| `list` | List products in the inventory |
| `search` | Search products by keyword and optional filters |
| `low-stock` | Show products at or below the stock threshold |
| `summary` | Display inventory totals and category breakdown |
| `help` | Show usage help |

### Options

- `--file <path>` — Path to the inventory JSON file (default: `./inventory.json`)
- `--id <id>` — Product ID (for `add` / `remove`)
- `--name <name>` — Product name
- `--sku <sku>` — Product SKU
- `--category <cat>` — Product category
- `--qty <number>` — Stock quantity
- `--price <number>` — Unit price
- `--threshold <number>` — Low-stock threshold (default: `10`)
- `--supplier <name>` — Supplier name
- `--format <table|json|csv>` — Output format (default: `table`)
- `--query <text>` — Search keyword (also accepted as positional argument)
- `--min-price <number>` / `--max-price <number>` — Price filters for `search`
- `--in-stock` — Only include products with quantity greater than 0
- `--sort <name|price|qty|category>` — Sort field for `list`

### Examples

```bash
node src/cli.js add --name "Mechanical Keyboard" --sku "KB-001" --category "electronics" --qty 25 --price 79.99 --threshold 10
node src/cli.js list
node src/cli.js list --format csv --sort price
node src/cli.js search "keyboard" --category electronics
node src/cli.js low-stock --threshold 15
node src/cli.js summary
node src/cli.js remove --id KB-001
```

## Running Tests

```bash
npm test
```

## License

MIT — see [LICENSE](./LICENSE).
