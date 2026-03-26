import { useState } from 'react';
import { Plus, Search, Pencil, Trash2, X, Save, User } from 'lucide-react';
import { getClients, addClient, updateClient, deleteClient, getSales, Client } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import PageHeader from '@/components/PageHeader';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const Clientes = () => {
  const [clients, setClients] = useState(getClients);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const sales = getSales();

  const refresh = () => setClients(getClients());

  const filtered = clients.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) || c.phone.includes(search) || c.email.toLowerCase().includes(search.toLowerCase())
  );

  const handleSave = () => {
    if (!name.trim()) { toast.error('Nome obrigatório'); return; }
    if (editing) {
      updateClient(editing.id, { name, phone, email });
      toast.success('Cliente atualizado');
    } else {
      addClient({ name, phone, email });
      toast.success('Cliente cadastrado');
    }
    setName(''); setPhone(''); setEmail(''); setShowForm(false); setEditing(null); refresh();
  };

  const handleEdit = (c: Client) => {
    setEditing(c); setName(c.name); setPhone(c.phone); setEmail(c.email); setShowForm(true);
  };

  const confirmDelete = () => {
    if (deleteId) { deleteClient(deleteId); setDeleteId(null); toast.success('Excluído'); refresh(); }
  };

  return (
    <div>
      <PageHeader
        title="Clientes"
        description="Gerencie sua base de clientes"
        action={<Button onClick={() => { setEditing(null); setName(''); setPhone(''); setEmail(''); setShowForm(true); }}><Plus className="h-4 w-4 mr-2" /> Novo Cliente</Button>}
      />

      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="glass-card p-5 mb-4 overflow-hidden">
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-semibold text-foreground">{editing ? 'Editar Cliente' : 'Novo Cliente'}</h2>
              <button onClick={() => { setShowForm(false); setEditing(null); }} className="text-muted-foreground hover:text-foreground"><X className="h-5 w-5" /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <div><label className="text-xs font-medium text-muted-foreground">Nome *</label><Input value={name} onChange={e => setName(e.target.value)} /></div>
              <div><label className="text-xs font-medium text-muted-foreground">Telefone</label><Input value={phone} onChange={e => setPhone(e.target.value)} /></div>
              <div><label className="text-xs font-medium text-muted-foreground">Email</label><Input value={email} onChange={e => setEmail(e.target.value)} /></div>
            </div>
            <div className="flex justify-end mt-4"><Button onClick={handleSave}><Save className="h-4 w-4 mr-2" /> Salvar</Button></div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="glass-card p-5">
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Buscar cliente..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.length === 0 && <p className="text-sm text-muted-foreground col-span-3 text-center py-8">Nenhum cliente encontrado</p>}
          {filtered.map(c => {
            const clientSales = sales.filter(s => s.clientId === c.id);
            return (
              <div key={c.id} className="p-4 rounded-lg border border-border bg-card hover:shadow-sm transition-all">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 rounded-full bg-primary/10"><User className="h-5 w-5 text-primary" /></div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground truncate">{c.name}</p>
                    <p className="text-xs text-muted-foreground">{c.phone || c.email || '—'}</p>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mb-3">{clientSales.length} compras</p>
                <div className="flex gap-1">
                  <button onClick={() => handleEdit(c)} className="p-1.5 rounded hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => setDeleteId(c.id)} className="p-1.5 rounded hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Confirmar exclusão</AlertDialogTitle><AlertDialogDescription>Excluir este cliente?</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={confirmDelete}>Excluir</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Clientes;
