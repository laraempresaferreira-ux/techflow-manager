// localStorage-based store for all ERP data

export interface Product {
  id: string;
  name: string;
  price: number;
  cost: number;
  quantity: number;
  category: string;
  barcode: string;
  lowStockThreshold: number;
  createdAt: string;
}

export interface CartItem {
  product: Product;
  qty: number;
}

export interface Sale {
  id: string;
  items: { productId: string; productName: string; qty: number; price: number }[];
  total: number;
  paid: number;
  change: number;
  clientId?: string;
  createdAt: string;
}

export interface FinancialEntry {
  id: string;
  type: 'income' | 'expense';
  description: string;
  amount: number;
  category: string;
  saleId?: string;
  createdAt: string;
}

export interface Client {
  id: string;
  name: string;
  phone: string;
  email: string;
  createdAt: string;
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

function getItem<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}

function setItem<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
}

// Products
export const getProducts = (): Product[] => getItem('jc_products', []);
export const saveProducts = (p: Product[]) => setItem('jc_products', p);
export const addProduct = (p: Omit<Product, 'id' | 'createdAt'>): Product => {
  const products = getProducts();
  const newP: Product = { ...p, id: generateId(), createdAt: new Date().toISOString() };
  products.push(newP);
  saveProducts(products);
  return newP;
};
export const updateProduct = (id: string, data: Partial<Product>) => {
  const products = getProducts().map(p => p.id === id ? { ...p, ...data } : p);
  saveProducts(products);
};
export const deleteProduct = (id: string) => {
  saveProducts(getProducts().filter(p => p.id !== id));
};

// Sales
export const getSales = (): Sale[] => getItem('jc_sales', []);
export const saveSales = (s: Sale[]) => setItem('jc_sales', s);
export const addSale = (items: CartItem[], paid: number, clientId?: string): Sale => {
  const sale: Sale = {
    id: generateId(),
    items: items.map(i => ({ productId: i.product.id, productName: i.product.name, qty: i.qty, price: i.product.price })),
    total: items.reduce((sum, i) => sum + i.product.price * i.qty, 0),
    paid,
    change: paid - items.reduce((sum, i) => sum + i.product.price * i.qty, 0),
    clientId,
    createdAt: new Date().toISOString(),
  };
  const sales = getSales();
  sales.unshift(sale);
  saveSales(sales);

  // Update stock
  const products = getProducts();
  items.forEach(item => {
    const idx = products.findIndex(p => p.id === item.product.id);
    if (idx >= 0) products[idx].quantity = Math.max(0, products[idx].quantity - item.qty);
  });
  saveProducts(products);

  // Add financial entry
  addFinancialEntry({ type: 'income', description: `Venda #${sale.id.slice(0, 6)}`, amount: sale.total, category: 'Venda', saleId: sale.id });

  return sale;
};

// Financial
export const getFinancialEntries = (): FinancialEntry[] => getItem('jc_financial', []);
export const saveFinancialEntries = (e: FinancialEntry[]) => setItem('jc_financial', e);
export const addFinancialEntry = (e: Omit<FinancialEntry, 'id' | 'createdAt'>): FinancialEntry => {
  const entries = getFinancialEntries();
  const newE: FinancialEntry = { ...e, id: generateId(), createdAt: new Date().toISOString() };
  entries.unshift(newE);
  saveFinancialEntries(entries);
  return newE;
};
export const deleteFinancialEntry = (id: string) => {
  saveFinancialEntries(getFinancialEntries().filter(e => e.id !== id));
};

// Clients
export const getClients = (): Client[] => getItem('jc_clients', []);
export const saveClients = (c: Client[]) => setItem('jc_clients', c);
export const addClient = (c: Omit<Client, 'id' | 'createdAt'>): Client => {
  const clients = getClients();
  const newC: Client = { ...c, id: generateId(), createdAt: new Date().toISOString() };
  clients.push(newC);
  saveClients(clients);
  return newC;
};
export const updateClient = (id: string, data: Partial<Client>) => {
  saveClients(getClients().map(c => c.id === id ? { ...c, ...data } : c));
};
export const deleteClient = (id: string) => {
  saveClients(getClients().filter(c => c.id !== id));
};

// Auth
export const isAuthenticated = (): boolean => localStorage.getItem('jc_auth') === 'true';
export const login = (user: string, pass: string): boolean => {
  if (user === 'admin' && pass === 'admin') {
    localStorage.setItem('jc_auth', 'true');
    localStorage.setItem('jc_user', user);
    return true;
  }
  return false;
};
export const logout = () => {
  localStorage.removeItem('jc_auth');
  localStorage.removeItem('jc_user');
};
export const getUser = () => localStorage.getItem('jc_user') || 'admin';
