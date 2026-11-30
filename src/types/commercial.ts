export type ChannelType = 'mayorista' | 'minorista' | 'ambos';

export type ClientChannel = 'mayorista' | 'minorista';

export type PromotionStatus = 'Activa' | 'Programada' | 'Vencida';

export type AlertStatus = 'Pendiente' | 'Enviada';

export interface Client {
  id: string;
  name: string;
  contactPerson: string;
  docType: 'RUC' | 'DNI';
  docNumber: string;
  phone: string; // Peruvian WhatsApp number e.g. "979441820"
  cityDistrict: string;
  channel: ClientChannel;
  category: string;
  totalPurchasedPEN: number;
  notes: string;
}

export interface Promotion {
  id: string;
  code: string;
  title: string;
  description: string;
  channel: ChannelType;
  discountPct: number;
  minUnits: number;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
}

export interface WhatsAppAlert {
  id: string;
  clientId: string;
  promotionId: string;
  reason: string;
  customMessage?: string;
  status: AlertStatus;
  scheduledDate: string; // YYYY-MM-DD
  sentAt?: string; // ISO or formatted timestamp
}

export type FollowUpStage =
  | 'Por Contactar'
  | 'Contactado'
  | 'Cotización Enviada'
  | 'En Negociación'
  | 'Pedido Cerrado';

export type ContactMethod =
  | 'WhatsApp'
  | 'Llamada'
  | 'Visita en Tienda'
  | 'Correo';

export interface ClientFollowUp {
  id: string;
  clientId: string;
  promotionId?: string;
  contactMethod: ContactMethod;
  stage: FollowUpStage;
  contactCount: number;
  lastContactDate: string; // YYYY-MM-DD
  nextContactDate: string; // YYYY-MM-DD
  assignedTo: string;
  notes: string;
}

export type ActiveTab =
  | 'inicio'
  | 'dashboard'
  | 'clientes'
  | 'seguimiento'
  | 'promociones'
  | 'alertas';
