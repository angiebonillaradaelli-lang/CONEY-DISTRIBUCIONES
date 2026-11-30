import { useMemo, useState } from 'react';
import { ArrowRight, Clock, MessageCircle } from 'lucide-react';
import {
  ActiveTab,
  Client,
  ClientFollowUp,
  FollowUpStage,
  Promotion,
  WhatsAppAlert,
} from '../types/commercial';
import {
  TODAY_ISO,
  channelLabel,
  formatPEN,
  formatShortDate,
  getDaysRemaining,
  getPromotionStatus,
  normalizePeruPhone,
} from '../utils/formatters';

interface DashboardViewProps {
  clients: Client[];
  followUps: ClientFollowUp[];
  promotions: Promotion[];
  alerts: WhatsAppAlert[];
  onNavigate: (tab: ActiveTab) => void;
}

const STAGES: FollowUpStage[] = [
  'Por Contactar',
  'Contactado',
  'Cotización Enviada',
  'En Negociación',
  'Pedido Cerrado',
];

export function DashboardView({
  clients,
  followUps,
  promotions,
  alerts,
  onNavigate,
}: DashboardViewProps) {
  const [channelFilter, setChannelFilter] = useState<
    'todos' | 'mayorista' | 'minorista'
  >('todos');

  const filteredClients = useMemo(
    () =>
      clients.filter((c) =>
        channelFilter === 'todos' ? true : c.channel === channelFilter
      ),
    [clients, channelFilter]
  );

  const clientIdsSet = useMemo(
    () => new Set(filteredClients.map((c) => c.id)),
    [filteredClients]
  );

  const filteredFollowUps = useMemo(
    () => followUps.filter((f) => clientIdsSet.has(f.clientId)),
    [followUps, clientIdsSet]
  );

  const filteredPromotions = useMemo(
    () =>
      promotions.filter(
        (p) =>
          channelFilter === 'todos' ||
          p.channel === channelFilter ||
          p.channel === 'ambos'
      ),
    [promotions, channelFilter]
  );

  const filteredAlerts = useMemo(
    () => alerts.filter((a) => clientIdsSet.has(a.clientId)),
    [alerts, clientIdsSet]
  );

  // KPI Metrics
  const totalSales = filteredClients.reduce(
    (sum, c) => sum + c.totalPurchasedPEN,
    0
  );
  const wholesaleSales = clients
    .filter((c) => c.channel === 'mayorista')
    .reduce((sum, c) => sum + c.totalPurchasedPEN, 0);
  const retailSales = clients
    .filter((c) => c.channel === 'minorista')
    .reduce((sum, c) => sum + c.totalPurchasedPEN, 0);
  const combinedSales = Math.max(wholesaleSales + retailSales, 1);
  const wholesalePct = Math.round((wholesaleSales / combinedSales) * 100);
  const retailPct = 100 - wholesalePct;

  const activePromos = filteredPromotions.filter(
    (p) => getPromotionStatus(p.startDate, p.endDate) === 'Activa'
  );
  const expiringPromos = activePromos.filter(
    (p) => getDaysRemaining(p.endDate) <= 7
  );

  const openFollowUps = filteredFollowUps.filter(
    (f) => f.stage !== 'Pedido Cerrado'
  );
  const dueTodayFollowUps = openFollowUps.filter(
    (f) => f.nextContactDate <= TODAY_ISO
  );

  const pendingAlerts = filteredAlerts.filter((a) => a.status === 'Pendiente');
  const sentAlerts = filteredAlerts.filter((a) => a.status === 'Enviada');
  const totalAlertsCount = Math.max(filteredAlerts.length, 1);
  const sentRatePct = Math.round((sentAlerts.length / totalAlertsCount) * 100);

  // Follow-up funnel data
  const stageStats = useMemo(() => {
    const counts = STAGES.map((stage) => ({
      stage,
      count: filteredFollowUps.filter((f) => f.stage === stage).length,
    }));
    const maxCount = Math.max(1, ...counts.map((c) => c.count));
    return { counts, maxCount };
  }, [filteredFollowUps]);

  // Category breakdown
  const categoryStats = useMemo(() => {
    const map = new Map<
      string,
      { category: string; count: number; sales: number }
    >();
    for (const c of filteredClients) {
      const existing = map.get(c.category) ?? {
        category: c.category,
        count: 0,
        sales: 0,
      };
      existing.count += 1;
      existing.sales += c.totalPurchasedPEN;
      map.set(c.category, existing);
    }
    return Array.from(map.values()).sort((a, b) => b.sales - a.sales);
  }, [filteredClients]);

  const maxCategorySales = Math.max(
    1,
    ...categoryStats.map((item) => item.sales)
  );

  const urgentFollowUps = [...openFollowUps]
    .sort((a, b) => a.nextContactDate.localeCompare(b.nextContactDate))
    .slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Header & Channel Filter */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 tracking-tight">
            Dashboard Comercial · Jugueterías Coney
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Resumen en tiempo real de cartera mayorista/minorista, seguimiento de contactos, promociones y alertas WhatsApp
          </p>
        </div>

        <div
          className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start md:self-center shrink-0"
          role="group"
          aria-label="Filtrar dashboard por canal"
        >
          {(
            [
              { id: 'todos', label: 'Todos los canales' },
              { id: 'mayorista', label: 'Al por Mayor' },
              { id: 'minorista', label: 'Al por Menor' },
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
      </section>

      {/* 4-Column Tabular KPI Strip */}
      <section
        aria-label="Indicadores principales"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">
            Ventas Cartera Activa
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatPEN(totalSales)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {filteredClients.length}{' '}
            {filteredClients.length === 1 ? 'cliente' : 'clientes'} registrados
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">
            Seguimiento de Clientes
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {openFollowUps.length}{' '}
            <span className="text-sm font-normal text-slate-400">
              activos
            </span>
          </p>
          <p className="mt-1.5 text-xs text-amber-700 font-medium tabular-nums">
            {dueTodayFollowUps.length} para contactar hoy o vencidos
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">
            Promociones Vigentes
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
            {activePromos.length}{' '}
            <span className="text-sm font-normal text-slate-400">
              / {filteredPromotions.length} total
            </span>
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {expiringPromos.length} vencen en 7 días o menos
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">
            Alertas WhatsApp (WSP)
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold text-orange-600 tabular-nums">
            {pendingAlerts.length}{' '}
            <span className="text-sm font-normal text-slate-400">
              pendientes
            </span>
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {sentAlerts.length} enviadas ({sentRatePct}% completado)
          </p>
        </div>
      </section>

      {/* Visual Charts Row: Funnel + Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Follow-up Funnel Chart */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Embudo de Seguimiento de Clientes
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Distribución actual según etapa del contacto seguido
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('seguimiento')}
              className="inline-flex items-center gap-1 text-xs font-medium text-orange-600 hover:text-orange-700 whitespace-nowrap shrink-0"
            >
              <span>Ver seguimiento</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-3.5">
            {stageStats.counts.map(({ stage, count }) => {
              const widthPct = Math.round((count / stageStats.maxCount) * 100);
              const barColor =
                stage === 'Pedido Cerrado'
                  ? 'bg-emerald-600'
                  : stage === 'En Negociación'
                    ? 'bg-orange-600'
                    : stage === 'Cotización Enviada'
                      ? 'bg-violet-700'
                      : stage === 'Contactado'
                        ? 'bg-slate-700'
                        : 'bg-amber-500';

              return (
                <div key={stage} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{stage}</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {count} {count === 1 ? 'cliente' : 'clientes'}
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${barColor}`}
                      style={{ width: `${count === 0 ? 0 : Math.max(6, widthPct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Wholesale vs Retail Sales Split */}
          <div className="pt-4 border-t border-slate-100 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700">
                Participación de Ventas por Canal
              </span>
              <span className="font-mono text-slate-600 tabular-nums">
                Mayor {wholesalePct}% · Menor {retailPct}%
              </span>
            </div>
            <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden flex">
              <div
                className="h-full bg-violet-700"
                style={{ width: `${wholesalePct}%` }}
              />
              <div
                className="h-full bg-orange-500"
                style={{ width: `${retailPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs font-mono text-slate-500 tabular-nums">
              <span>Mayorista: {formatPEN(wholesaleSales)}</span>
              <span>Minorista: {formatPEN(retailSales)}</span>
            </div>
          </div>
        </section>

        {/* Category Sales Chart */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Facturación por Categoría de Cliente
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Volumen acumulado y número de clientes por segmento
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('clientes')}
              className="inline-flex items-center gap-1 text-xs font-medium text-orange-600 hover:text-orange-700 whitespace-nowrap shrink-0"
            >
              <span>Ver cartera</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {categoryStats.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No hay clientes registrados para este filtro.
            </div>
          ) : (
            <div className="space-y-4">
              {categoryStats.map((item) => {
                const widthPct = Math.round(
                  (item.sales / maxCategorySales) * 100
                );
                return (
                  <div key={item.category} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="font-medium text-slate-800 truncate">
                        {item.category}
                      </span>
                      <span className="font-mono text-slate-600 tabular-nums whitespace-nowrap shrink-0">
                        {item.count} {item.count === 1 ? 'cli.' : 'clis.'} ·{' '}
                        <strong className="text-slate-900">
                          {formatPEN(item.sales)}
                        </strong>
                      </span>
                    </div>
                    <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-slate-800 rounded-full transition-all"
                        style={{
                          width: `${item.sales === 0 ? 3 : Math.max(5, widthPct)}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Bottom Operational Split: Active Promotions + Urgent Follow-Ups */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Active Promotions Summary */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Promociones Vigentes y Días Restantes
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Control rápido de vencimientos por canal
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('promociones')}
              className="inline-flex items-center gap-1 text-xs font-medium text-orange-600 hover:text-orange-700 whitespace-nowrap shrink-0"
            >
              <span>Editar fechas</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {activePromos.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No hay promociones vigentes para este canal.
              </div>
            ) : (
              activePromos.map((promo) => {
                const daysLeft = getDaysRemaining(promo.endDate);
                return (
                  <div
                    key={promo.id}
                    className="px-6 py-4 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-mono font-semibold text-orange-700">
                        {promo.code} · -{promo.discountPct}% ·{' '}
                        {channelLabel(promo.channel)}
                      </p>
                      <p className="text-sm font-semibold text-slate-900 truncate mt-0.5">
                        {promo.title}
                      </p>
                      <p className="font-mono text-xs text-slate-500 tabular-nums mt-0.5">
                        {formatShortDate(promo.startDate)} –{' '}
                        {formatShortDate(promo.endDate)}
                      </p>
                    </div>
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums shrink-0 ${
                        daysLeft <= 3
                          ? 'text-rose-600'
                          : daysLeft <= 7
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                      }`}
                    >
                      {daysLeft === 0
                        ? 'Vence hoy'
                        : `${daysLeft} días restantes`}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Urgent Follow-ups & Alerts */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Próximos Seguimientos y Alertas WSP
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Clientes con contacto programado o pendiente de atención
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('alertas')}
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap shrink-0"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>Alertas WSP ({pendingAlerts.length})</span>
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {urgentFollowUps.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No hay seguimientos pendientes en este canal.
              </div>
            ) : (
              urgentFollowUps.map((item) => {
                const client = clients.find((c) => c.id === item.clientId);
                if (!client) return null;
                const isOverdue = item.nextContactDate < TODAY_ISO;
                const isToday = item.nextContactDate === TODAY_ISO;

                return (
                  <div
                    key={item.id}
                    className="px-6 py-4 flex items-start justify-between gap-4"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-medium text-slate-700">
                          {item.stage}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          +{normalizePeruPhone(client.phone)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Contacto #{item.contactCount}</span>
                      </div>
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {client.name}
                      </p>
                      <p className="text-xs text-slate-600 line-clamp-1">
                        {item.notes}
                      </p>
                    </div>

                    <span
                      className={`font-mono text-xs tabular-nums inline-flex items-center gap-1 shrink-0 ${
                        isOverdue
                          ? 'text-rose-600 font-semibold'
                          : isToday
                            ? 'text-amber-700 font-semibold'
                            : 'text-slate-500'
                      }`}
                    >
                      <Clock className="h-3 w-3" />
                      {isOverdue
                        ? 'Vencido'
                        : isToday
                          ? 'Hoy'
                          : formatShortDate(item.nextContactDate)}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
