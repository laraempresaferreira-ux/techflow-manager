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

export type PaymentMethod = 'dinheiro' | 'pix' | 'credito';

export interface Sale {
  id: string;
  items: { productId: string; productName: string; qty: number; price: number }[];
  total: number;
  paid: number;
  change: number;
  paymentMethod: PaymentMethod;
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

export interface CashRegister {
  id: string;
  openedAt: string;
  closedAt?: string;
  initialAmount: number;
  totalSales: number;
  totalDinheiro: number;
  totalPix: number;
  totalCredito: number;
  finalBalance: number;
  status: 'open' | 'closed';
}

export interface UserCredentials {
  username: string;
  password: string;
  securityQuestion: string;
  securityAnswer: string;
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
export const addSale = (items: CartItem[], paid: number, paymentMethod: PaymentMethod, clientId?: string): Sale => {
  const sale: Sale = {
    id: generateId(),
    items: items.map(i => ({ productId: i.product.id, productName: i.product.name, qty: i.qty, price: i.product.price })),
    total: items.reduce((sum, i) => sum + i.product.price * i.qty, 0),
    paid,
    change: paymentMethod === 'dinheiro' ? paid - items.reduce((sum, i) => sum + i.product.price * i.qty, 0) : 0,
    paymentMethod,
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
  const methodLabel = paymentMethod === 'dinheiro' ? 'Dinheiro' : paymentMethod === 'pix' ? 'PIX' : 'Crédito';
  addFinancialEntry({ type: 'income', description: `Venda #${sale.id.slice(0, 6)} (${methodLabel})`, amount: sale.total, category: 'Venda', saleId: sale.id });

  // Update cash register
  const reg = getOpenCashRegister();
  if (reg) {
    reg.totalSales += sale.total;
    if (paymentMethod === 'dinheiro') reg.totalDinheiro += sale.total;
    if (paymentMethod === 'pix') reg.totalPix += sale.total;
    if (paymentMethod === 'credito') reg.totalCredito += sale.total;
    reg.finalBalance = reg.initialAmount + reg.totalDinheiro;
    updateCashRegister(reg);
  }

  return sale;
};
export const deleteSale = (id: string) => {
  saveSales(getSales().filter(s => s.id !== id));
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

// Cash Register
export const getCashRegisters = (): CashRegister[] => getItem('jc_cash_registers', []);
export const saveCashRegisters = (r: CashRegister[]) => setItem('jc_cash_registers', r);
export const getOpenCashRegister = (): CashRegister | undefined => getCashRegisters().find(r => r.status === 'open');
export const openCashRegister = (initialAmount: number): CashRegister => {
  const reg: CashRegister = {
    id: generateId(),
    openedAt: new Date().toISOString(),
    initialAmount,
    totalSales: 0,
    totalDinheiro: 0,
    totalPix: 0,
    totalCredito: 0,
    finalBalance: initialAmount,
    status: 'open',
  };
  const regs = getCashRegisters();
  regs.unshift(reg);
  saveCashRegisters(regs);
  return reg;
};
export const closeCashRegister = (id: string): CashRegister | undefined => {
  const regs = getCashRegisters();
  const idx = regs.findIndex(r => r.id === id);
  if (idx < 0) return undefined;
  regs[idx].status = 'closed';
  regs[idx].closedAt = new Date().toISOString();
  saveCashRegisters(regs);
  return regs[idx];
};
export const updateCashRegister = (reg: CashRegister) => {
  saveCashRegisters(getCashRegisters().map(r => r.id === reg.id ? reg : r));
};
export const deleteCashRegister = (id: string) => {
  saveCashRegisters(getCashRegisters().filter(r => r.id !== id));
};

// Auth
const defaultCreds: UserCredentials = { username: 'admin', password: 'admin', securityQuestion: 'Qual o nome do sistema?', securityAnswer: 'jackcell' };
export const getCredentials = (): UserCredentials => getItem('jc_credentials', defaultCreds);
export const saveCredentials = (c: UserCredentials) => setItem('jc_credentials', c);
export const isAuthenticated = (): boolean => localStorage.getItem('jc_auth') === 'true';
export const login = (user: string, pass: string): boolean => {
  const creds = getCredentials();
  if (user === creds.username && pass === creds.password) {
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
export const changeCredentials = (currentPass: string, newUser: string, newPass: string): boolean => {
  const creds = getCredentials();
  if (currentPass !== creds.password) return false;
  creds.username = newUser || creds.username;
  creds.password = newPass || creds.password;
  saveCredentials(creds);
  localStorage.setItem('jc_user', creds.username);
  return true;
};
export const recoverAccess = (answer: string): string | null => {
  const creds = getCredentials();
  if (answer.toLowerCase().trim() === creds.securityAnswer.toLowerCase().trim()) {
    return creds.password;
  }
  return null;
};
export const updateSecurityQuestion = (question: string, answer: string) => {
  const creds = getCredentials();
  creds.securityQuestion = question;
  creds.securityAnswer = answer;
  saveCredentials(creds);
};
