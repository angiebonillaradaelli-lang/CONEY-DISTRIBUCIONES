import { useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Download,
  MessageCircle,
  Pencil,
  PhoneCall,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  Client,
  ClientFollowUp,
  ContactMethod,
  FollowUpStage,
  Promotion,
} from '../types/commercial';
import {
  TODAY_ISO,
  buildWhatsAppLink,
  exportToCSV,
  formatShortDate,
  normalizePeruPhone,
} from '../utils/formatters';

interface SeguimientoViewProps {
  followUps: ClientFollowUp[];
  clients: Client[];
  promotions: Promotion[];
  onCreateFollowUp: () => void;
  onUpdateFollowUp: (id: string, patch: Partial<ClientFollowUp>) => void;
  onLogContactTouch: (id: string) => void;
  onDeleteFollowUp: (id: string) => void;
}

const STAGES: FollowUpStage[] = [
  'Por Contactar',
  'Contactado',
  'Cotización Enviada',
  'En Negociación',
  'Pedido Cerrado',
];

const METHODS: ContactMethod[] = [
  'WhatsApp',
  'Llamada',
  'Visita en Tienda',
  'Correo',
];

export function SeguimientoView({
  followUps,
  clients,
  promotions,
  onCreateFollowUp,
  onUpdateFollowUp,
  onLogContactTouch,
  onDeleteFollowUp,
}: SeguimientoViewProps) {
  const [search, setSearch] = useState('');
  const [channelFilter, setChannelFilter] = useState<'todos' | 'mayorista' | 'minorista'>(
    'todos'
  );
  const [stageFilter, setStageFilter] = useState<'todas' | FollowUpStage>('todas');
  const [onlyDueToday, setOnlyDueToday] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Partial<ClientFollowUp>>({});

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return followUps
      .filter((f) => {
        const client = clients.find((c) => c.id === f.clientId);
        if (!client) return false;
        if (channelFilter !== 'todos' && client.channel !== channelFilter) {
          return false;
        }
        if (stageFilter !== 'todas' && f.stage !== stageFilter) return false;
        if (
          onlyDueToday &&
          (f.nextContactDate > TODAY_ISO || f.stage === 'Pedido Cerrado')
        ) {
          return false;
        }
        if (!q) return true;
        return (
          client.name.toLowerCase().includes(q) ||
          client.phone.toLowerCase().includes(q) ||
          f.assignedTo.toLowerCase().includes(q) ||
          f.notes.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.nextContactDate.localeCompare(b.nextContactDate));
  }, [followUps, clients, search, channelFilter, stageFilter, onlyDueToday]);

  const activeCount = followUps.filter((f) => f.stage !== 'Pedido Cerrado').length;
  const dueTodayCount = followUps.filter(
    (f) => f.stage !== 'Pedido Cerrado' && f.nextContactDate <= TODAY_ISO
  ).length;
  const closedCount = followUps.filter((f) => f.stage === 'Pedido Cerrado').length;

  const startEdit = (item: ClientFollowUp) => {
    setEditingId(item.id);
    setDraft({ ...item });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraft({});
  };

  const saveEdit = (id: string) => {
    onUpdateFollowUp(id, {
      ...draft,
      contactCount: Math.max(0, Number(draft.contactCount) || 0),
      assignedTo: (draft.assignedTo ?? '').trim() || 'Sin asignar',
      notes: (draft.notes ?? '').trim(),
    });
    setEditingId(null);
    setDraft({});
  };

  const handleExport = () => {
    exportToCSV(
      'coney_seguimiento_clientes.csv',
      [
        'Cliente',
        'WhatsApp',
        'Canal',
        'Etapa',
        'Medio',
        'N° Contactos',
        'Último Contacto',
        'Próximo Contacto',
        'Promoción',
        'Responsable',
        'Detalle del Seguimiento',
      ],
      filtered.map((f) => {
        const client = clients.find((c) => c.id === f.clientId);
        const promo = promotions.find((p) => p.id === f.promotionId);
        return [
          client?.name ?? 'Cliente',
          client ? `+${normalizePeruPhone(client.phone)}` : '',
          client?.channel === 'mayorista' ? 'Mayorista' : 'Minorista',
          f.stage,
          f.contactMethod,
          f.contactCount,
          f.lastContactDate,
          f.nextContactDate,
          promo ? `${promo.code} - ${promo.title}` : 'Ninguna',
          f.assignedTo,
          f.notes,
        ];
      })
    );
  };

  const stageColor = (stage: FollowUpStage) => {
    if (stage === 'Pedido Cerrado') return 'text-emerald-700';
    if (stage === 'En Negociación') return 'text-orange-700';
    if (stage === 'Cotización Enviada') return 'text-violet-700';
    if (stage === 'Contactado') return 'text-slate-800';
    return 'text-amber-700';
  };

  return (
    <div className="space-y-6">
      {/* Compact KPI Summary */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">
            Contactos en Seguimiento Activo
          </p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {activeCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {closedCount} pedidos cerrados
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">
            Para Contactar Hoy o Vencidos
          </p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-orange-600 tabular-nums">
            {dueTodayCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            Fecha de referencia: {TODAY_ISO}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">
            Control de Contacto Seguido
          </p>
          <p className="mt-1.5 text-sm font-medium text-slate-900">
            Edita notas, fechas, etapa o suma un contacto (+1) en cualquier fila
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Conectado a WhatsApp y promociones vigentes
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
              placeholder="Buscar cliente, teléfono, asesor o detalle del contacto..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500 focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
              role="group"
              aria-label="Filtrar seguimiento por canal"
            >
              {(
                [
                  { id: 'todos', label: 'Todos' },
                  { id: 'mayorista', label: 'Mayorista' },
                  { id: 'minorista', label: 'Minorista' },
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
              aria-label="Filtrar por etapa"
              value={stageFilter}
              onChange={(e) =>
                setStageFilter(e.target.value as 'todas' | FollowUpStage)
              }
              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-orange-500"
            >
              <option value="todas">Todas las etapas</option>
              {STAGES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setOnlyDueToday((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                onlyDueToday
                  ? 'bg-amber-50 border-amber-300 text-amber-800'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>Hoy / Vencidos</span>
            </button>

            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>CSV</span>
            </button>
          </div>
        </div>
      </section>

      {/* Editable Follow-Up Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-sm font-medium text-slate-900">
              No hay seguimientos con los filtros actuales
            </p>
            <button
              type="button"
              onClick={onCreateFollowUp}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-600 text-white text-xs font-medium hover:bg-orange-700"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Registrar seguimiento</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Cliente y WhatsApp</th>
                  <th className="py-3 px-4">Etapa y Medio</th>
                  <th className="py-3 px-4">Contactos Realizados</th>
                  <th className="py-3 px-4">Último / Próx. Contacto</th>
                  <th className="py-3 px-4">Promoción y Responsable</th>
                  <th className="py-3 px-4">Detalle del Contacto Seguido</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((item) => {
                  const client = clients.find((c) => c.id === item.clientId);
                  if (!client) return null;

                  const promo = promotions.find((p) => p.id === item.promotionId);
                  const isEditing = editingId === item.id;
                  const isOverdue =
                    item.nextContactDate < TODAY_ISO &&
                    item.stage !== 'Pedido Cerrado';
                  const isToday =
                    item.nextContactDate === TODAY_ISO &&
                    item.stage !== 'Pedido Cerrado';

                  const wspUrl = buildWhatsAppLink(
                    client.phone,
                    `Hola ${client.contactPerson || client.name}, te escribimos de Jugueterías Coney (Chiclayo) para dar seguimiento a ${
                      promo ? `la promoción ${promo.title}` : 'tu pedido'
                    }.`
                  );

                  if (isEditing) {
                    return (
                      <tr
                        key={item.id}
                        className="bg-orange-50/50 align-top"
                      >
                        <td className="py-3 px-4 min-w-[180px]">
                          <p className="font-semibold text-slate-900 text-xs">
                            {client.name}
                          </p>
                          <p className="font-mono text-xs text-slate-500 mt-0.5 tabular-nums">
                            +{normalizePeruPhone(client.phone)}
                          </p>
                        </td>

                        <td className="py-3 px-4 space-y-1.5 min-w-[165px]">
                          <select
                            aria-label="Etapa de seguimiento"
                            value={draft.stage ?? item.stage}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                stage: e.target.value as FollowUpStage,
                              }))
                            }
                            className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                          >
                            {STAGES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                          <select
                            aria-label="Medio de contacto"
                            value={draft.contactMethod ?? item.contactMethod}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                contactMethod: e.target.value as ContactMethod,
                              }))
                            }
                            className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                          >
                            {METHODS.map((m) => (
                              <option key={m} value={m}>
                                {m}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="py-3 px-4 min-w-[110px]">
                          <label className="block text-[11px] text-slate-500 mb-1">
                            Veces contactado
                          </label>
                          <input
                            type="number"
                            min="0"
                            aria-label="Cantidad de contactos realizados"
                            value={draft.contactCount ?? item.contactCount}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                contactCount: Number(e.target.value),
                              }))
                            }
                            className="w-20 px-2 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md tabular-nums"
                          />
                        </td>

                        <td className="py-3 px-4 space-y-1.5 min-w-[155px]">
                          <label className="block">
                            <span className="text-[11px] text-slate-500">
                              Último contacto
                            </span>
                            <input
                              type="date"
                              value={
                                draft.lastContactDate ?? item.lastContactDate
                              }
                              onChange={(e) =>
                                setDraft((d) => ({
                                  ...d,
                                  lastContactDate: e.target.value,
                                }))
                              }
                              className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded-md"
                            />
                          </label>
                          <label className="block">
                            <span className="text-[11px] text-slate-500">
                              Próximo contacto
                            </span>
                            <input
                              type="date"
                              value={
                                draft.nextContactDate ?? item.nextContactDate
                              }
                              onChange={(e) =>
                                setDraft((d) => ({
                                  ...d,
                                  nextContactDate: e.target.value,
                                }))
                              }
                              className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded-md"
                            />
                          </label>
                        </td>

                        <td className="py-3 px-4 space-y-1.5 min-w-[175px]">
                          <select
                            aria-label="Promoción vinculada"
                            value={draft.promotionId ?? ''}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                promotionId: e.target.value || undefined,
                              }))
                            }
                            className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                          >
                            <option value="">Sin promoción</option>
                            {promotions.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.code} — {p.title}
                              </option>
                            ))}
                          </select>
                          <input
                            aria-label="Asesor responsable"
                            value={draft.assignedTo ?? ''}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                assignedTo: e.target.value,
                              }))
                            }
                            placeholder="Asesor"
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                          />
                        </td>

                        <td className="py-3 px-4 min-w-[230px]">
                          <textarea
                            rows={3}
                            aria-label="Detalle del seguimiento"
                            value={draft.notes ?? ''}
                            onChange={(e) =>
                              setDraft((d) => ({ ...d, notes: e.target.value }))
                            }
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                          />
                        </td>

                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => saveEdit(item.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>Guardar</span>
                            </button>
                            <button
                              type="button"
                              onClick={cancelEdit}
                              title="Cancelar"
                              className="p-1.5 rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/70 transition-colors align-top"
                    >
                      <td className="py-3.5 px-4 max-w-[210px]">
                        <p className="font-semibold text-slate-900">
                          {client.name}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5 text-xs">
                          <span
                            className={
                              client.channel === 'mayorista'
                                ? 'text-violet-700 font-medium'
                                : 'text-orange-700 font-medium'
                            }
                          >
                            {client.channel === 'mayorista'
                              ? 'Mayorista'
                              : 'Minorista'}
                          </span>
                          <span className="text-slate-300">·</span>
                          <a
                            href={wspUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => onLogContactTouch(item.id)}
                            className="inline-flex items-center gap-1 font-mono text-emerald-700 hover:underline tabular-nums"
                            title="Escribir por WhatsApp y registrar contacto"
                          >
                            <MessageCircle className="h-3 w-3" />
                            +{normalizePeruPhone(client.phone)}
                          </a>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap space-y-1">
                        <select
                          aria-label={`Etapa de ${client.name}`}
                          value={item.stage}
                          onChange={(e) =>
                            onUpdateFollowUp(item.id, {
                              stage: e.target.value as FollowUpStage,
                            })
                          }
                          className={`bg-slate-50 border border-slate-200 rounded-md px-2 py-1 text-xs font-semibold focus:outline-none focus:border-orange-500 ${stageColor(
                            item.stage
                          )}`}
                        >
                          {STAGES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                        <p className="text-xs text-slate-500">
                          Vía {item.contactMethod}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                            #{item.contactCount}
                          </span>
                          <button
                            type="button"
                            onClick={() => onLogContactTouch(item.id)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 bg-white text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                            title="Registrar un contacto nuevo realizado hoy"
                          >
                            <PhoneCall className="h-3 w-3 text-emerald-600" />
                            <span>+1 Hoy</span>
                          </button>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap font-mono text-xs tabular-nums">
                        <p className="text-slate-500">
                          Últ: {formatShortDate(item.lastContactDate)}
                        </p>
                        <p
                          className={`mt-0.5 font-medium ${
                            isOverdue
                              ? 'text-rose-600'
                              : isToday
                                ? 'text-amber-700'
                                : 'text-slate-800'
                          }`}
                        >
                          Próx:{' '}
                          {isOverdue
                            ? `Vencido (${formatShortDate(item.nextContactDate)})`
                            : isToday
                              ? 'Hoy'
                              : formatShortDate(item.nextContactDate)}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 max-w-[190px]">
                        <p className="text-xs font-medium text-slate-800 truncate">
                          {promo ? `${promo.code} · ${promo.title}` : 'Sin promoción'}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Asesor: {item.assignedTo}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 max-w-xs">
                        <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                          {item.notes || 'Sin notas registradas.'}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            title="Editar seguimiento"
                            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteFollowUp(item.id)}
                            title="Eliminar seguimiento"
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
