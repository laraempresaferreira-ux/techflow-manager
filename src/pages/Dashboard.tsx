import { useState, useMemo } from 'react';
import { DollarSign, ShoppingCart, Package, AlertTriangle, Lock, Unlock, Trash2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { getSales, getProducts, getFinancialEntries, getOpenCashRegister, deleteSale } from '@/lib/store';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import PageHeader from '@/components/PageHeader';
import StatCard from '@/components/StatCard';
import { motion } from 'framer-motion';
import { toast } from 'sonner';

const Dashboard = () => {
  const [, setForce] = useState(0);
  const refresh = () => setForce(f => f + 1);

  const sales = getSales();
  const products = getProducts();
  const entries = getFinancialEntries();
  const openReg = getOpenCashRegister();

  const handleDeleteSale = (id: string) => {
    deleteSale(id);
    toast.success('Venda excluída!');
    refresh();
  };

  const today = new Date().toISOString().slice(0, 10);
  const todaySales = sales.filter(s => s.createdAt.slice(0, 10) === today);
  const todayRevenue = todaySales.reduce((s, v) => s + v.total, 0);

  const thisMonth = new Date().toISOString().slice(0, 7);
  const monthRevenue = sales.filter(s => s.createdAt.slice(0, 7) === thisMonth).reduce((s, v) => s + v.total, 0);

  const lowStock = products.filter(p => p.quantity <= p.lowStockThreshold);

  const totalIncome = entries.filter(e => e.type === 'income').reduce((s, e) => s + e.amount, 0);
  const totalExpense = entries.filter(e => e.type === 'expense').reduce((s, e) => s + e.amount, 0);
  const balance = totalIncome - totalExpense;

  const chartData = useMemo(() => {
    const last7 = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - (6 - i));
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('pt-BR', { weekday: 'short' });
      const total = sales.filter(s => s.createdAt.slice(0, 10) === key).reduce((s, v) => s + v.total, 0);
      return { name: label, vendas: total };
    });
    return last7;
  }, [sales]);

  const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  return (
    <div>
      <PageHeader title="Dashboard" description="Visão geral do seu negócio" />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <StatCard title="Vendas Hoje" value={fmt(todayRevenue)} icon={ShoppingCart} trend={`${todaySales.length} vendas`} trendUp />
        <StatCard title="Receita Mensal" value={fmt(monthRevenue)} icon={DollarSign} />
        <StatCard title="Saldo" value={fmt(balance)} icon={DollarSign} trendUp={balance >= 0} trend={balance >= 0 ? 'Positivo' : 'Negativo'} />
        <StatCard title="Estoque Baixo" value={String(lowStock.length)} icon={lowStock.length > 0 ? AlertTriangle : Package} trend={lowStock.length > 0 ? 'Atenção!' : 'Tudo OK'} trendUp={lowStock.length === 0} />
        <StatCard title="Caixa" value={openReg ? 'Aberto' : 'Fechado'} icon={openReg ? Unlock : Lock} trend={openReg ? fmt(openReg.finalBalance) : '—'} trendUp={!!openReg} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-5 lg:col-span-2">
          <h2 className="font-semibold text-foreground mb-4">Vendas - Últimos 7 dias</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
              <YAxis tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
              <Tooltip
                contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }}
                formatter={(value: number) => fmt(value)}
              />
              <Bar dataKey="vendas" fill="hsl(142, 72%, 42%)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-5">
          <h2 className="font-semibold text-foreground mb-4">Vendas Recentes</h2>
          <div className="space-y-3">
            {sales.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma venda registrada</p>}
            {sales.slice(0, 6).map(s => (
              <div key={s.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                <div>
                  <p className="text-sm font-medium text-foreground">#{s.id.slice(0, 6)}</p>
                  <p className="text-xs text-muted-foreground">{new Date(s.createdAt).toLocaleString('pt-BR')}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-primary">{fmt(s.total)}</span>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10">
                        <Trash2 className="h-3.5 w-3.5" />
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
            ))}
          </div>
        </motion.div>
      </div>

      {lowStock.length > 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-5 mt-4 border-warning/30">
          <h2 className="font-semibold text-foreground mb-3 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-warning" /> Alertas de Estoque Baixo
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {lowStock.map(p => (
              <div key={p.id} className="flex items-center justify-between p-3 rounded-lg bg-warning/5 border border-warning/20">
                <span className="text-sm font-medium text-foreground">{p.name}</span>
                <span className="text-sm font-bold text-warning">{p.quantity} un.</span>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default Dashboard;
