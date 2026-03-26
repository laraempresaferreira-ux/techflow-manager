import { useState } from 'react';
import { Plus, Search, Pencil, Trash2, X, Save } from 'lucide-react';
import { getProducts, addProduct, updateProduct, deleteProduct, Product } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import PageHeader from '@/components/PageHeader';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const emptyForm = { name: '', price: 0, cost: 0, quantity: 0, category: '', barcode: '', lowStockThreshold: 5 };

const Estoque = () => {
  const [products, setProducts] = useState(getProducts);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const refresh = () => setProducts(getProducts());

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) || p.barcode.includes(search) || p.category.toLowerCase().includes(search.toLowerCase())
  );

  const handleSave = () => {
    if (!form.name.trim()) { toast.error('Nome obrigatório'); return; }
    if (editing) {
      updateProduct(editing.id, form);
      toast.success('Produto atualizado');
    } else {
      addProduct(form);
      toast.success('Produto cadastrado');
    }
    setForm(emptyForm); setShowForm(false); setEditing(null); refresh();
  };

  const handleEdit = (p: Product) => {
    setEditing(p);
    setForm({ name: p.name, price: p.price, cost: p.cost, quantity: p.quantity, category: p.category, barcode: p.barcode, lowStockThreshold: p.lowStockThreshold });
    setShowForm(true);
  };

  const confirmDelete = () => {
    if (deleteId) { deleteProduct(deleteId); toast.success('Produto excluído'); setDeleteId(null); refresh(); }
  };

  const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  return (
    <div>
      <PageHeader
        title="Controle de Estoque"
        description="Gerencie seus produtos"
        action={<Button onClick={() => { setForm(emptyForm); setEditing(null); setShowForm(true); }}><Plus className="h-4 w-4 mr-2" /> Novo Produto</Button>}
      />

      {/* Form */}
      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="glass-card p-5 mb-4 overflow-hidden">
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-semibold text-foreground">{editing ? 'Editar Produto' : 'Novo Produto'}</h2>
              <button onClick={() => { setShowForm(false); setEditing(null); }} className="text-muted-foreground hover:text-foreground"><X className="h-5 w-5" /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div><label className="text-xs font-medium text-muted-foreground">Nome *</label><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
              <div><label className="text-xs font-medium text-muted-foreground">Preço de Venda</label><Input type="number" value={form.price || ''} onChange={e => setForm({ ...form, price: parseFloat(e.target.value) || 0 })} /></div>
              <div><label className="text-xs font-medium text-muted-foreground">Custo</label><Input type="number" value={form.cost || ''} onChange={e => setForm({ ...form, cost: parseFloat(e.target.value) || 0 })} /></div>
              <div><label className="text-xs font-medium text-muted-foreground">Quantidade</label><Input type="number" value={form.quantity || ''} onChange={e => setForm({ ...form, quantity: parseInt(e.target.value) || 0 })} /></div>
              <div><label className="text-xs font-medium text-muted-foreground">Categoria</label><Input value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} /></div>
              <div><label className="text-xs font-medium text-muted-foreground">Código de Barras</label><Input value={form.barcode} onChange={e => setForm({ ...form, barcode: e.target.value })} /></div>
              <div><label className="text-xs font-medium text-muted-foreground">Alerta Estoque Baixo</label><Input type="number" value={form.lowStockThreshold || ''} onChange={e => setForm({ ...form, lowStockThreshold: parseInt(e.target.value) || 0 })} /></div>
            </div>
            <div className="flex justify-end mt-4">
              <Button onClick={handleSave}><Save className="h-4 w-4 mr-2" /> Salvar</Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search */}
      <div className="glass-card p-5">
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Buscar por nome, categoria ou código..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-3 px-2 text-muted-foreground font-medium">Nome</th>
                <th className="text-left py-3 px-2 text-muted-foreground font-medium hidden sm:table-cell">Categoria</th>
                <th className="text-right py-3 px-2 text-muted-foreground font-medium">Preço</th>
                <th className="text-right py-3 px-2 text-muted-foreground font-medium hidden md:table-cell">Custo</th>
                <th className="text-right py-3 px-2 text-muted-foreground font-medium">Qtd</th>
                <th className="text-right py-3 px-2 text-muted-foreground font-medium">Ações</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={6} className="py-8 text-center text-muted-foreground">Nenhum produto encontrado</td></tr>
              )}
              {filtered.map(p => (
                <tr key={p.id} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                  <td className="py-3 px-2 font-medium text-foreground">{p.name}</td>
                  <td className="py-3 px-2 text-muted-foreground hidden sm:table-cell">{p.category || '—'}</td>
                  <td className="py-3 px-2 text-right text-foreground">{fmt(p.price)}</td>
                  <td className="py-3 px-2 text-right text-muted-foreground hidden md:table-cell">{fmt(p.cost)}</td>
                  <td className="py-3 px-2 text-right">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${p.quantity <= p.lowStockThreshold ? 'bg-warning/10 text-warning' : 'bg-primary/10 text-primary'}`}>
                      {p.quantity}
                    </span>
                  </td>
                  <td className="py-3 px-2 text-right">
                    <div className="flex justify-end gap-1">
                      <button onClick={() => handleEdit(p)} className="p-1.5 rounded hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"><Pencil className="h-4 w-4" /></button>
                      <button onClick={() => setDeleteId(p.id)} className="p-1.5 rounded hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
            <AlertDialogDescription>Tem certeza que deseja excluir este produto? Esta ação não pode ser desfeita.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Estoque;
