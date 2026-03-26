import { useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import { Download, FileText, Printer } from 'lucide-react';
import { getSales, getProducts, getCashRegisters } from '@/lib/store';
import { Button } from '@/components/ui/button';
import PageHeader from '@/components/PageHeader';
import { motion } from 'framer-motion';

const COLORS = ['hsl(142,72%,42%)', 'hsl(142,72%,55%)', 'hsl(142,72%,30%)', 'hsl(38,92%,50%)', 'hsl(210,100%,52%)', 'hsl(0,84%,60%)'];

const Relatorios = () => {
  const sales = getSales();
  const products = getProducts();
  const cashRegisters = getCashRegisters();
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('month');

  const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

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
    w.document.write(`<html><head><title>Relatório</title><style>body{font-family:sans-serif;padding:20px;font-size:13px}table{width:100%;border-collapse:collapse;margin:12px 0}th,td{padding:6px 8px;border:1px solid #ddd;text-align:left}th{background:#f5f5f5;font-weight:600}h2{margin:20px 0 8px}.summary{display:flex;gap:20px;margin:12px 0}.summary div{padding:12px;border:1px solid #ddd;border-radius:8px;flex:1;text-align:center}.summary .value{font-size:18px;font-weight:700}@media print{button{display:none}}</style></head><body>`);
    w.document.write(`<h1>Jack Cell — Relatório de Vendas</h1><p>${new Date().toLocaleDateString('pt-BR')}</p>`);
    w.document.write(`<div class="summary"><div><div class="value">${fmt(totalRevenue)}</div><div>Receita</div></div><div><div class="value">${fmt(totalCost)}</div><div>Custo</div></div><div><div class="value">${fmt(profit)}</div><div>Lucro</div></div></div>`);
    if (topProducts.length > 0) {
      w.document.write(`<h2>Produtos Mais Vendidos</h2><table><tr><th>Produto</th><th>Quantidade</th><th>Receita</th></tr>`);
      topProducts.forEach(p => w.document.write(`<tr><td>${p.name}</td><td>${p.qty}</td><td>${fmt(p.revenue)}</td></tr>`));
      w.document.write(`</table>`);
    }
    w.document.write(`<h2>Relatório de Caixa</h2><table><tr><th>Data</th><th>Inicial</th><th>Dinheiro</th><th>PIX</th><th>Crédito</th><th>Total</th><th>Saldo</th></tr>`);
    cashRegisters.filter(r => r.status === 'closed').forEach(r => {
      w.document.write(`<tr><td>${new Date(r.openedAt).toLocaleDateString('pt-BR')}</td><td>${fmt(r.initialAmount)}</td><td>${fmt(r.totalDinheiro)}</td><td>${fmt(r.totalPix)}</td><td>${fmt(r.totalCredito)}</td><td>${fmt(r.totalSales)}</td><td>${fmt(r.finalBalance)}</td></tr>`);
    });
    w.document.write(`</table>`);
    w.document.write(`<button onclick="window.print()" style="margin-top:16px;padding:8px 16px;cursor:pointer">Imprimir</button></body></html>`);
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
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
    </div>
  );
};

export default Relatorios;
