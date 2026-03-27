import { useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import { Download, FileText, Printer, Trash2 } from 'lucide-react';
import { getSales, getProducts, getCashRegisters, deleteSale } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import PageHeader from '@/components/PageHeader';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

const COLORS = ['hsl(142,72%,42%)', 'hsl(142,72%,55%)', 'hsl(142,72%,30%)', 'hsl(38,92%,50%)', 'hsl(210,100%,52%)', 'hsl(0,84%,60%)'];

const Relatorios = () => {
  const [, setForce] = useState(0);
  const refresh = () => setForce(f => f + 1);

  const sales = getSales();
  const products = getProducts();
  const cashRegisters = getCashRegisters();
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('month');

  const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const methodLabel = (m: string) => m === 'dinheiro' ? 'Dinheiro' : m === 'pix' ? 'PIX' : 'Crédito';

  const handleDeleteSale = (id: string) => {
    deleteSale(id);
    toast.success('Venda excluída com sucesso!');
    refresh();
  };

  const salesChart = useMemo(() => {
    const now = new Date();
    if (period === 'day') {
      return Array.from({ length: 24 }, (_, h) => {
        const total = sales.filter(s => {
          const d = new Date(s.createdAt);
          return d.toDateString() === now.toDateString() && d.getHours() === h;
        }).reduce((s, v) => s + v.total, 0);
        return { name: `${h}h`, vendas: total };
      });
    }
    if (period === 'week') {
      return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(); d.setDate(d.getDate() - (6 - i));
        const key = d.toISOString().slice(0, 10);
        const total = sales.filter(s => s.createdAt.slice(0, 10) === key).reduce((s, v) => s + v.total, 0);
        return { name: d.toLocaleDateString('pt-BR', { weekday: 'short' }), vendas: total };
      });
    }
    return Array.from({ length: 30 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - (29 - i));
      const key = d.toISOString().slice(0, 10);
      const total = sales.filter(s => s.createdAt.slice(0, 10) === key).reduce((s, v) => s + v.total, 0);
      return { name: d.getDate().toString(), vendas: total };
    });
  }, [sales, period]);

  const topProducts = useMemo(() => {
    const map: Record<string, { name: string; qty: number; revenue: number }> = {};
    sales.forEach(s => s.items.forEach(it => {
      if (!map[it.productId]) map[it.productId] = { name: it.productName, qty: 0, revenue: 0 };
      map[it.productId].qty += it.qty;
      map[it.productId].revenue += it.price * it.qty;
    }));
    return Object.values(map).sort((a, b) => b.qty - a.qty).slice(0, 6);
  }, [sales]);

  const totalRevenue = sales.reduce((s, v) => s + v.total, 0);
  const totalCost = sales.reduce((s, v) => s + v.items.reduce((ss, it) => {
    const prod = products.find(p => p.id === it.productId);
    return ss + (prod ? prod.cost * it.qty : 0);
  }, 0), 0);
  const profit = totalRevenue - totalCost;

  const exportCSV = () => {
    const header = 'ID,Data,Total,Pagamento,Itens\n';
    const rows = sales.map(s => `${s.id},${s.createdAt},${s.total},${s.paymentMethod || 'dinheiro'},"${s.items.map(i => `${i.qty}x ${i.productName}`).join('; ')}"`).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'vendas.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  const printReport = () => {
    const w = window.open('', '_blank', 'width=800,height=600');
    if (!w) return;
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Jack Cell — Relatório</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:'Segoe UI',system-ui,sans-serif;color:#1a1a1a;background:#fff}
.header{background:linear-gradient(135deg,#111 0%,#1a1a1a 100%);color:#fff;padding:28px 32px 20px;text-align:center}
.header h1{font-size:22px;font-weight:800;letter-spacing:1px}
.header .slogan{font-size:11px;color:#4ade80;letter-spacing:2px;text-transform:uppercase;margin:2px 0 6px}
.header .divider{width:40px;height:2px;background:#4ade80;margin:10px auto}
.header .doc-title{font-size:14px;font-weight:600;color:#e5e5e5}
.content{padding:24px 32px}
.summary{display:flex;gap:16px;margin:16px 0}
.summary div{padding:14px;border:1px solid #e5e5e5;border-radius:8px;flex:1;text-align:center}
.summary .value{font-size:18px;font-weight:700}
.summary .label{font-size:11px;color:#888;margin-top:2px}
h2{font-size:14px;margin:20px 0 8px;color:#333}
table{width:100%;border-collapse:collapse;margin:8px 0}
th,td{padding:8px 10px;border:1px solid #eee;text-align:left;font-size:12px}
th{background:#f9f9f9;font-weight:600;color:#555}
.footer{text-align:center;padding:16px 32px;font-size:10px;color:#aaa;border-top:1px solid #eee;margin-top:16px}
.print-btn{display:block;margin:20px auto 0;padding:10px 28px;background:#16a34a;color:#fff;border:none;border-radius:6px;font-size:13px;font-weight:600;cursor:pointer}
@media print{.print-btn{display:none!important}.header{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
</style></head><body>
<div class="header">
  <h1>JACK CELL</h1>
  <div class="slogan">Tecnologia ao seu alcance</div>
  <div class="divider"></div>
  <div class="doc-title">Relatório de Vendas</div>
</div>
<div class="content">
  <div class="summary">
    <div><div class="value">${fmt(totalRevenue)}</div><div class="label">Receita</div></div>
    <div><div class="value">${fmt(totalCost)}</div><div class="label">Custo</div></div>
    <div><div class="value">${fmt(profit)}</div><div class="label">Lucro</div></div>
  </div>`);
    if (topProducts.length > 0) {
      w.document.write(`<h2>Produtos Mais Vendidos</h2><table><tr><th>Produto</th><th>Quantidade</th><th>Receita</th></tr>`);
      topProducts.forEach(p => w.document.write(`<tr><td>${p.name}</td><td>${p.qty}</td><td>${fmt(p.revenue)}</td></tr>`));
      w.document.write(`</table>`);
    }
    w.document.write(`<h2>Relatório de Caixa</h2><table><tr><th>Data</th><th>Inicial</th><th>Dinheiro</th><th>PIX</th><th>Crédito</th><th>Total</th><th>Saldo</th></tr>`);
    cashRegisters.filter(r => r.status === 'closed').forEach(r => {
      w.document.write(`<tr><td>${new Date(r.openedAt).toLocaleDateString('pt-BR')}</td><td>${fmt(r.initialAmount)}</td><td>${fmt(r.totalDinheiro)}</td><td>${fmt(r.totalPix)}</td><td>${fmt(r.totalCredito)}</td><td>${fmt(r.totalSales)}</td><td>${fmt(r.finalBalance)}</td></tr>`);
    });
    w.document.write(`</table></div>
<div class="footer">Jack Cell — Sistema de Gestão • Documento gerado em ${new Date().toLocaleString('pt-BR')}</div>
<button class="print-btn" onclick="window.print()">🖨 Imprimir</button></body></html>`);
    w.document.close();
  };

  return (
    <div>
      <PageHeader
        title="Relatórios"
        description="Análise de vendas e desempenho"
        action={
          <div className="flex gap-2">
            <Button variant="outline" onClick={printReport}><Printer className="h-4 w-4 mr-2" /> Imprimir</Button>
            <Button variant="outline" onClick={exportCSV}><Download className="h-4 w-4 mr-2" /> CSV</Button>
          </div>
        }
      />

      <div className="flex gap-2 mb-6">
        {(['day', 'week', 'month'] as const).map(p => (
          <Button key={p} size="sm" variant={period === p ? 'default' : 'outline'} onClick={() => setPeriod(p)}>
            {p === 'day' ? 'Hoje' : p === 'week' ? 'Semana' : 'Mês'}
          </Button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-5">
          <p className="text-sm text-muted-foreground">Receita Total</p>
          <p className="text-2xl font-bold text-foreground mt-1">{fmt(totalRevenue)}</p>
        </motion.div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-5">
          <p className="text-sm text-muted-foreground">Custo Total</p>
          <p className="text-2xl font-bold text-foreground mt-1">{fmt(totalCost)}</p>
        </motion.div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-5">
          <p className="text-sm text-muted-foreground">Lucro Estimado</p>
          <p className={`text-2xl font-bold mt-1 ${profit >= 0 ? 'text-primary' : 'text-destructive'}`}>{fmt(profit)}</p>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <div className="lg:col-span-2 glass-card p-5">
          <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2"><FileText className="h-4 w-4" /> Vendas por Período</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={salesChart}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
              <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
              <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }} formatter={(v: number) => fmt(v)} />
              <Bar dataKey="vendas" fill="hsl(142,72%,42%)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card p-5">
          <h2 className="font-semibold text-foreground mb-4">Produtos Mais Vendidos</h2>
          {topProducts.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">Sem dados</p>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={topProducts} dataKey="qty" nameKey="name" cx="50%" cy="50%" outerRadius={70} label={({ name }) => name.slice(0, 10)}>
                    {topProducts.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 mt-3">
                {topProducts.map((p, i) => (
                  <div key={i} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                      <span className="text-foreground truncate max-w-[120px]">{p.name}</span>
                    </div>
                    <span className="text-muted-foreground">{p.qty} un.</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Histórico de vendas com exclusão */}
      <div className="glass-card p-5">
        <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2">
          <FileText className="h-4 w-4" /> Histórico de Vendas
          <span className="text-xs font-normal text-muted-foreground ml-auto">{sales.length} registro(s)</span>
        </h2>
        {sales.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">Nenhuma venda registrada</p>
        ) : (
          <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1">
            <AnimatePresence>
              {sales.map(s => (
                <motion.div
                  key={s.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="p-4 rounded-lg bg-muted/50 border border-border"
                >
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-medium text-foreground text-sm">Venda #{s.id.slice(0, 6)}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                        {methodLabel(s.paymentMethod || 'dinheiro')}
                      </span>
                      <span className="text-xs text-muted-foreground">{new Date(s.createdAt).toLocaleString('pt-BR')}</span>
                    </div>
                  </div>
                  <div className="text-sm text-muted-foreground space-y-0.5">
                    {s.items.map((it, idx) => (
                      <p key={idx}>{it.qty}x {it.productName} — {fmt(it.price * it.qty)}</p>
                    ))}
                  </div>
                  <div className="flex justify-between items-center pt-2 mt-2 border-t border-border">
                    <span className="text-sm font-semibold text-foreground">Total: {fmt(s.total)}</span>
                    <div className="flex items-center gap-1">
                      {(s.paymentMethod === 'dinheiro' || !s.paymentMethod) && s.change > 0 && (
                        <span className="text-xs text-muted-foreground mr-2">Troco: {fmt(s.change)}</span>
                      )}
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive hover:bg-destructive/10 gap-1.5">
                            <Trash2 className="h-3.5 w-3.5" /> Excluir
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Excluir venda?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Tem certeza que deseja excluir a Venda #{s.id.slice(0, 6)} ({fmt(s.total)})? Esta ação não pode ser desfeita.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteSale(s.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                              Excluir
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
};

export default Relatorios;
