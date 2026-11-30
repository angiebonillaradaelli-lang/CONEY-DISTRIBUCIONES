import { useMemo, useState } from 'react';
import {
  BellPlus,
  Download,
  Pencil,
  Search,
  Trash2,
} from 'lucide-react';
import {
  ChannelType,
  Promotion,
  PromotionStatus,
} from '../types/commercial';
import {
  TODAY_ISO,
  channelLabel,
  exportToCSV,
  getDaysRemaining,
  getPromotionStatus,
} from '../utils/formatters';

interface PromotionsViewProps {
  promotions: Promotion[];
  onCreatePromotion: () => void;
  onEditPromotion: (promo: Promotion) => void;
  onUpdatePromotion: (id: string, patch: Partial<Promotion>) => void;
  onDeletePromotion: (id: string) => void;
  onGenerateAlerts: (promotionId: string) => number;
}

export function PromotionsView({
  promotions,
  onCreatePromotion,
  onEditPromotion,
  onUpdatePromotion,
  onDeletePromotion,
  onGenerateAlerts,
}: PromotionsViewProps) {
  const [search, setSearch] = useState('');
  const [channelFilter, setChannelFilter] = useState<'todos' | ChannelType>(
    'todos'
  );
  const [statusFilter, setStatusFilter] = useState<'todas' | PromotionStatus>(
    'todas'
  );
  const [feedback, setFeedback] = useState<string | null>(null);

  const enriched = useMemo(() => {
    return promotions.map((p) => ({
      ...p,
      computedStatus: getPromotionStatus(p.startDate, p.endDate),
      daysLeft: getDaysRemaining(p.endDate),
    }));
  }, [promotions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enriched.filter((p) => {
      if (channelFilter !== 'todos' && p.channel !== channelFilter) return false;
      if (statusFilter !== 'todas' && p.computedStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
  }, [enriched, search, channelFilter, statusFilter]);

  const activeCount = enriched.filter(
    (p) => p.computedStatus === 'Activa'
  ).length;
  const expiringSoonCount = enriched.filter(
    (p) => p.computedStatus === 'Activa' && p.daysLeft <= 7
  ).length;

  const handleGenerate = (promo: Promotion) => {
    const created = onGenerateAlerts(promo.id);
    setFeedback(
      created > 0
        ? `Se generaron ${created} alertas WSP pendientes para "${promo.title}".`
        : `Los clientes de este canal ya tienen una alerta pendiente para "${promo.title}".`
    );
  };

  const handleExport = () => {
    exportToCSV(
      'coney_promociones_fechas.csv',
      [
        'Código',
        'Promoción',
        'Canal',
        'Descuento %',
        'Mín. Unidades',
        'Fecha Inicio',
        'Fecha Fin',
        'Estado Actual',
      ],
      filtered.map((p) => [
        p.code,
        p.title,
        channelLabel(p.channel),
        p.discountPct,
        p.minUnits,
        p.startDate,
        p.endDate,
        p.computedStatus,
      ])
    );
  };

  return (
    <div className="space-y-6">
      {/* Compact Summary */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">
            Promociones Vigentes Hoy
          </p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
            {activeCount}{' '}
            <span className="text-sm font-normal text-slate-400">
              / {promotions.length}
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            Referencia: {TODAY_ISO}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">
            Por Vencer en 7 días o menos
          </p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-amber-700 tabular-nums">
            {expiringSoonCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Ideales para enviar recordatorio por WhatsApp
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">
            Fechas Editables en Línea
          </p>
          <p className="mt-1.5 text-sm font-medium text-slate-900">
            Modifica Inicio, Fin o % directamente en la tabla
          </p>
          <p className="mt-1 text-xs text-slate-500">
            El estado se recalcula automáticamente
          </p>
        </div>
      </section>

      {/* Toolbar */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por código o nombre de promoción..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500 focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
              role="group"
              aria-label="Filtrar promociones por canal"
            >
              {(
                [
                  { id: 'todos', label: 'Todos' },
                  { id: 'mayorista', label: 'Mayorista' },
                  { id: 'minorista', label: 'Minorista' },
                  { id: 'ambos', label: 'Mixto' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setChannelFilter(opt.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    channelFilter === opt.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <select
              aria-label="Filtrar por estado de vigencia"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'todas' | PromotionStatus)
              }
              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-orange-500"
            >
              <option value="todas">Todas las vigencias</option>
              <option value="Activa">Activa</option>
              <option value="Programada">Programada</option>
              <option value="Vencida">Vencida</option>
            </select>

            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Exportar CSV</span>
            </button>
          </div>
        </div>

        {feedback && (
          <div className="px-4 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-4 text-xs text-emerald-800">
            <span>{feedback}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="font-medium underline hover:no-underline"
            >
              Cerrar
            </button>
          </div>
        )}
      </section>

      {/* Editable Promotions Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-sm font-medium text-slate-900">
              No hay promociones registradas con estos filtros
            </p>
            <button
              type="button"
              onClick={onCreatePromotion}
              className="inline-flex items-center px-4 py-2 rounded-lg bg-orange-600 text-white text-xs font-medium hover:bg-orange-700"
            >
              Crear promoción
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Código y Promoción</th>
                  <th className="py-3 px-4">Canal</th>
                  <th className="py-3 px-4">Descuento (%)</th>
                  <th className="py-3 px-4">Fecha Inicio (Editable)</th>
                  <th className="py-3 px-4">Fecha Fin (Editable)</th>
                  <th className="py-3 px-4">Estado / Vigencia</th>
                  <th className="py-3 px-4 text-right">Alerta WSP y Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((promo) => {
                  const statusColor =
                    promo.computedStatus === 'Activa'
                      ? 'text-emerald-700'
                      : promo.computedStatus === 'Programada'
                        ? 'text-amber-700'
                        : 'text-rose-600';

                  return (
                    <tr
                      key={promo.id}
                      className="hover:bg-slate-50/70 transition-colors align-middle"
                    >
                      <td className="py-3.5 px-4 max-w-xs">
                        <p className="font-mono text-xs font-semibold text-orange-700">
                          {promo.code}
                        </p>
                        <p className="font-semibold text-slate-900 mt-0.5">
                          {promo.title}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                          Mín. {promo.minUnits} unid. · {promo.description}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`text-xs font-medium ${
                            promo.channel === 'mayorista'
                              ? 'text-violet-700'
                              : promo.channel === 'minorista'
                                ? 'text-orange-700'
                                : 'text-slate-800'
                          }`}
                        >
                          {channelLabel(promo.channel)}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <input
                            type="number"
                            min="1"
                            max="90"
                            aria-label={`Porcentaje descuento de ${promo.title}`}
                            value={promo.discountPct}
                            onChange={(e) =>
                              onUpdatePromotion(promo.id, {
                                discountPct: Math.max(
                                  1,
                                  Math.min(90, Number(e.target.value) || 1)
                                ),
                              })
                            }
                            className="w-16 px-2 py-1.5 text-xs font-mono font-semibold text-right bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-orange-500 focus:bg-white tabular-nums"
                          />
                          <span className="text-xs font-mono text-slate-500">%</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <input
                          type="date"
                          aria-label={`Fecha inicio de ${promo.title}`}
                          value={promo.startDate}
                          onChange={(e) =>
                            onUpdatePromotion(promo.id, {
                              startDate: e.target.value,
                            })
                          }
                          className="px-2.5 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white"
                        />
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <input
                          type="date"
                          aria-label={`Fecha fin de ${promo.title}`}
                          value={promo.endDate}
                          onChange={(e) =>
                            onUpdatePromotion(promo.id, {
                              endDate: e.target.value,
                            })
                          }
                          className="px-2.5 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white"
                        />
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <p className={`text-xs font-semibold ${statusColor}`}>
                          {promo.computedStatus}
                        </p>
                        <p className="font-mono text-xs text-slate-500 tabular-nums mt-0.5">
                          {promo.computedStatus === 'Activa'
                            ? promo.daysLeft === 0
                              ? 'Vence hoy'
                              : `Quedan ${promo.daysLeft} días`
                            : promo.computedStatus === 'Programada'
                              ? 'Próxima'
                              : 'Expirada'}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleGenerate(promo)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-medium hover:bg-emerald-100 transition-colors"
                            title="Crear alertas WhatsApp para los clientes de este canal"
                          >
                            <BellPlus className="h-3.5 w-3.5" />
                            <span>Generar Alertas WSP</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditPromotion(promo)}
                            title="Editar detalles"
                            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeletePromotion(promo.id)}
                            title="Eliminar promoción"
                            className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
