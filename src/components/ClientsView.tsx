import { useMemo, useState } from 'react';
import {
  Check,
  Download,
  MessageCircle,
  Pencil,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { CLIENT_CATEGORIES } from '../data/initialData';
import { Client, ClientChannel } from '../types/commercial';
import {
  buildWhatsAppLink,
  exportToCSV,
  formatPEN,
  normalizePeruPhone,
} from '../utils/formatters';

interface ClientsViewProps {
  clients: Client[];
  onCreateClient: () => void;
  onUpdateClient: (id: string, patch: Partial<Client>) => void;
  onDeleteClient: (id: string) => void;
  onCreateAlertForClient: (clientId: string) => void;
}

export function ClientsView({
  clients,
  onCreateClient,
  onUpdateClient,
  onDeleteClient,
  onCreateAlertForClient,
}: ClientsViewProps) {
  const [search, setSearch] = useState('');
  const [channelFilter, setChannelFilter] = useState<'todos' | ClientChannel>(
    'todos'
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Partial<Client>>({});

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients.filter((c) => {
      if (channelFilter !== 'todos' && c.channel !== channelFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.contactPerson.toLowerCase().includes(q) ||
        c.docNumber.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.cityDistrict.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
      );
    });
  }, [clients, search, channelFilter]);

  const totalWholesale = clients.filter((c) => c.channel === 'mayorista').length;
  const totalRetail = clients.filter((c) => c.channel === 'minorista').length;
  const totalSales = filtered.reduce((sum, c) => sum + c.totalPurchasedPEN, 0);

  const startEdit = (client: Client) => {
    setEditingId(client.id);
    setDraft({ ...client });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraft({});
  };

  const saveEdit = (id: string) => {
    if (!draft.name?.trim()) return;
    onUpdateClient(id, {
      ...draft,
      name: draft.name.trim(),
      contactPerson: draft.contactPerson?.trim() || draft.name.trim(),
      phone: (draft.phone ?? '').trim(),
      docNumber: (draft.docNumber ?? '').trim(),
      cityDistrict: (draft.cityDistrict ?? '').trim(),
      totalPurchasedPEN: Math.max(0, Number(draft.totalPurchasedPEN) || 0),
    });
    setEditingId(null);
    setDraft({});
  };

  const handleExport = () => {
    exportToCSV(
      'coney_cartera_clientes.csv',
      [
        'Cliente / Razón Social',
        'Contacto',
        'Tipo Doc',
        'N° Documento',
        'WhatsApp',
        'Ciudad / Distrito',
        'Canal',
        'Categoría',
        'Compras Acum. S/',
        'Notas',
      ],
      filtered.map((c) => [
        c.name,
        c.contactPerson,
        c.docType,
        c.docNumber,
        `+51 ${c.phone}`,
        c.cityDistrict,
        c.channel === 'mayorista' ? 'Al por Mayor' : 'Al por Menor',
        c.category,
        c.totalPurchasedPEN,
        c.notes,
      ])
    );
  };

  return (
    <div className="space-y-6">
      {/* Compact Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">
            Clientes en Cartera
          </p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {clients.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {totalWholesale} mayoristas · {totalRetail} minoristas
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">
            Compras Acumuladas (Filtro)
          </p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatPEN(totalSales)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'cliente' : 'clientes'} visibles
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">
            Edición Directa de Cartera
          </p>
          <p className="mt-1.5 text-sm font-medium text-slate-900">
            Haz clic en el lápiz de cualquier fila para editar sus datos al instante
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Números listos para alerta WhatsApp (+51)
          </p>
        </div>
      </section>

      {/* Toolbar */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar cliente, RUC/DNI, teléfono WSP o distrito..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500 focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
            role="group"
            aria-label="Filtrar cartera por canal"
          >
            {(
              [
                { id: 'todos', label: 'Todos' },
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

          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Exportar CSV</span>
          </button>
        </div>
      </section>

      {/* Editable Client Portfolio Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-sm font-medium text-slate-900">
              No se encontraron clientes en la cartera
            </p>
            <button
              type="button"
              onClick={onCreateClient}
              className="inline-flex items-center px-4 py-2 rounded-lg bg-orange-600 text-white text-xs font-medium hover:bg-orange-700"
            >
              Agregar primer cliente
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Cliente / Contacto</th>
                  <th className="py-3 px-4">RUC / DNI</th>
                  <th className="py-3 px-4">WhatsApp (WSP)</th>
                  <th className="py-3 px-4">Distrito / Ciudad</th>
                  <th className="py-3 px-4">Canal y Categoría</th>
                  <th className="py-3 px-4 text-right">Compras (S/)</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((client) => {
                  const isEditing = editingId === client.id;
                  const directWspUrl = buildWhatsAppLink(
                    client.phone,
                    `Hola ${client.contactPerson || client.name}, te saludamos de Jugueterías Coney (Chiclayo).`
                  );

                  if (isEditing) {
                    return (
                      <tr
                        key={client.id}
                        className="bg-orange-50/50 align-top"
                      >
                        <td className="py-3 px-4 space-y-1.5 min-w-[210px]">
                          <input
                            aria-label="Nombre o Razón Social"
                            value={draft.name ?? ''}
                            onChange={(e) =>
                              setDraft((d) => ({ ...d, name: e.target.value }))
                            }
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-orange-500"
                            placeholder="Nombre / Razón social"
                          />
                          <input
                            aria-label="Persona de contacto"
                            value={draft.contactPerson ?? ''}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                contactPerson: e.target.value,
                              }))
                            }
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-orange-500"
                            placeholder="Contacto"
                          />
                        </td>

                        <td className="py-3 px-4 space-y-1.5 min-w-[140px]">
                          <select
                            aria-label="Tipo de documento"
                            value={draft.docType ?? 'RUC'}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                docType: e.target.value as 'RUC' | 'DNI',
                              }))
                            }
                            className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                          >
                            <option value="RUC">RUC</option>
                            <option value="DNI">DNI</option>
                          </select>
                          <input
                            aria-label="Número de documento"
                            value={draft.docNumber ?? ''}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                docNumber: e.target.value,
                              }))
                            }
                            className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                          />
                        </td>

                        <td className="py-3 px-4 min-w-[140px]">
                          <input
                            aria-label="Número WhatsApp"
                            value={draft.phone ?? ''}
                            onChange={(e) =>
                              setDraft((d) => ({ ...d, phone: e.target.value }))
                            }
                            className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                            placeholder="979441820"
                          />
                        </td>

                        <td className="py-3 px-4 min-w-[160px]">
                          <input
                            aria-label="Distrito o Ciudad"
                            value={draft.cityDistrict ?? ''}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                cityDistrict: e.target.value,
                              }))
                            }
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                          />
                        </td>

                        <td className="py-3 px-4 space-y-1.5 min-w-[170px]">
                          <select
                            aria-label="Canal"
                            value={draft.channel ?? 'mayorista'}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                channel: e.target.value as ClientChannel,
                              }))
                            }
                            className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                          >
                            <option value="mayorista">Al por Mayor</option>
                            <option value="minorista">Al por Menor</option>
                          </select>
                          <select
                            aria-label="Categoría"
                            value={draft.category ?? CLIENT_CATEGORIES[0]}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                category: e.target.value,
                              }))
                            }
                            className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                          >
                            {CLIENT_CATEGORIES.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="py-3 px-4 min-w-[120px]">
                          <input
                            type="number"
                            min="0"
                            aria-label="Compras acumuladas en Soles"
                            value={draft.totalPurchasedPEN ?? 0}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                totalPurchasedPEN: Number(e.target.value),
                              }))
                            }
                            className="w-full px-2.5 py-1.5 text-xs font-mono text-right bg-white border border-slate-300 rounded-md tabular-nums"
                          />
                        </td>

                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => saveEdit(client.id)}
                              title="Guardar cambios"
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
                      key={client.id}
                      className="hover:bg-slate-50/70 transition-colors align-top"
                    >
                      <td className="py-3.5 px-4 max-w-xs">
                        <p className="font-semibold text-slate-900">
                          {client.name}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Contacto: {client.contactPerson}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap font-mono text-xs text-slate-700 tabular-nums">
                        {client.docType}: {client.docNumber}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <a
                          href={directWspUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-emerald-700 hover:text-emerald-800 hover:underline tabular-nums"
                          title="Abrir chat de WhatsApp"
                        >
                          <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                          <span>+{normalizePeruPhone(client.phone)}</span>
                        </a>
                      </td>

                      <td className="py-3.5 px-4 text-xs text-slate-700">
                        {client.cityDistrict}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <p
                          className={`text-xs font-medium ${
                            client.channel === 'mayorista'
                              ? 'text-violet-700'
                              : 'text-orange-700'
                          }`}
                        >
                          {client.channel === 'mayorista'
                            ? 'Al por Mayor'
                            : 'Al por Menor'}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {client.category}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatPEN(client.totalPurchasedPEN)}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onCreateAlertForClient(client.id)}
                            title="Programar alerta WhatsApp con promoción"
                            className="p-1.5 rounded-md text-emerald-700 hover:bg-emerald-50 transition-colors"
                          >
                            <MessageCircle className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => startEdit(client)}
                            title="Editar fila de cliente"
                            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteClient(client.id)}
                            title="Eliminar cliente"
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
