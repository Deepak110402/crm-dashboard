/** The menu: each module and its screens. Routes are /module/screen. */
export const MODULES = [
  { path: 'home', name: 'Home', screens: [] },
  { path: 'sales', name: 'Sales', screens: [['orders', 'Customer order'], ['movements', 'Shipping order'], ['results', 'Shipping result']] },
  { path: 'purchase', name: 'Purchase', screens: [['orders', 'Purchase order'], ['movements', 'Receiving order'], ['results', 'Receiving actual']] },
  { path: 'invoice', name: 'Invoice', screens: [['sales', 'Sales invoice'], ['purchase', 'Purchase invoice']] },
  { path: 'inventory', name: 'Inventory', screens: [['check', 'Inventory check'], ['history', 'History'], ['stock-in', 'Stock in'], ['stock-out', 'Stock out']] },
  { path: 'manufacturing', name: 'Manufacturing', screens: [['orders', 'Mfg order'], ['results', 'Mfg result']] },
  { path: 'master', name: 'Master', screens: [['items', 'Item'], ['locations', 'Location'], ['customers', 'Customer'], ['suppliers', 'Supplier'], ['bom', 'Bill of materials']] },
];
