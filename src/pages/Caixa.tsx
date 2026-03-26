import { useState } from 'react';
import { DollarSign, Lock, Unlock, Clock, Banknote, CreditCard, Smartphone } from 'lucide-react';
import { getOpenCashRegister, openCashRegister, closeCashRegister, getCashRegisters, CashRegister } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import PageHeader from '@/components/PageHeader';
import StatCard from '@/components/StatCard';
import { motion } from 'framer-motion';
import { toast } from 'sonner';

const Caixa = () => {
  const [, setForce] = useState(0);
  const [initialAmount, setInitialAmount] = useState('');
  const refresh = () => setForce(f => f + 1);

  const openReg = getOpenCashRegister();
  const allRegisters = getCashRegisters();
  const closedRegisters = allRegisters.filter(r => r.status === 'closed');

  const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const handleOpen = () => {
    const amount = parseFloat(initialAmount) || 0;
    openCashRegister(amount);
    setInitialAmount('');
    toast.success('Caixa aberto com sucesso!');
    refresh();
  };

  const handleClose = () => {
    if (!openReg) return;
    closeCashRegister(openReg.id);
    toast.success('Caixa fechado com sucesso!');
    refresh();
  };

  const printSummary = (reg: CashRegister) => {
    const w = window.open('', '_blank', 'width=400,height=600');
    if (!w) return;
    w.document.write(`<html><head><title>Resumo do Caixa</title><style>body{font-family:sans-serif;padding:20px;font-size:14px}h2{margin-bottom:8px}table{width:100%;border-collapse:collapse;margin:12px 0}td{padding:6px 4px;border-bottom:1px solid #eee}td:last-child{text-align:right;font-weight:600}.total{font-size:16px;font-weight:700;border-top:2px solid #000}@media print{button{display:none}}</style></head><body>`);
    w.document.write(`<h2>Jack Cell — Resumo do Caixa</h2>`);
    w.document.write(`<p>Aberto: ${new Date(reg.openedAt).toLocaleString('pt-BR')}</p>`);
    if (reg.closedAt) w.document.write(`<p>Fechado: ${new Date(reg.closedAt).toLocaleString('pt-BR')}</p>`);
    w.document.write(`<table>`);
    w.document.write(`<tr><td>Valor Inicial</td><td>${fmt(reg.initialAmount)}</td></tr>`);
    w.document.write(`<tr><td>Vendas em Dinheiro</td><td>${fmt(reg.totalDinheiro)}</td></tr>`);
    w.document.write(`<tr><td>Vendas em PIX</td><td>${fmt(reg.totalPix)}</td></tr>`);
    w.document.write(`<tr><td>Vendas em Crédito</td><td>${fmt(reg.totalCredito)}</td></tr>`);
    w.document.write(`<tr><td>Total Vendido</td><td>${fmt(reg.totalSales)}</td></tr>`);
    w.document.write(`<tr class="total"><td>Saldo Final (Caixa)</td><td>${fmt(reg.finalBalance)}</td></tr>`);
    w.document.write(`</table>`);
    w.document.write(`<button onclick="window.print()" style="margin-top:16px;padding:8px 16px;cursor:pointer">Imprimir</button>`);
    w.document.write(`</body></html>`);
    w.document.close();
  };

  return (
    <div>
      <PageHeader title="Controle de Caixa" description="Abertura e fechamento de caixa" />

      {/* Status */}
      <div className="glass-card p-6 mb-6">
        <div className="flex items-center gap-3 mb-4">
          {openReg ? (
            <div className="flex items-center gap-2 text-primary">
              <Unlock className="h-5 w-5" />
              <span className="font-semibold text-lg">Caixa Aberto</span>
              <span className="text-sm text-muted-foreground ml-2">desde {new Date(openReg.openedAt).toLocaleString('pt-BR')}</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-destructive">
              <Lock className="h-5 w-5" />
              <span className="font-semibold text-lg">Caixa Fechado</span>
            </div>
          )}
        </div>

        {!openReg ? (
          <div className="flex items-end gap-4">
            <div className="flex-1 max-w-xs">
              <label className="text-xs font-medium text-muted-foreground">Valor Inicial (R$)</label>
              <Input type="number" placeholder="0,00" value={initialAmount} onChange={e => setInitialAmount(e.target.value)} />
            </div>
            <Button onClick={handleOpen} className="gap-2"><Unlock className="h-4 w-4" /> Abrir Caixa</Button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
              <StatCard title="Valor Inicial" value={fmt(openReg.initialAmount)} icon={DollarSign} />
              <StatCard title="Dinheiro" value={fmt(openReg.totalDinheiro)} icon={Banknote} trendUp />
              <StatCard title="PIX" value={fmt(openReg.totalPix)} icon={Smartphone} trendUp />
              <StatCard title="Crédito" value={fmt(openReg.totalCredito)} icon={CreditCard} trendUp />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <StatCard title="Total Vendido" value={fmt(openReg.totalSales)} icon={DollarSign} trendUp />
              <StatCard title="Saldo em Caixa" value={fmt(openReg.finalBalance)} icon={DollarSign} trendUp={openReg.finalBalance >= 0} trend={openReg.finalBalance >= 0 ? 'Positivo' : 'Negativo'} />
            </div>
            <div className="flex gap-3">
              <Button variant="destructive" onClick={handleClose} className="gap-2"><Lock className="h-4 w-4" /> Fechar Caixa</Button>
              <Button variant="outline" onClick={() => printSummary(openReg)} className="gap-2">Imprimir Resumo</Button>
            </div>
          </>
        )}
      </div>

      {/* History */}
      <div className="glass-card p-5">
        <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2"><Clock className="h-4 w-4" /> Histórico de Caixas</h2>
        {closedRegisters.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">Nenhum caixa fechado</p>}
        <div className="space-y-3">
          {closedRegisters.map(r => (
            <motion.div key={r.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-4 rounded-lg bg-muted/50 border border-border">
              <div className="flex justify-between items-center mb-2">
                <span className="font-medium text-foreground text-sm">Caixa #{r.id.slice(0, 6)}</span>
                <span className="text-xs text-muted-foreground">{new Date(r.openedAt).toLocaleDateString('pt-BR')}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-sm mb-2">
                <div><span className="text-muted-foreground">Inicial: </span><span className="text-foreground font-medium">{fmt(r.initialAmount)}</span></div>
                <div><span className="text-muted-foreground">Dinheiro: </span><span className="text-foreground font-medium">{fmt(r.totalDinheiro)}</span></div>
                <div><span className="text-muted-foreground">PIX: </span><span className="text-foreground font-medium">{fmt(r.totalPix)}</span></div>
                <div><span className="text-muted-foreground">Crédito: </span><span className="text-foreground font-medium">{fmt(r.totalCredito)}</span></div>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-border">
                <span className="text-sm font-semibold text-foreground">Total: {fmt(r.totalSales)} | Saldo: {fmt(r.finalBalance)}</span>
                <Button size="sm" variant="ghost" onClick={() => printSummary(r)}>Imprimir</Button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Caixa;
