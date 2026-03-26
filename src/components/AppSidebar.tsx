import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, ShoppingCart, Package, DollarSign, Users, FileText,
  ChevronLeft, ChevronRight, LogOut, Sun, Moon, Vault, Settings,
} from 'lucide-react';
import { logout } from '@/lib/store';
import logoImg from '@/assets/logo-jackcell.png';

const navItems = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard },
  { label: 'PDV', path: '/pdv', icon: ShoppingCart },
  { label: 'Caixa', path: '/caixa', icon: Vault },
  { label: 'Estoque', path: '/estoque', icon: Package },
  { label: 'Financeiro', path: '/financeiro', icon: DollarSign },
  { label: 'Clientes', path: '/clientes', icon: Users },
  { label: 'Relatórios', path: '/relatorios', icon: FileText },
  { label: 'Configurações', path: '/configuracoes', icon: Settings },
];

interface AppSidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  dark: boolean;
  onToggleTheme: () => void;
  onLogout: () => void;
}

const AppSidebar = ({ collapsed, onToggle, dark, onToggleTheme, onLogout }: AppSidebarProps) => {
  const location = useLocation();

  const handleLogout = () => {
    logout();
    onLogout();
  };

  return (
    <motion.aside
      animate={{ width: collapsed ? 72 : 260 }}
      transition={{ duration: 0.2 }}
      className="h-screen sticky top-0 flex flex-col border-r border-sidebar-border bg-sidebar z-30"
    >
      <div className="flex items-center gap-3 p-4 border-b border-sidebar-border min-h-[68px]">
        <img src={logoImg} alt="Jack Cell" className="h-9 w-9 rounded-md object-cover flex-shrink-0" />
        {!collapsed && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="overflow-hidden">
            <p className="font-bold text-sm text-foreground leading-tight">Jack Cell</p>
            <p className="text-[10px] text-muted-foreground">Tecnologia e Inovação</p>
          </motion.div>
        )}
      </div>

      <nav className="flex-1 py-3 px-2 space-y-1 overflow-y-auto">
        {navItems.map(item => {
          const active = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group
                ${active
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                }`}
            >
              <item.icon className="h-5 w-5 flex-shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="p-2 border-t border-sidebar-border space-y-1">
        <button onClick={onToggleTheme} className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-sidebar-foreground hover:bg-sidebar-accent w-full transition-colors">
          {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          {!collapsed && <span>{dark ? 'Modo Claro' : 'Modo Escuro'}</span>}
        </button>
        <button onClick={handleLogout} className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-destructive hover:bg-destructive/10 w-full transition-colors">
          <LogOut className="h-5 w-5" />
          {!collapsed && <span>Sair</span>}
        </button>
        <button onClick={onToggle} className="flex items-center justify-center w-full py-2 text-muted-foreground hover:text-foreground transition-colors">
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>
    </motion.aside>
  );
};

export default AppSidebar;
