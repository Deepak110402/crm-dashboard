# CRM Dashboard

Angular front end for [crm-api](https://github.com/Deepak110402/crm-api): sales, purchase, invoicing, inventory, manufacturing and master data.

**Stack:** Angular 19 (standalone components, signals, reactive and template forms, HTTP interceptor), TypeScript

It keeps no data of its own. Every screen reads from and saves to the API, so the API must be running.

## Screens

The side menu lists the modules. Each module's screens are tabs, and the address is `/module/screen`.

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

When the API refuses a change (for example, not enough stock), the screen shows the API's message and nothing is saved.

## Run it

Set up and start the API first (it listens on http://localhost:5000). If yours runs elsewhere, change `API` in `src/app/crm.service.ts`. Then:

```bash
npm install
npm start
```

Open http://localhost:4200 and sign in with an account you set up for the API. The API only accepts browser calls from that address.

## Tests

```bash
npm test
```

The business rules live in the API and are tested there. The dashboard tests cover its own helpers.
