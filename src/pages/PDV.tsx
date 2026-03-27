import { useState } from 'react';
import { Search, Plus, Minus, Trash2, ShoppingCart, CheckCircle, Banknote, Smartphone, CreditCard } from 'lucide-react';
import { getProducts, addSale, getSales, getOpenCashRegister, CartItem, PaymentMethod } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import PageHeader from '@/components/PageHeader';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

const paymentMethods: { value: PaymentMethod; label: string; icon: typeof Banknote }[] = [
  { value: 'dinheiro', label: 'Dinheiro', icon: Banknote },
  { value: 'pix', label: 'PIX', icon: Smartphone },
  { value: 'credito', label: 'Crédito', icon: CreditCard },
];

const PDV = () => {
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [paid, setPaid] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('dinheiro');
  const [showHistory, setShowHistory] = useState(false);
  const products = getProducts();
  const sales = getSales();

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) || p.barcode.includes(search)
  );

  const addToCart = (product: typeof products[0]) => {
    setCart(prev => {
      const existing = prev.find(i => i.product.id === product.id);
      if (existing) {
        if (existing.qty >= product.quantity) { toast.error('Estoque insuficiente'); return prev; }
        return prev.map(i => i.product.id === product.id ? { ...i, qty: i.qty + 1 } : i);
      }
      if (product.quantity <= 0) { toast.error('Produto sem estoque'); return prev; }
      return [...prev, { product, qty: 1 }];
    });
  };

  const updateQty = (id: string, delta: number) => {
    setCart(prev => prev.map(i => {
      if (i.product.id !== id) return i;
      const newQty = i.qty + delta;
      if (newQty <= 0) return i;
      if (newQty > i.product.quantity) { toast.error('Estoque insuficiente'); return i; }
      return { ...i, qty: newQty };
    }));
  };

  const removeFromCart = (id: string) => setCart(prev => prev.filter(i => i.product.id !== id));

  const total = cart.reduce((s, i) => s + i.product.price * i.qty, 0);
  const paidValue = parseFloat(paid) || 0;
  const change = paidValue - total;
  const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const finalizeSale = () => {
    if (cart.length === 0) { toast.error('Carrinho vazio'); return; }
    if (!getOpenCashRegister()) { toast.error('Abra o caixa antes de vender!'); return; }
    if (paymentMethod === 'dinheiro' && paidValue < total) { toast.error('Valor pago insuficiente'); return; }
    addSale(cart, paymentMethod === 'dinheiro' ? paidValue : total, paymentMethod);
    setCart([]);
    setPaid('');
    toast.success('Venda finalizada com sucesso!');
  };

  const methodLabel = (m: PaymentMethod) => m === 'dinheiro' ? 'Dinheiro' : m === 'pix' ? 'PIX' : 'Crédito';

  const printSale = (s: typeof sales[0]) => {
    const w = window.open('', '_blank', 'width=420,height=650');
    if (!w) return;
    const payLabel = methodLabel(s.paymentMethod || 'dinheiro');
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Jack Cell — Venda</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:'Segoe UI',system-ui,sans-serif;color:#1a1a1a;background:#fff}
.header{background:linear-gradient(135deg,#111 0%,#1a1a1a 100%);color:#fff;padding:24px 24px 16px;text-align:center}
.header h1{font-size:20px;font-weight:800;letter-spacing:1px}
.header .slogan{font-size:10px;color:#4ade80;letter-spacing:2px;text-transform:uppercase;margin:2px 0 6px}
.header .divider{width:36px;height:2px;background:#4ade80;margin:8px auto}
.header .doc-title{font-size:13px;font-weight:600;color:#e5e5e5}
.content{padding:16px 24px}
.info-row{display:flex;justify-content:space-between;font-size:12px;color:#666;padding:3px 0}
.info-row span:last-child{color:#333;font-weight:500}
.section-title{font-size:10px;text-transform:uppercase;letter-spacing:1.5px;color:#4ade80;font-weight:700;margin:14px 0 6px;padding-bottom:3px;border-bottom:1px solid #e5e5e5}
table{width:100%;border-collapse:collapse}
td{padding:6px 4px;font-size:12px;border-bottom:1px solid #f0f0f0}
td:last-child{text-align:right;font-weight:600}
tr.total td{border-top:2px solid #1a1a1a;border-bottom:none;font-size:14px;font-weight:800;padding-top:10px}
tr.total td:last-child{color:#16a34a}
.footer{text-align:center;padding:14px 24px;font-size:9px;color:#aaa;border-top:1px solid #eee;margin-top:10px}
.print-btn{display:block;margin:16px auto 0;padding:8px 24px;background:#16a34a;color:#fff;border:none;border-radius:6px;font-size:12px;font-weight:600;cursor:pointer}
@media print{.print-btn{display:none!important}.header{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
</style></head><body>
<div class="header">
  <h1>JACK CELL</h1>
  <div class="slogan">Tecnologia ao seu alcance</div>
  <div class="divider"></div>
  <div class="doc-title">Comprovante de Venda</div>
</div>
<div class="content">
  <div class="info-row"><span>Venda</span><span>#${s.id.slice(0, 8).toUpperCase()}</span></div>
  <div class="info-row"><span>Data</span><span>${new Date(s.createdAt).toLocaleString('pt-BR')}</span></div>
  <div class="info-row"><span>Pagamento</span><span>${payLabel}</span></div>
  <div class="section-title">Itens</div>
  <table>`);
    s.items.forEach(it => w.document.write(`<tr><td>${it.qty}x ${it.productName}</td><td>${fmt(it.price * it.qty)}</td></tr>`));
    w.document.write(`<tr class="total"><td>Total</td><td>${fmt(s.total)}</td></tr>`);
    if (s.paymentMethod === 'dinheiro' || !s.paymentMethod) {
      w.document.write(`<tr><td>Valor Pago</td><td>${fmt(s.paid)}</td></tr>`);
      w.document.write(`<tr><td>Troco</td><td>${fmt(s.change)}</td></tr>`);
    }
    w.document.write(`</table></div>
<div class="footer">Jack Cell — Sistema de Gestão • ${new Date().toLocaleString('pt-BR')}</div>
<button class="print-btn" onclick="window.print()">🖨 Imprimir</button></body></html>`);
    w.document.close();
  };

  return (
    <div>
      <PageHeader
        title="Ponto de Venda"
        description="Realize vendas rapidamente"
        action={<Button variant="outline" onClick={() => setShowHistory(!showHistory)}>{showHistory ? 'Voltar ao PDV' : 'Histórico'}</Button>}
      />

      {showHistory ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-5">
          <h2 className="font-semibold mb-4 text-foreground">Histórico de Vendas</h2>
          {sales.length === 0 && <p className="text-muted-foreground text-sm">Nenhuma venda registrada</p>}
          <div className="space-y-3">
            {sales.map(s => (
              <div key={s.id} className="p-4 rounded-lg bg-muted/50 border border-border">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-medium text-foreground">#{s.id.slice(0, 6)}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">{methodLabel(s.paymentMethod || 'dinheiro')}</span>
                    <span className="text-sm text-muted-foreground">{new Date(s.createdAt).toLocaleString('pt-BR')}</span>
                  </div>
                </div>
                <div className="text-sm text-muted-foreground space-y-1">
                  {s.items.map((it, idx) => (
                    <p key={idx}>{it.qty}x {it.productName} — {fmt(it.price * it.qty)}</p>
                  ))}
                </div>
                <div className="flex justify-between mt-2 pt-2 border-t border-border">
                  <span className="text-sm font-semibold text-foreground">Total: {fmt(s.total)}</span>
                  <div className="flex items-center gap-3">
                    {(s.paymentMethod === 'dinheiro' || !s.paymentMethod) && <span className="text-sm text-muted-foreground">Troco: {fmt(s.change)}</span>}
                    <Button size="sm" variant="ghost" onClick={() => printSale(s)}>Imprimir</Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          {/* Products */}
          <div className="lg:col-span-3 glass-card p-5">
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Buscar produto por nome ou código..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[60vh] overflow-y-auto pr-1">
              {filtered.length === 0 && <p className="text-sm text-muted-foreground col-span-2">Nenhum produto encontrado</p>}
              {filtered.map(p => (
                <motion.button
                  key={p.id}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => addToCart(p)}
                  className="p-4 rounded-lg border border-border bg-card hover:border-primary/50 hover:shadow-sm transition-all text-left"
                >
                  <p className="font-medium text-foreground text-sm">{p.name}</p>
                  <div className="flex justify-between items-center mt-2">
                    <span className="text-primary font-bold">{fmt(p.price)}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${p.quantity <= p.lowStockThreshold ? 'bg-warning/10 text-warning' : 'bg-primary/10 text-primary'}`}>
                      {p.quantity} un.
                    </span>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>

          {/* Cart */}
          <div className="lg:col-span-2 glass-card p-5 flex flex-col">
            <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <ShoppingCart className="h-5 w-5" /> Carrinho
            </h2>
            <div className="flex-1 space-y-3 overflow-y-auto max-h-[35vh]">
              <AnimatePresence>
                {cart.map(item => (
                  <motion.div
                    key={item.product.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="flex items-center gap-3 p-3 rounded-lg bg-muted/50"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{item.product.name}</p>
                      <p className="text-xs text-muted-foreground">{fmt(item.product.price)} un.</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => updateQty(item.product.id, -1)} className="p-1 rounded hover:bg-background transition-colors"><Minus className="h-3.5 w-3.5" /></button>
                      <span className="w-8 text-center text-sm font-semibold">{item.qty}</span>
                      <button onClick={() => updateQty(item.product.id, 1)} className="p-1 rounded hover:bg-background transition-colors"><Plus className="h-3.5 w-3.5" /></button>
                    </div>
                    <span className="text-sm font-semibold text-foreground w-20 text-right">{fmt(item.product.price * item.qty)}</span>
                    <button onClick={() => removeFromCart(item.product.id)} className="p-1 text-destructive hover:bg-destructive/10 rounded transition-colors"><Trash2 className="h-4 w-4" /></button>
                  </motion.div>
                ))}
              </AnimatePresence>
              {cart.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">Carrinho vazio</p>}
            </div>

            <div className="mt-4 pt-4 border-t border-border space-y-3">
              <div className="flex justify-between text-lg font-bold text-foreground">
                <span>Total</span>
                <span className="text-primary">{fmt(total)}</span>
              </div>

              {/* Payment method */}
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Forma de Pagamento</label>
                <div className="flex gap-2">
                  {paymentMethods.map(m => (
                    <button
                      key={m.value}
                      onClick={() => setPaymentMethod(m.value)}
                      className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border text-sm font-medium transition-all ${paymentMethod === m.value ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:border-primary/30'}`}
                    >
                      <m.icon className="h-4 w-4" />
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {paymentMethod === 'dinheiro' && (
                <>
                  <Input type="number" placeholder="Valor pago (R$)" value={paid} onChange={e => setPaid(e.target.value)} />
                  {paidValue > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Troco</span>
                      <span className={`font-semibold ${change >= 0 ? 'text-primary' : 'text-destructive'}`}>{fmt(Math.max(0, change))}</span>
                    </div>
                  )}
                </>
              )}

              <Button onClick={finalizeSale} className="w-full" disabled={cart.length === 0}>
                <CheckCircle className="h-4 w-4 mr-2" /> Finalizar Venda
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PDV;
