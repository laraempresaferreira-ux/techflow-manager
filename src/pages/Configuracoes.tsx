import { useState } from 'react';
import { Save, Shield, Key } from 'lucide-react';
import { getCredentials, changeCredentials, updateSecurityQuestion } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import PageHeader from '@/components/PageHeader';
import { toast } from 'sonner';

const Configuracoes = () => {
  const creds = getCredentials();
  const [currentPass, setCurrentPass] = useState('');
  const [newUser, setNewUser] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [secQuestion, setSecQuestion] = useState(creds.securityQuestion);
  const [secAnswer, setSecAnswer] = useState('');

  const handleChangeCredentials = () => {
    if (!currentPass) { toast.error('Informe a senha atual'); return; }
    if (newPass && newPass !== confirmPass) { toast.error('As senhas não coincidem'); return; }
    if (!newUser && !newPass) { toast.error('Informe novo usuário ou nova senha'); return; }
    const ok = changeCredentials(currentPass, newUser, newPass);
    if (ok) {
      toast.success('Credenciais atualizadas!');
      setCurrentPass(''); setNewUser(''); setNewPass(''); setConfirmPass('');
    } else {
      toast.error('Senha atual incorreta');
    }
  };

  const handleUpdateSecurity = () => {
    if (!secQuestion.trim() || !secAnswer.trim()) { toast.error('Preencha a pergunta e a resposta'); return; }
    updateSecurityQuestion(secQuestion, secAnswer);
    toast.success('Pergunta de segurança atualizada!');
    setSecAnswer('');
  };

  return (
    <div>
      <PageHeader title="Configurações" description="Gerenciar credenciais e segurança" />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-6">
          <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2"><Key className="h-4 w-4" /> Alterar Credenciais</h2>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Senha Atual *</label>
              <Input type="password" value={currentPass} onChange={e => setCurrentPass(e.target.value)} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Novo Usuário</label>
              <Input value={newUser} onChange={e => setNewUser(e.target.value)} placeholder={creds.username} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Nova Senha</label>
              <Input type="password" value={newPass} onChange={e => setNewPass(e.target.value)} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Confirmar Nova Senha</label>
              <Input type="password" value={confirmPass} onChange={e => setConfirmPass(e.target.value)} />
            </div>
            <Button onClick={handleChangeCredentials} className="w-full gap-2"><Save className="h-4 w-4" /> Salvar Alterações</Button>
          </div>
        </div>

        <div className="glass-card p-6">
          <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2"><Shield className="h-4 w-4" /> Pergunta de Segurança</h2>
          <p className="text-sm text-muted-foreground mb-4">Usada para recuperar o acesso caso esqueça a senha.</p>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Pergunta</label>
              <Input value={secQuestion} onChange={e => setSecQuestion(e.target.value)} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Resposta</label>
              <Input value={secAnswer} onChange={e => setSecAnswer(e.target.value)} />
            </div>
            <Button onClick={handleUpdateSecurity} variant="outline" className="w-full gap-2"><Save className="h-4 w-4" /> Atualizar Pergunta</Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Configuracoes;
