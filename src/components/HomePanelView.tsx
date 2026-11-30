import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  MessageCircle,
  Phone,
  PhoneForwarded,
  Tag,
  UserPlus,
  Users,
} from 'lucide-react';
import { CONEY_LOGO_PATH } from '../data/initialData';
import {
  ActiveTab,
  Client,
  ClientChannel,
  Promotion,
} from '../types/commercial';
import {
  channelLabel,
  formatShortDate,
  getPromotionStatus,
  normalizePeruPhone,
} from '../utils/formatters';

interface HomePanelViewProps {
  clientsCount: number;
  followUpsCount: number;
  pendingAlertsCount: number;
  promotions: Promotion[];
  onSelfRegister: (
    name: string,
    phone: string,
    channel: ClientChannel
  ) => { client: Client; alertsCreated: number; isExisting: boolean };
  onNavigate: (tab: ActiveTab) => void;
}

export function HomePanelView({
  clientsCount,
  followUpsCount,
  pendingAlertsCount,
  promotions,
  onSelfRegister,
  onNavigate,
}: HomePanelViewProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [channel, setChannel] = useState<ClientChannel>('minorista');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    client: Client;
    alertsCreated: number;
    isExisting: boolean;
  } | null>(null);

  const activePromotions = promotions.filter(
    (p) => getPromotionStatus(p.startDate, p.endDate) === 'Activa'
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedName = name.trim();
    const digits = phone.replace(/\D/g, '');

    if (trimmedName.length < 2) {
      setErrorMsg('Por favor ingresa tu nombre o el nombre de tu tienda.');
      return;
    }

    if (digits.length < 9) {
      setErrorMsg(
        'Ingresa un número de WhatsApp válido de 9 dígitos (ejemplo: 979441820).'
      );
      return;
    }

    const result = onSelfRegister(trimmedName, phone, channel);
    setConfirmation(result);
    setName('');
    setPhone('');
  };

  return (
    <div className="space-y-6">
      {/* Main Hero Self-Registration Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left 7 Cols: Dominant Self-Registration Panel */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-4 pb-6 border-b border-slate-100">
              <div className="h-16 w-16 sm:h-20 sm:w-20 shrink-0 rounded-xl border border-slate-200 bg-white p-1.5 flex items-center justify-center overflow-hidden">
                <img
                  src={CONEY_LOGO_PATH}
                  alt="Logo Jugueterías Coney - 11 años en Chiclayo"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-orange-700">
                  Jugueterías Coney · 11 años en Chiclayo
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mt-0.5 text-balance">
                  Regístrate para recibir nuestras promociones por WhatsApp
                </h2>
              </div>
            </div>

            {confirmation ? (
              <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50/70 p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h3 className="font-display text-lg font-bold text-slate-900">
                      {confirmation.isExisting
                        ? `¡Qué gusto verte de nuevo, ${confirmation.client.name}!`
                        : `¡Bienvenido a Jugueterías Coney, ${confirmation.client.name}!`}
                    </h3>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      Tu número{' '}
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        +{normalizePeruPhone(confirmation.client.phone)}
                      </span>{' '}
                      quedó agregado automáticamente en nuestra cartera de clientes (
                      {confirmation.client.channel === 'mayorista'
                        ? 'Al por Mayor'
                        : 'Al por Menor'}
                      ).
                    </p>
                    {confirmation.alertsCreated > 0 && (
                      <p className="text-xs font-medium text-emerald-800 pt-1">
                        Se programaron {confirmation.alertsCreated}{' '}
                        {confirmation.alertsCreated === 1
                          ? 'alerta WhatsApp'
                          : 'alertas WhatsApp'}{' '}
                        con las promociones vigentes de hoy.
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setConfirmation(null)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-orange-600 text-white text-sm font-medium hover:bg-orange-700 transition-colors"
                  >
                    <UserPlus className="h-4 w-4" />
                    <span>Registrar otro cliente</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('clientes')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors"
                  >
                    <span>Ver en Cartera de Clientes</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('alertas')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-emerald-200 bg-white text-emerald-800 text-sm font-medium hover:bg-emerald-50 transition-colors"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Ir a Alertas WSP</span>
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                <p className="text-sm text-slate-600">
                  Déjanos solo tu nombre y tu número de WhatsApp. Tu registro entra automáticamente a nuestro sistema para avisarte cuando lancemos descuentos y campañas.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block">
                    <span className="text-xs font-semibold text-slate-700">
                      1. Tu Nombre completo o Tienda *
                    </span>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ej. María Pérez / Bazar Sol"
                      className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500 focus:bg-white"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-semibold text-slate-700">
                      2. Tu Número de WhatsApp *
                    </span>
                    <div className="mt-1.5 relative">
                      <Phone className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="979 441 820"
                        className="w-full pl-10 pr-3.5 py-2.5 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500 focus:bg-white tabular-nums"
                      />
                    </div>
                  </label>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-slate-600">
                    Modalidad de compra (opcional)
                  </span>
                  <div
                    className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
                    role="group"
                    aria-label="Seleccionar modalidad de compra"
                  >
                    <button
                      type="button"
                      onClick={() => setChannel('minorista')}
                      className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        channel === 'minorista'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Al por Menor (Regalos)
                    </button>
                    <button
                      type="button"
                      onClick={() => setChannel('mayorista')}
                      className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        channel === 'mayorista'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Al por Mayor (Negocio)
                    </button>
                  </div>
                </div>

                {errorMsg && (
                  <p className="text-xs font-medium text-rose-600">{errorMsg}</p>
                )}

                <div className="pt-1">
                  <button
                    type="submit"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-orange-600 text-white text-sm font-semibold hover:bg-orange-700 active:bg-orange-800 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
                  >
                    <UserPlus className="h-4 w-4 shrink-0" />
                    <span>Registrarme y recibir alertas WSP</span>
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Quick Staff Shortcuts inside bottom of left panel */}
          <div className="mt-8 pt-5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => onNavigate('clientes')}
              className="text-left p-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors flex items-center justify-between gap-2"
            >
              <div>
                <p className="text-xs text-slate-500">Cartera Editable</p>
                <p className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                  {clientsCount} clientes
                </p>
              </div>
              <Users className="h-4 w-4 text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('seguimiento')}
              className="text-left p-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors flex items-center justify-between gap-2"
            >
              <div>
                <p className="text-xs text-slate-500">Seguimiento</p>
                <p className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                  {followUpsCount} activos
                </p>
              </div>
              <PhoneForwarded className="h-4 w-4 text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('promociones')}
              className="text-left p-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors flex items-center justify-between gap-2"
            >
              <div>
                <p className="text-xs text-slate-500">Promociones</p>
                <p className="font-mono text-base font-semibold text-emerald-700 tabular-nums">
                  {activePromotions.length} vigentes
                </p>
              </div>
              <Tag className="h-4 w-4 text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('alertas')}
              className="text-left p-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors flex items-center justify-between gap-2"
            >
              <div>
                <p className="text-xs text-slate-500">Alertas WSP</p>
                <p className="font-mono text-base font-semibold text-orange-600 tabular-nums">
                  {pendingAlertsCount} pendientes
                </p>
              </div>
              <MessageCircle className="h-4 w-4 text-slate-400 shrink-0" />
            </button>
          </div>
        </section>

        {/* Right 5 Cols: Active Promotions Board */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Promociones Vigentes Hoy
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Beneficios disponibles al registrarte por WhatsApp
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('promociones')}
              className="text-xs font-medium text-orange-600 hover:text-orange-700 whitespace-nowrap shrink-0"
            >
              Editar fechas →
            </button>
          </div>

          <div className="divide-y divide-slate-100 flex-1">
            {activePromotions.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No hay promociones activas para la fecha actual.
              </div>
            ) : (
              activePromotions.map((promo) => (
                <div key={promo.id} className="p-5 space-y-1.5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-xs font-semibold text-orange-700">
                      {promo.code} · -{promo.discountPct}%
                    </span>
                    <span
                      className={`text-xs font-medium ${
                        promo.channel === 'mayorista'
                          ? 'text-violet-700'
                          : promo.channel === 'minorista'
                            ? 'text-orange-700'
                            : 'text-slate-700'
                      }`}
                    >
                      {channelLabel(promo.channel)}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">
                    {promo.title}
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {promo.description}
                  </p>
                  <p className="font-mono text-xs text-slate-500 tabular-nums pt-0.5">
                    Válido del {formatShortDate(promo.startDate)} al{' '}
                    {formatShortDate(promo.endDate)} · Desde {promo.minUnits}{' '}
                    unid.
                  </p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
