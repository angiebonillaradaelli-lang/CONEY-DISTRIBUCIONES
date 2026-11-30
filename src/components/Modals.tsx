import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { CLIENT_CATEGORIES } from '../data/initialData';
import {
  ChannelType,
  Client,
  ClientChannel,
  ClientFollowUp,
  ContactMethod,
  FollowUpStage,
  Promotion,
  WhatsAppAlert,
} from '../types/commercial';
import { TODAY_ISO, buildWhatsAppMessage } from '../utils/formatters';

interface ModalShellProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}

function ModalShell({ title, subtitle, onClose, children }: ModalShellProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-xl max-h-[90vh] bg-white border border-slate-200 rounded-xl shadow-xl flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div>
            <h3
              id="modal-title"
              className="font-display text-lg font-bold text-slate-900"
            >
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

/* 1. Client Modal */
interface ClientModalProps {
  onClose: () => void;
  onSave: (data: Omit<Client, 'id'>) => void;
}

export function ClientModal({ onClose, onSave }: ClientModalProps) {
  const [name, setName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [docType, setDocType] = useState<'RUC' | 'DNI'>('RUC');
  const [docNumber, setDocNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [cityDistrict, setCityDistrict] = useState('Chiclayo Centro');
  const [channel, setChannel] = useState<ClientChannel>('mayorista');
  const [category, setCategory] = useState(CLIENT_CATEGORIES[0]);
  const [totalPurchasedPEN, setTotalPurchasedPEN] = useState('0');
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    onSave({
      name: name.trim(),
      contactPerson: contactPerson.trim() || name.trim(),
      docType,
      docNumber: docNumber.trim(),
      phone: phone.trim(),
      cityDistrict: cityDistrict.trim(),
      channel,
      category,
      totalPurchasedPEN: Math.max(0, Number(totalPurchasedPEN) || 0),
      notes: notes.trim(),
    });
    onClose();
  };

  return (
    <ModalShell
      title="Nuevo Cliente en Cartera"
      subtitle="Registra su número WhatsApp para enviarle alertas de promociones"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-700">
              Nombre / Razón Social
            </span>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-orange-500"
              placeholder="Ej. Bazar Estrella Chiclayo"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-700">
              Persona de Contacto
            </span>
            <input
              value={contactPerson}
              onChange={(e) => setContactPerson(e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-orange-500"
              placeholder="Ej. María Fernández"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-700">Tipo Doc.</span>
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value as 'RUC' | 'DNI')}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
            >
              <option value="RUC">RUC</option>
              <option value="DNI">DNI</option>
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-700">
              N° RUC / DNI
            </span>
            <input
              required
              value={docNumber}
              onChange={(e) => setDocNumber(e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-700">
              Teléfono WhatsApp
            </span>
            <input
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
              placeholder="979441820"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-700">
              Distrito / Ciudad
            </span>
            <input
              value={cityDistrict}
              onChange={(e) => setCityDistrict(e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-700">
              Compras Acumuladas (S/)
            </span>
            <input
              type="number"
              min="0"
              value={totalPurchasedPEN}
              onChange={(e) => setTotalPurchasedPEN(e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg font-mono tabular-nums"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-700">Canal</span>
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value as ClientChannel)}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
            >
              <option value="mayorista">Al por Mayor</option>
              <option value="minorista">Al por Menor</option>
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-700">Categoría</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
            >
              {CLIENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="block">
          <span className="text-xs font-medium text-slate-700">Notas</span>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg"
          />
        </label>

        <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-orange-600 text-white text-xs font-medium hover:bg-orange-700"
          >
            Guardar Cliente
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

/* 2. Promotion Modal */
interface PromotionModalProps {
  initial?: Promotion | null;
  onClose: () => void;
  onSave: (data: Omit<Promotion, 'id'>, existingId?: string) => void;
}

export function PromotionModal({
  initial,
  onClose,
  onSave,
}: PromotionModalProps) {
  const [code, setCode] = useState(initial?.code ?? 'CONEY-PROMO');
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [channel, setChannel] = useState<ChannelType>(
    initial?.channel ?? 'mayorista'
  );
  const [discountPct, setDiscountPct] = useState(
    String(initial?.discountPct ?? 15)
  );
  const [minUnits, setMinUnits] = useState(String(initial?.minUnits ?? 12));
  const [startDate, setStartDate] = useState(initial?.startDate ?? TODAY_ISO);
  const [endDate, setEndDate] = useState(initial?.endDate ?? '2026-12-24');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !code.trim()) return;
    onSave(
      {
        code: code.trim().toUpperCase(),
        title: title.trim(),
        description: description.trim(),
        channel,
        discountPct: Math.max(1, Math.min(90, Number(discountPct) || 1)),
        minUnits: Math.max(1, Number(minUnits) || 1),
        startDate,
        endDate,
      },
      initial?.id
    );
    onClose();
  };

  return (
    <ModalShell
      title={initial ? 'Editar Promoción' : 'Nueva Promoción'}
      subtitle="Define las fechas de vigencia, canal y porcentaje de descuento"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-sm">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-700">Código</span>
            <input
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg font-mono text-xs uppercase"
            />
          </label>
          <label className="block sm:col-span-2">
            <span className="text-xs font-medium text-slate-700">
              Nombre de Promoción
            </span>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg"
              placeholder="Ej. Preventa Navideña Mayorista"
            />
          </label>
        </div>

        <label className="block">
          <span className="text-xs font-medium text-slate-700">Descripción</span>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-700">Canal</span>
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value as ChannelType)}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
            >
              <option value="mayorista">Al por Mayor</option>
              <option value="minorista">Al por Menor</option>
              <option value="ambos">Mayor y Menor</option>
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-700">
              Descuento (%)
            </span>
            <input
              type="number"
              min="1"
              max="90"
              value={discountPct}
              onChange={(e) => setDiscountPct(e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg font-mono tabular-nums"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-700">
              Mín. Unidades
            </span>
            <input
              type="number"
              min="1"
              value={minUnits}
              onChange={(e) => setMinUnits(e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg font-mono tabular-nums"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-700">
              Fecha Inicio
            </span>
            <input
              required
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg font-mono text-xs"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-700">
              Fecha Fin
            </span>
            <input
              required
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg font-mono text-xs"
            />
          </label>
        </div>

        <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-orange-600 text-white text-xs font-medium hover:bg-orange-700"
          >
            {initial ? 'Guardar Cambios' : 'Crear Promoción'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

/* 3. WhatsApp Alert Modal */
interface AlertModalProps {
  defaultClientId?: string;
  clients: Client[];
  promotions: Promotion[];
  wspTemplate: string;
  onClose: () => void;
  onSave: (data: Omit<WhatsAppAlert, 'id'>) => void;
}

export function AlertModal({
  defaultClientId,
  clients,
  promotions,
  wspTemplate,
  onClose,
  onSave,
}: AlertModalProps) {
  const [clientId, setClientId] = useState(
    defaultClientId ?? clients[0]?.id ?? ''
  );
  const [promotionId, setPromotionId] = useState(promotions[0]?.id ?? '');
  const [reason, setReason] = useState('Aviso de promoción vigente');
  const [customMessage, setCustomMessage] = useState('');

  const selectedClient = clients.find((c) => c.id === clientId);
  const selectedPromo = promotions.find((p) => p.id === promotionId);

  const previewText =
    customMessage.trim() ||
    (selectedClient && selectedPromo
      ? buildWhatsAppMessage(wspTemplate, selectedClient, selectedPromo)
      : '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientId || !promotionId) return;
    onSave({
      clientId,
      promotionId,
      reason: reason.trim() || 'Alerta promocional',
      customMessage: customMessage.trim() || undefined,
      status: 'Pendiente',
      scheduledDate: TODAY_ISO,
    });
    onClose();
  };

  return (
    <ModalShell
      title="Nueva Alerta WhatsApp (WSP)"
      subtitle="Programa un mensaje personalizado vinculado a una promoción"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-sm">
        <label className="block">
          <span className="text-xs font-medium text-slate-700">Cliente</span>
          <select
            required
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
            className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
          >
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} — +51 {c.phone} ({c.channel === 'mayorista' ? 'Mayorista' : 'Minorista'})
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-medium text-slate-700">
            Promoción a Informar
          </span>
          <select
            required
            value={promotionId}
            onChange={(e) => setPromotionId(e.target.value)}
            className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
          >
            {promotions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} — {p.title} (-{p.discountPct}%)
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-medium text-slate-700">Motivo</span>
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg"
          />
        </label>

        <label className="block">
          <span className="text-xs font-medium text-slate-700">
            Mensaje Personalizado (opcional; si se deja vacío usa la plantilla)
          </span>
          <textarea
            rows={3}
            value={customMessage}
            onChange={(e) => setCustomMessage(e.target.value)}
            placeholder={previewText}
            className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
          />
        </label>

        <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700"
          >
            Guardar Alerta WSP
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

/* 4. Follow-Up Modal */
interface FollowUpModalProps {
  defaultClientId?: string;
  clients: Client[];
  promotions: Promotion[];
  onClose: () => void;
  onSave: (data: Omit<ClientFollowUp, 'id'>) => void;
}

export function FollowUpModal({
  defaultClientId,
  clients,
  promotions,
  onClose,
  onSave,
}: FollowUpModalProps) {
  const [clientId, setClientId] = useState(
    defaultClientId ?? clients[0]?.id ?? ''
  );
  const [promotionId, setPromotionId] = useState(promotions[0]?.id ?? '');
  const [contactMethod, setContactMethod] = useState<ContactMethod>('WhatsApp');
  const [stage, setStage] = useState<FollowUpStage>('Por Contactar');
  const [contactCount, setContactCount] = useState('1');
  const [lastContactDate, setLastContactDate] = useState(TODAY_ISO);
  const [nextContactDate, setNextContactDate] = useState(TODAY_ISO);
  const [assignedTo, setAssignedTo] = useState('Diego Morales');
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientId) return;
    onSave({
      clientId,
      promotionId: promotionId || undefined,
      contactMethod,
      stage,
      contactCount: Math.max(0, Number(contactCount) || 0),
      lastContactDate,
      nextContactDate,
      assignedTo: assignedTo.trim() || 'Sin asignar',
      notes: notes.trim(),
    });
    onClose();
  };

  return (
    <ModalShell
      title="Nuevo Seguimiento de Cliente"
      subtitle="Registra y edita el contacto continuo que se realiza con el cliente"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-sm">
        <label className="block">
          <span className="text-xs font-medium text-slate-700">Cliente</span>
          <select
            required
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
            className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
          >
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} — +51 {c.phone} (
                {c.channel === 'mayorista' ? 'Mayorista' : 'Minorista'})
              </option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-700">Etapa</span>
            <select
              value={stage}
              onChange={(e) => setStage(e.target.value as FollowUpStage)}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
            >
              <option value="Por Contactar">Por Contactar</option>
              <option value="Contactado">Contactado</option>
              <option value="Cotización Enviada">Cotización Enviada</option>
              <option value="En Negociación">En Negociación</option>
              <option value="Pedido Cerrado">Pedido Cerrado</option>
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-700">
              Medio de Contacto
            </span>
            <select
              value={contactMethod}
              onChange={(e) =>
                setContactMethod(e.target.value as ContactMethod)
              }
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
            >
              <option value="WhatsApp">WhatsApp</option>
              <option value="Llamada">Llamada</option>
              <option value="Visita en Tienda">Visita en Tienda</option>
              <option value="Correo">Correo</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-700">
              N° de Contactos
            </span>
            <input
              type="number"
              min="0"
              value={contactCount}
              onChange={(e) => setContactCount(e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg font-mono tabular-nums"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-700">
              Último Contacto
            </span>
            <input
              type="date"
              value={lastContactDate}
              onChange={(e) => setLastContactDate(e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg font-mono text-xs"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-700">
              Próximo Contacto
            </span>
            <input
              type="date"
              value={nextContactDate}
              onChange={(e) => setNextContactDate(e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg font-mono text-xs"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-700">
              Promoción Ofrecida
            </span>
            <select
              value={promotionId}
              onChange={(e) => setPromotionId(e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
            >
              <option value="">Sin promoción específica</option>
              {promotions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.title}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-700">
              Asesor Responsable
            </span>
            <input
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
          </label>
        </div>

        <label className="block">
          <span className="text-xs font-medium text-slate-700">
            Detalle del Contacto Seguido
          </span>
          <textarea
            rows={3}
            required
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ej. Se llamó hoy y pidió cotización por 2 docenas..."
            className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg"
          />
        </label>

        <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-orange-600 text-white text-xs font-medium hover:bg-orange-700"
          >
            Guardar Seguimiento
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
