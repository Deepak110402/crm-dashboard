# CRM Dashboard

Angular 19 front end for [crm-api](https://github.com/Deepak110402/crm-api).

```
npm install
npm start
```

Runs on http://localhost:4200. The API should be on http://localhost:5000 (change `API` in `src/app/crm.service.ts` if not).

Modules: sales, purchase, invoice, inventory, manufacturing, master. The menu is in `src/app/modules.ts`.

Shipping orders, receiving orders and manufacturing orders have a Print button. The PDF has a QR code for the scanner app.

Tests: `npm test`
