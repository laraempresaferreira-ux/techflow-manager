import { useState } from 'react';
import { Plus, Search, Trash2, ArrowUpCircle, ArrowDownCircle } from 'lucide-react';
import { getFinancialEntries, addFinancialEntry, deleteFinancialEntry } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import PageHeader from '@/components/PageHeader';
import StatCard from '@/components/StatCard';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const Financeiro = () => {
  const [entries, setEntries] = useState(getFinancialEntries);
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [formType, setFormType] = useState<'income' | 'expense'>('expense');
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const refresh = () => setEntries(getFinancialEntries());

  const filtered = entries.filter(e => {
    const matchSearch = e.description.toLowerCase().includes(search.toLowerCase()) || e.category.toLowerCase().includes(search.toLowerCase());
    const matchDate = dateFilter ? e.createdAt.slice(0, 10) === dateFilter : true;
    return matchSearch && matchDate;
  });

  const totalIncome = entries.filter(e => e.type === 'income').reduce((s, e) => s + e.amount, 0);
  const totalExpense = entries.filter(e => e.type === 'expense').reduce((s, e) => s + e.amount, 0);
  const balance = totalIncome - totalExpense;
  const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const handleAdd = () => {
    if (!desc.trim() || !amount) { toast.error('Preencha todos os campos'); return; }
    addFinancialEntry({ type: formType, description: desc, amount: parseFloat(amount), category });
    setDesc(''); setAmount(''); setCategory(''); setShowForm(false);
    toast.success('Lançamento registrado'); refresh();
  };

  const confirmDelete = () => {
    if (deleteId) { deleteFinancialEntry(deleteId); setDeleteId(null); toast.success('Excluído'); refresh(); }
  };

  return (
    <div>
      <PageHeader
        title="Financeiro"
        description="Controle de receitas e despesas"
        action={<Button onClick={() => setShowForm(!showForm)}><Plus className="h-4 w-4 mr-2" /> Novo Lançamento</Button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatCard title="Total Entradas" value={fmt(totalIncome)} icon={ArrowUpCircle} trendUp />
        <StatCard title="Total Saídas" value={fmt(totalExpense)} icon={ArrowDownCircle} />
        <StatCard title="Saldo Atual" value={fmt(balance)} icon={ArrowUpCircle} trendUp={balance >= 0} trend={balance >= 0 ? 'Positivo' : 'Negativo'} />
      </div>

      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="glass-card p-5 mb-4 overflow-hidden">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
              <div>
                <label className="text-xs font-medium text-muted-foreground">Tipo</label>
                <div className="flex gap-2 mt-1">
                  <Button size="sm" variant={formType === 'income' ? 'default' : 'outline'} onClick={() => setFormType('income')}>Entrada</Button>
                  <Button size="sm" variant={formType === 'expense' ? 'default' : 'outline'} onClick={() => setFormType('expense')}>Saída</Button>
                </div>
              </div>
              <div><label className="text-xs font-medium text-muted-foreground">Descrição</label><Input value={desc} onChange={e => setDesc(e.target.value)} /></div>
              <div><label className="text-xs font-medium text-muted-foreground">Valor (R$)</label><Input type="number" value={amount} onChange={e => setAmount(e.target.value)} /></div>
              <div><label className="text-xs font-medium text-muted-foreground">Categoria</label><Input value={category} onChange={e => setCategory(e.target.value)} /></div>
              <Button onClick={handleAdd}>Salvar</Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="glass-card p-5">
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Buscar..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
          </div>
          <Input type="date" value={dateFilter} onChange={e => setDateFilter(e.target.value)} className="sm:w-48" />
        </div>

        <div className="space-y-2">
          {filtered.length === 0 && <p className="text-center text-muted-foreground text-sm py-8">Nenhum lançamento encontrado</p>}
          {filtered.map(e => (
            <div key={e.id} className="flex items-center gap-4 p-3 rounded-lg hover:bg-muted/30 transition-colors border-b border-border/50">
              <div className={`p-2 rounded-lg ${e.type === 'income' ? 'bg-primary/10 text-primary' : 'bg-destructive/10 text-destructive'}`}>
                {e.type === 'income' ? <ArrowUpCircle className="h-4 w-4" /> : <ArrowDownCircle className="h-4 w-4" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{e.description}</p>
                <p className="text-xs text-muted-foreground">{e.category} · {new Date(e.createdAt).toLocaleDateString('pt-BR')}</p>
              </div>
              <span className={`text-sm font-semibold ${e.type === 'income' ? 'text-primary' : 'text-destructive'}`}>
                {e.type === 'income' ? '+' : '-'}{fmt(e.amount)}
              </span>
              <button onClick={() => setDeleteId(e.id)} className="p-1.5 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Confirmar exclusão</AlertDialogTitle><AlertDialogDescription>Excluir este lançamento?</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={confirmDelete}>Excluir</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Financeiro;
