import {
  BellRing,
  Check,
  Copy,
  Home,
  LayoutDashboard,
  LogOut,
  PhoneForwarded,
  RotateCcw,
  Tags,
  Users,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { CONEY_LOGO_PATH } from '../data/initialData';
import { ActiveTab } from '../types/commercial';

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  counts: {
    clients: number;
    followUps: number;
    promotions: number;
    pendingAlerts: number;
  };
  onResetDemo: () => void;
  userEmail?: string | null;
  onSignOut?: () => void;
}

const NAV_ITEMS: {
  id: ActiveTab;
  label: string;
  icon: typeof Users;
  countKey?: keyof SidebarProps['counts'];
}[] = [
  {
    id: 'inicio',
    label: 'Inicio · Registro',
    icon: Home,
  },
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
  },
  {
    id: 'clientes',
    label: 'Cartera de Clientes',
    icon: Users,
    countKey: 'clients',
  },
  {
    id: 'seguimiento',
    label: 'Seguimiento Clientes',
    icon: PhoneForwarded,
    countKey: 'followUps',
  },
  {
    id: 'promociones',
    label: 'Promociones',
    icon: Tags,
    countKey: 'promotions',
  },
  {
    id: 'alertas',
    label: 'Alertas WSP',
    icon: BellRing,
    countKey: 'pendingAlerts',
  },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  mobileOpen,
  onCloseMobile,
  counts,
  onResetDemo,
  userEmail,
  onSignOut,
}: SidebarProps) {
  const [copiedUrl, setCopiedUrl] = useState(false);

  const handleCopyAccessUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const sidebarBody = (
    <div className="flex h-full flex-col justify-between bg-white border-r border-slate-200 px-4 py-5">
      <div>
        <div className="flex items-center justify-between mb-6 px-1">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-14 w-14 shrink-0 rounded-xl border border-slate-200 bg-white p-1 overflow-hidden flex items-center justify-center">
              <img
                src={CONEY_LOGO_PATH}
                alt="Logo Jugueterías Coney - 11 años en Chiclayo"
                referrerPolicy="no-referrer"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <p className="font-display text-base font-bold text-slate-900 truncate">
                Jugueterías Coney
              </p>
              <p className="text-xs text-slate-500 truncate">
                Chiclayo · Mayor y Menor
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Cerrar menú"
            className="lg:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-orange-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Navegación principal" className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const count = item.countKey ? counts[item.countKey] : undefined;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-orange-600 ${
                  isActive
                    ? 'bg-orange-50 text-orange-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-orange-600' : 'text-slate-400'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof count === 'number' && (
                  <span
                    className={`font-mono text-xs tabular-nums shrink-0 ${
                      isActive ? 'text-orange-700 font-semibold' : 'text-slate-400'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t border-slate-100 space-y-2.5 px-1">
        {userEmail && (
          <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2">
            <p className="text-[11px] text-slate-400">Sesión activa</p>
            <p className="text-xs font-medium text-slate-700 truncate">
              {userEmail}
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={handleCopyAccessUrl}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-slate-200 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-orange-600"
        >
          {copiedUrl ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              <span>Enlace copiado</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <span>Copiar enlace de acceso</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onResetDemo}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-slate-200 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-orange-600"
        >
          <RotateCcw className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          <span>Restaurar datos base</span>
        </button>

        {onSignOut && (
          <button
            type="button"
            onClick={onSignOut}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-rose-700 hover:bg-rose-50 border border-rose-200 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-orange-600"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            <span>Cerrar sesión</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {sidebarBody}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full">
            {sidebarBody}
          </div>
        </div>
      )}
    </>
  );
}
