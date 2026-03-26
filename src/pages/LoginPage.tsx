import { useState } from 'react';
import { motion } from 'framer-motion';
import { Lock, User, HelpCircle, ArrowLeft } from 'lucide-react';
import { login, getCredentials, recoverAccess } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import logoImg from '@/assets/logo-jackcell.png';

interface LoginPageProps {
  onLogin: () => void;
}

const LoginPage = ({ onLogin }: LoginPageProps) => {
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [error, setError] = useState('');
  const [showRecovery, setShowRecovery] = useState(false);
  const [answer, setAnswer] = useState('');
  const [recoveredPass, setRecoveredPass] = useState<string | null>(null);

  const creds = getCredentials();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (login(user, pass)) {
      onLogin();
    } else {
      setError('Usuário ou senha inválidos');
    }
  };

  const handleRecover = () => {
    const result = recoverAccess(answer);
    if (result) {
      setRecoveredPass(result);
      setError('');
    } else {
      setError('Resposta incorreta');
      setRecoveredPass(null);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="glass-card p-8 glow-green">
          <div className="flex justify-center mb-6">
            <img src={logoImg} alt="Jack Cell" className="h-20 object-contain rounded-lg" />
          </div>
          <h1 className="text-2xl font-bold text-center mb-1 text-foreground">Jack Cell</h1>
          <p className="text-center text-muted-foreground text-sm mb-8">Tecnologia e Inovação</p>

          {showRecovery ? (
            <div className="space-y-4">
              <button onClick={() => { setShowRecovery(false); setError(''); setRecoveredPass(null); }} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
                <ArrowLeft className="h-4 w-4" /> Voltar ao login
              </button>
              <p className="text-sm text-foreground font-medium">{creds.securityQuestion}</p>
              <Input placeholder="Sua resposta" value={answer} onChange={e => { setAnswer(e.target.value); setError(''); }} />
              {error && <p className="text-destructive text-sm text-center">{error}</p>}
              {recoveredPass && (
                <div className="p-3 rounded-lg bg-primary/10 border border-primary/20">
                  <p className="text-sm text-foreground">Sua senha é: <strong>{recoveredPass}</strong></p>
                </div>
              )}
              <Button onClick={handleRecover} className="w-full">Recuperar Senha</Button>
            </div>
          ) : (
            <>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Usuário"
                    value={user}
                    onChange={e => { setUser(e.target.value); setError(''); }}
                    className="pl-10"
                  />
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="password"
                    placeholder="Senha"
                    value={pass}
                    onChange={e => { setPass(e.target.value); setError(''); }}
                    className="pl-10"
                  />
                </div>
                {error && <p className="text-destructive text-sm text-center">{error}</p>}
                <Button type="submit" className="w-full">Entrar</Button>
              </form>
              <button onClick={() => setShowRecovery(true)} className="flex items-center justify-center gap-1 text-xs text-muted-foreground hover:text-foreground mt-4 w-full">
                <HelpCircle className="h-3.5 w-3.5" /> Esqueci minha senha
              </button>
              <p className="text-xs text-muted-foreground text-center mt-4">Usuário: admin | Senha: admin</p>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default LoginPage;
