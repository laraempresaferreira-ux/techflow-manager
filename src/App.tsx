import { useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster as Sonner } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { isAuthenticated } from '@/lib/store';
import { useTheme } from '@/hooks/useTheme';
import AppSidebar from '@/components/AppSidebar';
import LoginPage from '@/pages/LoginPage';
import Dashboard from '@/pages/Dashboard';
import PDV from '@/pages/PDV';
import Caixa from '@/pages/Caixa';
import Estoque from '@/pages/Estoque';
import Financeiro from '@/pages/Financeiro';
import Clientes from '@/pages/Clientes';
import Relatorios from '@/pages/Relatorios';
import Configuracoes from '@/pages/Configuracoes';
import NotFound from '@/pages/NotFound';

const queryClient = new QueryClient();

const AppLayout = () => {
  const [collapsed, setCollapsed] = useState(false);
  const { dark, toggle } = useTheme();
  const [, setForce] = useState(0);

  const handleLogout = () => setForce(f => f + 1);

  if (!isAuthenticated()) {
    return <LoginPage onLogin={() => setForce(f => f + 1)} />;
  }

  return (
    <div className="flex min-h-screen w-full bg-background">
      <AppSidebar collapsed={collapsed} onToggle={() => setCollapsed(c => !c)} dark={dark} onToggleTheme={toggle} onLogout={handleLogout} />
      <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-auto">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/pdv" element={<PDV />} />
          <Route path="/caixa" element={<Caixa />} />
          <Route path="/estoque" element={<Estoque />} />
          <Route path="/financeiro" element={<Financeiro />} />
          <Route path="/clientes" element={<Clientes />} />
          <Route path="/relatorios" element={<Relatorios />} />
          <Route path="/configuracoes" element={<Configuracoes />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </div>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Sonner />
      <BrowserRouter>
        <AppLayout />
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
