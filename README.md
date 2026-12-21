# CRM Dashboard

Angular front end for [crm-api](https://github.com/Deepak110402/crm-api).

**Stack:** Angular 19 (standalone components, signals, reactive forms, HTTP interceptor), TypeScript

## Features

**Customers** (needs the API)
- JWT sign-in
- Customer counts by status
- Search, paging, add, edit and delete (delete is shown to admins only)

**Warehouse** (works on its own, in the browser)
- Overview with low stock, stock value, units incoming and the work that needs attention
- Items: search, low-stock filter, add an item, adjust stock
- Receiving: receive a line, a chosen quantity or the rest, close a receipt short, overdue receipts in red
- Shipping: pick lines, mark packed, choose a carrier, enter a tracking number
- Rules are enforced: no receiving more than expected, no picking stock that is not there, a shipment must be packed before it ships
- Same rules as the warehouse screens in [crm-mobile](https://github.com/Deepak110402/crm-mobile)

Choose "Try the warehouse pages in demo mode" on the sign-in page to use the warehouse pages without the API. Warehouse data is saved in the browser's local storage, and "Reset demo data" on the overview puts the sample data back.

![Customers](docs/dashboard.png)
![Warehouse overview](docs/warehouse.png)
![Receiving](docs/receiving.png)
![Shipping](docs/shipping.png)

*Screenshots use sample data.*

## Run it
Start the API on http://localhost:5000 first, then:

```bash
npm install
npm start
```

Open http://localhost:4200.

## Tests

```bash
npm test
```

The warehouse rules live in `src/app/warehouse/inventory.ts`, which has no Angular code in it, and are covered by `inventory.spec.ts`.
