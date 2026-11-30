import { Menu, Plus } from 'lucide-react';
import { ActiveTab } from '../types/commercial';

interface TopBarProps {
  activeTab: ActiveTab;
  onOpenMobileMenu: () => void;
  onPrimaryAction: () => void;
}

const TAB_META: Record<
  ActiveTab,
  { breadcrumb: string; actionLabel: string }
> = {
  inicio: {
    breadcrumb: 'Panel Principal · Registro de Clientes',
    actionLabel: 'Ir a Cartera',
  },
  dashboard: {
    breadcrumb: 'Dashboard Comercial',
    actionLabel: 'Nuevo Cliente',
  },
  clientes: {
    breadcrumb: 'Cartera de Clientes',
    actionLabel: 'Nuevo Cliente',
  },
  seguimiento: {
    breadcrumb: 'Seguimiento de Clientes',
    actionLabel: 'Nuevo Seguimiento',
  },
  promociones: {
    breadcrumb: 'Promociones con Fechas Editables',
    actionLabel: 'Nueva Promoción',
  },
  alertas: {
    breadcrumb: 'Alertas WhatsApp (WSP)',
    actionLabel: 'Nueva Alerta WSP',
  },
};

export function TopBar({
  activeTab,
  onOpenMobileMenu,
  onPrimaryAction,
}: TopBarProps) {
  const meta = TAB_META[activeTab];

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Abrir navegación"
          className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-orange-600"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="hidden sm:inline text-slate-400 whitespace-nowrap">
            Jugueterías Coney
          </span>
          <span className="hidden sm:inline text-slate-300" aria-hidden="true">
            /
          </span>
          <h1 className="font-display font-semibold text-slate-900 truncate">
            {meta.breadcrumb}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onPrimaryAction}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-orange-600 text-white text-sm font-medium hover:bg-orange-700 active:bg-orange-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
        >
          <Plus className="h-4 w-4 shrink-0" />
          <span>{meta.actionLabel}</span>
        </button>
      </div>
    </header>
  );
}
