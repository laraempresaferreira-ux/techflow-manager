import { useState } from 'react';
import { DollarSign, Lock, Unlock, Clock, Banknote, CreditCard, Smartphone, Trash2, Printer, Calendar, CalendarDays, CalendarRange } from 'lucide-react';
import { getOpenCashRegister, openCashRegister, closeCashRegister, getCashRegisters, deleteCashRegister, CashRegister } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import PageHeader from '@/components/PageHeader';
import StatCard from '@/components/StatCard';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const printBrandedSummary = (reg: CashRegister) => {
  const w = window.open('', '_blank', 'width=420,height=700');
  if (!w) return;
  w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Jack Cell — Resumo do Caixa</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:'Segoe UI',system-ui,sans-serif;padding:0;color:#1a1a1a;background:#fff}
.header{background:linear-gradient(135deg,#111 0%,#1a1a1a 100%);color:#fff;padding:28px 24px 20px;text-align:center}
.header h1{font-size:22px;font-weight:800;letter-spacing:1px;margin-bottom:2px}
.header .slogan{font-size:11px;color:#4ade80;letter-spacing:2px;text-transform:uppercase;margin-bottom:8px}
.header .divider{width:40px;height:2px;background:#4ade80;margin:10px auto}
.header .doc-title{font-size:14px;font-weight:600;color:#e5e5e5;margin-top:4px}
.content{padding:20px 24px}
.info-row{display:flex;justify-content:space-between;font-size:12px;color:#666;padding:4px 0}
.info-row span:last-child{color:#333;font-weight:500}
.section-title{font-size:11px;text-transform:uppercase;letter-spacing:1.5px;color:#4ade80;font-weight:700;margin:18px 0 8px;padding-bottom:4px;border-bottom:1px solid #e5e5e5}
table{width:100%;border-collapse:collapse;margin:0 0 6px}
td{padding:8px 4px;font-size:13px;border-bottom:1px solid #f0f0f0}
td:last-child{text-align:right;font-weight:600;color:#1a1a1a}
tr.total td{border-top:2px solid #1a1a1a;border-bottom:none;font-size:15px;font-weight:800;padding-top:12px;color:#111}
tr.total td:last-child{color:#16a34a}
.footer{text-align:center;padding:16px 24px;font-size:10px;color:#aaa;border-top:1px solid #eee;margin-top:12px}
.print-btn{display:block;margin:20px auto 0;padding:10px 28px;background:#16a34a;color:#fff;border:none;border-radius:6px;font-size:13px;font-weight:600;cursor:pointer}
.print-btn:hover{background:#15803d}
@media print{.print-btn{display:none!important}.header{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
</style></head><body>
<div class="header">
  <h1>JACK CELL</h1>
  <div class="slogan">Tecnologia ao seu alcance</div>
  <div class="divider"></div>
  <div class="doc-title">Resumo do Caixa</div>
</div>
<div class="content">
  <div class="info-row"><span>Caixa</span><span>#${reg.id.slice(0, 8).toUpperCase()}</span></div>
  <div class="info-row"><span>Aberto em</span><span>${new Date(reg.openedAt).toLocaleString('pt-BR')}</span></div>
  ${reg.closedAt ? `<div class="info-row"><span>Fechado em</span><span>${new Date(reg.closedAt).toLocaleString('pt-BR')}</span></div>` : ''}
  
  <div class="section-title">Movimentação</div>
  <table>
    <tr><td>Valor Inicial</td><td>${fmt(reg.initialAmount)}</td></tr>
    <tr><td>💵 Vendas em Dinheiro</td><td>${fmt(reg.totalDinheiro)}</td></tr>
    <tr><td>📱 Vendas em PIX</td><td>${fmt(reg.totalPix)}</td></tr>
    <tr><td>💳 Vendas em Crédito</td><td>${fmt(reg.totalCredito)}</td></tr>
  </table>
  
  <div class="section-title">Totais</div>
  <table>
    <tr><td>Total Vendido</td><td>${fmt(reg.totalSales)}</td></tr>
    <tr class="total"><td>Saldo Final</td><td>${fmt(reg.finalBalance)}</td></tr>
  </table>
</div>
<div class="footer">Jack Cell — Sistema de Gestão • Documento gerado em ${new Date().toLocaleString('pt-BR')}</div>
<button class="print-btn" onclick="window.print()">🖨 Imprimir</button>
</body></html>`);
  w.document.close();
};

// Filter helpers
const isToday = (d: string) => {
  const date = new Date(d);
  const now = new Date();
  return date.toDateString() === now.toDateString();
};
const isThisWeek = (d: string) => {
  const date = new Date(d);
  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - now.getDay());
  weekStart.setHours(0, 0, 0, 0);
  return date >= weekStart;
};
const isThisMonth = (d: string) => {
  const date = new Date(d);
  const now = new Date();
  return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
};
const isThisYear = (d: string) => {
  const date = new Date(d);
  return date.getFullYear() === new Date().getFullYear();
};

const Caixa = () => {
  const [, setForce] = useState(0);
  const [initialAmount, setInitialAmount] = useState('');
  const [historyFilter, setHistoryFilter] = useState('todos');
  const refresh = () => setForce(f => f + 1);

  const openReg = getOpenCashRegister();
  const allRegisters = getCashRegisters();
  const closedRegisters = allRegisters.filter(r => r.status === 'closed');

  const filteredRegisters = closedRegisters.filter(r => {
    if (historyFilter === 'dia') return isToday(r.openedAt);
    if (historyFilter === 'semana') return isThisWeek(r.openedAt);
    if (historyFilter === 'mes') return isThisMonth(r.openedAt);
    if (historyFilter === 'ano') return isThisYear(r.openedAt);
    return true;
  });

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

  const handleDeleteRegister = (id: string) => {
    deleteCashRegister(id);
    toast.success('Registro excluído com sucesso!');
    refresh();
  };

  // Aggregate totals for filtered registers
  const totalFiltered = filteredRegisters.reduce((acc, r) => ({
    sales: acc.sales + r.totalSales,
    dinheiro: acc.dinheiro + r.totalDinheiro,
    pix: acc.pix + r.totalPix,
    credito: acc.credito + r.totalCredito,
  }), { sales: 0, dinheiro: 0, pix: 0, credito: 0 });

  return (
    <div>
      <PageHeader title="Controle de Caixa" description="Abertura, fechamento e histórico completo" />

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
              <Button variant="outline" onClick={() => printBrandedSummary(openReg)} className="gap-2"><Printer className="h-4 w-4" /> Imprimir Resumo</Button>
            </div>
          </>
        )}
      </div>

      {/* History */}
      <div className="glass-card p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h2 className="font-semibold text-foreground flex items-center gap-2"><Clock className="h-4 w-4" /> Histórico de Caixas</h2>
          {filteredRegisters.length > 0 && (
            <div className="text-xs text-muted-foreground">
              Total no período: <span className="font-semibold text-foreground">{fmt(totalFiltered.sales)}</span>
              <span className="mx-1">•</span>
              💵 {fmt(totalFiltered.dinheiro)} <span className="mx-1">•</span>
              📱 {fmt(totalFiltered.pix)} <span className="mx-1">•</span>
              💳 {fmt(totalFiltered.credito)}
            </div>
          )}
        </div>

        <Tabs value={historyFilter} onValueChange={setHistoryFilter} className="mb-4">
          <TabsList className="w-full sm:w-auto">
            <TabsTrigger value="todos" className="gap-1.5"><CalendarRange className="h-3.5 w-3.5" /> Todos</TabsTrigger>
            <TabsTrigger value="dia" className="gap-1.5"><Calendar className="h-3.5 w-3.5" /> Hoje</TabsTrigger>
            <TabsTrigger value="semana" className="gap-1.5"><CalendarDays className="h-3.5 w-3.5" /> Semana</TabsTrigger>
            <TabsTrigger value="mes" className="gap-1.5"><CalendarDays className="h-3.5 w-3.5" /> Mês</TabsTrigger>
            <TabsTrigger value="ano" className="gap-1.5"><CalendarRange className="h-3.5 w-3.5" /> Ano</TabsTrigger>
          </TabsList>
        </Tabs>

        {filteredRegisters.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-8">
            {closedRegisters.length === 0 ? 'Nenhum caixa fechado ainda' : 'Nenhum registro neste período'}
          </p>
        )}

        <div className="space-y-3">
          <AnimatePresence>
            {filteredRegisters.map(r => (
              <motion.div
                key={r.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="p-4 rounded-lg bg-muted/50 border border-border"
              >
                <div className="flex justify-between items-center mb-2">
                  <span className="font-medium text-foreground text-sm">Caixa #{r.id.slice(0, 6)}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">{new Date(r.openedAt).toLocaleDateString('pt-BR')}</span>
                    {r.closedAt && (
                      <span className="text-xs text-muted-foreground">— {new Date(r.closedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-sm mb-2">
                  <div><span className="text-muted-foreground">Inicial: </span><span className="text-foreground font-medium">{fmt(r.initialAmount)}</span></div>
                  <div><span className="text-muted-foreground">Dinheiro: </span><span className="text-foreground font-medium">{fmt(r.totalDinheiro)}</span></div>
                  <div><span className="text-muted-foreground">PIX: </span><span className="text-foreground font-medium">{fmt(r.totalPix)}</span></div>
                  <div><span className="text-muted-foreground">Crédito: </span><span className="text-foreground font-medium">{fmt(r.totalCredito)}</span></div>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-border">
                  <span className="text-sm font-semibold text-foreground">Total: {fmt(r.totalSales)} | Saldo: {fmt(r.finalBalance)}</span>
                  <div className="flex items-center gap-1">
                    <Button size="sm" variant="ghost" onClick={() => printBrandedSummary(r)} className="gap-1.5">
                      <Printer className="h-3.5 w-3.5" /> Imprimir
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive hover:bg-destructive/10">
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Excluir registro do caixa?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Tem certeza que deseja excluir o Caixa #{r.id.slice(0, 6)}? Esta ação não pode ser desfeita.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDeleteRegister(r.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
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
      </div>
    </div>
  );
};

export default Caixa;
