import { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  RotateCcw,
  Send,
  Settings2,
  Trash2,
} from 'lucide-react';
import { AlertStatus, Client, Promotion, WhatsAppAlert } from '../types/commercial';
import {
  buildWhatsAppLink,
  buildWhatsAppMessage,
  channelLabel,
  formatShortDate,
  normalizePeruPhone,
} from '../utils/formatters';

interface WhatsAppAlertsViewProps {
  alerts: WhatsAppAlert[];
  clients: Client[];
  promotions: Promotion[];
  wspTemplate: string;
  webhookUrl: string;
  onChangeTemplate: (tpl: string) => void;
  onChangeWebhookUrl: (url: string) => void;
  onGenerateAlertsForPromotion: (promotionId: string) => number;
  onMarkSent: (id: string) => void;
  onMarkPending: (id: string) => void;
  onDeleteAlert: (id: string) => void;
  onCreateAlert: () => void;
}

export function WhatsAppAlertsView({
  alerts,
  clients,
  promotions,
  wspTemplate,
  webhookUrl,
  onChangeTemplate,
  onChangeWebhookUrl,
  onGenerateAlertsForPromotion,
  onMarkSent,
  onMarkPending,
  onDeleteAlert,
  onCreateAlert,
}: WhatsAppAlertsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'todas' | AlertStatus>('todas');
  const [selectedPromoGen, setSelectedPromoGen] = useState(
    promotions[0]?.id ?? ''
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showWebhookConfig, setShowWebhookConfig] = useState(false);
  const [dispatchStatus, setDispatchStatus] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return alerts.filter((a) =>
      statusFilter === 'todas' ? true : a.status === statusFilter
    );
  }, [alerts, statusFilter]);

  const pendingCount = alerts.filter((a) => a.status === 'Pendiente').length;
  const sentCount = alerts.filter((a) => a.status === 'Enviada').length;

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleWebhookSend = async (
    alertItem: WhatsAppAlert,
    client: Client,
    message: string
  ) => {
    if (!webhookUrl.trim()) return;
    try {
      const res = await fetch(webhookUrl.trim(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: normalizePeruPhone(client.phone),
          clientName: client.name,
          channel: client.channel,
          message,
          promotionId: alertItem.promotionId,
        }),
      });
      if (res.ok) {
        onMarkSent(alertItem.id);
        setDispatchStatus(`Alerta enviada por Webhook a ${client.name}.`);
      } else {
        setDispatchStatus(
          `El webhook respondió con estado ${res.status}. Revisa la URL configurada.`
        );
      }
    } catch {
      setDispatchStatus(
        'No se pudo conectar con el Webhook configurado. Puedes usar el envío directo por WhatsApp.'
      );
    }
  };

  const handleGenerateBulk = () => {
    if (!selectedPromoGen) return;
    const count = onGenerateAlertsForPromotion(selectedPromoGen);
    setDispatchStatus(
      count > 0
        ? `Se agregaron ${count} alertas pendientes para la promoción seleccionada.`
        : 'Todos los clientes elegibles ya cuentan con una alerta pendiente para esa promoción.'
    );
  };

  return (
    <div className="space-y-6">
      {/* Top KPI + Bulk Generator */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">
            Alertas WSP Pendientes
          </p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-orange-600 tabular-nums">
            {pendingCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {sentCount} enviadas registradas
          </p>
        </div>

        <div className="lg:col-span-9 bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex-1 space-y-1.5">
            <label
              htmlFor="promo-generator-select"
              className="block text-xs font-semibold text-slate-800"
            >
              Generar Alertas por Promoción y Canal (Mayorista / Minorista)
            </label>
            <select
              id="promo-generator-select"
              value={selectedPromoGen}
              onChange={(e) => setSelectedPromoGen(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-orange-500"
            >
              {promotions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.title} ({channelLabel(p.channel)} ·{' '}
                  {formatShortDate(p.startDate)} al {formatShortDate(p.endDate)})
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={handleGenerateBulk}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Generar para Clientes</span>
          </button>
        </div>
      </section>

      {/* Template Editor & Optional Webhook */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Plantilla de Alerta WhatsApp
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Personaliza el texto que se enviará automáticamente al hacer clic en «Enviar WSP»
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowWebhookConfig((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap self-start sm:self-auto ${
              showWebhookConfig
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Settings2 className="h-3.5 w-3.5" />
            <span>Webhook / API (Opcional)</span>
          </button>
        </div>

        <textarea
          rows={2}
          aria-label="Plantilla de mensaje WhatsApp"
          value={wspTemplate}
          onChange={(e) => onChangeTemplate(e.target.value)}
          className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white"
        />

        <p className="text-xs text-slate-500 font-mono">
          Variables disponibles: {'{contacto}'} · {'{cliente}'} · {'{promocion}'} ·{' '}
          {'{descuento}'} · {'{min_unidades}'} · {'{fecha_inicio}'} ·{' '}
          {'{fecha_fin}'} · {'{canal}'}
        </p>

        {showWebhookConfig && (
          <div className="pt-3 border-t border-slate-100 space-y-2">
            <label className="block text-xs font-medium text-slate-700">
              URL de Webhook para envío automático (n8n, Make, Evolution API o WhatsApp Cloud)
            </label>
            <input
              type="url"
              value={webhookUrl}
              onChange={(e) => onChangeWebhookUrl(e.target.value)}
              placeholder="https://tu-servidor.com/webhook/whatsapp-coney"
              className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-orange-500 focus:bg-white"
            />
          </div>
        )}
      </section>

      {dispatchStatus && (
        <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-4 text-xs text-emerald-800">
          <span>{dispatchStatus}</span>
          <button
            type="button"
            onClick={() => setDispatchStatus(null)}
            className="font-medium underline hover:no-underline"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* Alerts Queue */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div
            className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
            role="group"
            aria-label="Filtrar alertas por estado"
          >
            {(
              [
                { id: 'todas', label: `Todas (${alerts.length})` },
                { id: 'Pendiente', label: `Pendientes (${pendingCount})` },
                { id: 'Enviada', label: `Enviadas (${sentCount})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  statusFilter === opt.id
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
            onClick={onCreateAlert}
            className="text-xs font-medium text-orange-600 hover:text-orange-700"
          >
            + Crear alerta individual
          </button>
        </div>

        {filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-sm font-medium text-slate-900">
              No hay alertas WhatsApp en esta vista
            </p>
            <p className="text-xs text-slate-500">
              Selecciona una promoción arriba y haz clic en «Generar para Clientes».
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((item) => {
              const client = clients.find((c) => c.id === item.clientId);
              const promo = promotions.find((p) => p.id === item.promotionId);
              if (!client || !promo) return null;

              const message =
                item.customMessage?.trim() ||
                buildWhatsAppMessage(wspTemplate, client, promo);
              const wspHref = buildWhatsAppLink(client.phone, message);
              const isSent = item.status === 'Enviada';

              return (
                <div
                  key={item.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors"
                >
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span
                        className={`font-semibold ${
                          isSent ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {item.status}
                      </span>
                      <span aria-hidden="true">·</span>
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
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        +{normalizePeruPhone(client.phone)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.reason}</span>
                      {item.sentAt && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            Enviado: {item.sentAt}
                          </span>
                        </>
                      )}
                    </div>

                    <p className="text-sm font-semibold text-slate-900">
                      {client.name}{' '}
                      <span className="font-normal text-slate-500">
                        — Promo {promo.code} ({promo.title} · del{' '}
                        {formatShortDate(promo.startDate)} al{' '}
                        {formatShortDate(promo.endDate)})
                      </span>
                    </p>

                    <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3 leading-relaxed">
                      {message}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <a
                      href={wspHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => onMarkSent(item.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700 transition-colors whitespace-nowrap"
                    >
                      <span>Enviar WSP</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>

                    {webhookUrl.trim() && (
                      <button
                        type="button"
                        onClick={() => handleWebhookSend(item, client, message)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition-colors whitespace-nowrap"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>Webhook</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleCopy(item.id, message)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 transition-colors whitespace-nowrap"
                    >
                      {copiedId === item.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          <span>Copiado</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copiar</span>
                        </>
                      )}
                    </button>

                    {isSent ? (
                      <button
                        type="button"
                        onClick={() => onMarkPending(item.id)}
                        title="Volver a pendiente"
                        className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onMarkSent(item.id)}
                        title="Marcar como enviada"
                        className="p-2 rounded-lg border border-slate-200 text-emerald-700 hover:bg-emerald-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onDeleteAlert(item.id)}
                      title="Eliminar alerta"
                      className="p-2 rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-200"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
