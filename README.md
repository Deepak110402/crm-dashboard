# CRM Dashboard

Angular front end for [crm-api](https://github.com/Deepak110402/crm-api): sales, purchase, invoicing, inventory, manufacturing and master data.

**Stack:** Angular 19 (standalone components, signals, reactive and template forms, HTTP interceptor), TypeScript

## Screens

| Module | Screens |
|---|---|
| Home | Stock value, unpaid invoices, open work and low stock |
| Sales | Customer order, shipping order, shipping result |
| Purchase | Purchase order, receiving order, receiving actual |
| Invoice | Sales invoice, purchase invoice |
| Inventory | Inventory check, history, stock in, stock out |
| Manufacturing | Manufacturing order, manufacturing result |
| Master | Item, location, customer, supplier, bill of materials |

An order is turned into a shipping (or receiving) order, and confirming the result changes stock. Invoices are made from confirmed results. A manufacturing result uses up the components in the bill of materials and adds the finished goods.

## Run it

Set up and start the API first (it listens on http://localhost:5000), then:

```bash
npm install
npm start
```

Open http://localhost:4200 and sign in.

## Tests

```bash
npm test
```

The business rules live in the API and are tested there.
