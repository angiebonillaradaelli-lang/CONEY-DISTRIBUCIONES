import { useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_WSP_TEMPLATE,
  INITIAL_ALERTS,
  INITIAL_CLIENTS,
  INITIAL_FOLLOWUPS,
  INITIAL_PROMOTIONS,
} from '../data/initialData';
import { OperationType, db, handleFirestoreError } from '../firebase';
import {
  Client,
  ClientChannel,
  ClientFollowUp,
  Promotion,
  WhatsAppAlert,
} from '../types/commercial';
import {
  TODAY_ISO,
  getPromotionStatus,
  normalizePeruPhone,
} from '../utils/formatters';

export interface CorporateSession {
  token: string;
  email: string;
  displayName: string;
}

interface AppState {
  clients: Client[];
  promotions: Promotion[];
  alerts: WhatsAppAlert[];
  followUps: ClientFollowUp[];
  wspTemplate: string;
  webhookUrl: string;
}

const EMPTY_STATE: AppState = {
  clients: [],
  promotions: [],
  alerts: [],
  followUps: [],
  wspTemplate: DEFAULT_WSP_TEMPLATE,
  webhookUrl: '',
};

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  return cleaned || `id-${Date.now()}`;
}

function clampStr(val: string | undefined, max: number, fallback = ''): string {
  const str = (val ?? fallback).trim();
  return str.slice(0, max);
}

function sanitizeClientPayload(
  client: Client,
  uid: string
): Omit<Client, 'id'> & { id: string; ownerId: string } {
  const safeName = clampStr(client.name, 160, 'Cliente Coney') || 'Cliente Coney';
  const rawPhone = clampStr(client.phone, 24, '999999999');
  const safePhone = rawPhone.length >= 6 ? rawPhone : '999999999';
  return {
    id: sanitizeId(client.id),
    ownerId: uid,
    name: safeName,
    contactPerson: clampStr(client.contactPerson, 120, safeName),
    docType: client.docType === 'RUC' ? 'RUC' : 'DNI',
    docNumber: clampStr(client.docNumber, 32),
    phone: safePhone,
    cityDistrict: clampStr(client.cityDistrict, 120, 'Chiclayo'),
    channel: client.channel === 'mayorista' ? 'mayorista' : 'minorista',
    category: clampStr(client.category, 80, 'Minorista Ocasional'),
    totalPurchasedPEN: Math.min(
      100000000,
      Math.max(0, Number(client.totalPurchasedPEN) || 0)
    ),
    notes: clampStr(client.notes, 1000),
  };
}

function sanitizePromotionPayload(
  promo: Promotion,
  uid: string
): Omit<Promotion, 'id'> & { id: string; ownerId: string } {
  return {
    id: sanitizeId(promo.id),
    ownerId: uid,
    code: clampStr(promo.code, 40, 'PROMO') || 'PROMO',
    title: clampStr(promo.title, 160, 'Promoción Coney') || 'Promoción Coney',
    description: clampStr(promo.description, 1000),
    channel:
      promo.channel === 'mayorista' || promo.channel === 'minorista'
        ? promo.channel
        : 'ambos',
    discountPct: Math.min(100, Math.max(0, Number(promo.discountPct) || 0)),
    minUnits: Math.min(1000000, Math.max(1, Number(promo.minUnits) || 1)),
    startDate: ISO_DATE_RE.test(promo.startDate) ? promo.startDate : TODAY_ISO,
    endDate: ISO_DATE_RE.test(promo.endDate) ? promo.endDate : TODAY_ISO,
  };
}

function sanitizeFollowUpPayload(
  followUp: ClientFollowUp,
  uid: string
): Omit<ClientFollowUp, 'id' | 'promotionId'> & {
  id: string;
  ownerId: string;
  promotionId?: string;
} {
  const validMethod =
    followUp.contactMethod === 'Llamada' ||
    followUp.contactMethod === 'Visita en Tienda' ||
    followUp.contactMethod === 'Correo'
      ? followUp.contactMethod
      : 'WhatsApp';

  const validStage =
    followUp.stage === 'Contactado' ||
    followUp.stage === 'Cotización Enviada' ||
    followUp.stage === 'En Negociación' ||
    followUp.stage === 'Pedido Cerrado'
      ? followUp.stage
      : 'Por Contactar';

  const base: Omit<ClientFollowUp, 'id' | 'promotionId'> & {
    id: string;
    ownerId: string;
    promotionId?: string;
  } = {
    id: sanitizeId(followUp.id),
    ownerId: uid,
    clientId: sanitizeId(followUp.clientId),
    contactMethod: validMethod,
    stage: validStage,
    contactCount: Math.min(10000, Math.max(0, Number(followUp.contactCount) || 0)),
    lastContactDate: ISO_DATE_RE.test(followUp.lastContactDate)
      ? followUp.lastContactDate
      : TODAY_ISO,
    nextContactDate: ISO_DATE_RE.test(followUp.nextContactDate)
      ? followUp.nextContactDate
      : TODAY_ISO,
    assignedTo: clampStr(followUp.assignedTo, 100, 'Sin asignar'),
    notes: clampStr(followUp.notes, 1000),
  };

  if (followUp.promotionId) {
    base.promotionId = sanitizeId(followUp.promotionId);
  }
  return base;
}

function sanitizeAlertPayload(
  alert: WhatsAppAlert,
  uid: string
): Omit<WhatsAppAlert, 'id' | 'customMessage' | 'sentAt'> & {
  id: string;
  ownerId: string;
  customMessage?: string;
  sentAt?: string;
} {
  const base: Omit<WhatsAppAlert, 'id' | 'customMessage' | 'sentAt'> & {
    id: string;
    ownerId: string;
    customMessage?: string;
    sentAt?: string;
  } = {
    id: sanitizeId(alert.id),
    ownerId: uid,
    clientId: sanitizeId(alert.clientId),
    promotionId: sanitizeId(alert.promotionId),
    reason: clampStr(alert.reason, 240, 'Alerta promocional'),
    status: alert.status === 'Enviada' ? 'Enviada' : 'Pendiente',
    scheduledDate: ISO_DATE_RE.test(alert.scheduledDate)
      ? alert.scheduledDate
      : TODAY_ISO,
  };

  if (alert.customMessage) {
    base.customMessage = clampStr(alert.customMessage, 1200);
  }
  if (alert.sentAt) {
    base.sentAt = clampStr(alert.sentAt, 60);
  }
  return base;
}

export function useCommercialStore(
  user: User | null,
  corporateSession: CorporateSession | null
) {
  const [state, setState] = useState<AppState>(EMPTY_STATE);
  const [loading, setLoading] = useState<boolean>(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);
  const settingsTimerRef = useRef<number | null>(null);
  const corporateSyncTimerRef = useRef<number | null>(null);

  if (fatalError) {
    throw fatalError;
  }

  const uid = user && user.emailVerified ? user.uid : null;
  const corpToken = !uid && corporateSession ? corporateSession.token : null;

  const reportError = (
    err: unknown,
    operation: OperationType,
    path: string | null
  ) => {
    try {
      handleFirestoreError(err, operation, path);
    } catch (wrapped) {
      setFatalError(wrapped instanceof Error ? wrapped : new Error(String(err)));
    }
  };

  // Load workspace for Corporate session
  useEffect(() => {
    if (!corpToken) return;
    let cancelled = false;
    setLoading(true);

    void (async () => {
      try {
        const res = await fetch('/api/corporate-workspace', {
          headers: { Authorization: `Bearer ${corpToken}` },
        });
        if (!res.ok) {
          throw new Error('No se pudo cargar la cartera corporativa.');
        }
        const data = (await res.json()) as Partial<AppState>;
        if (!cancelled) {
          setState({
            clients: Array.isArray(data.clients) ? data.clients : INITIAL_CLIENTS,
            promotions: Array.isArray(data.promotions)
              ? data.promotions
              : INITIAL_PROMOTIONS,
            alerts: Array.isArray(data.alerts) ? data.alerts : INITIAL_ALERTS,
            followUps: Array.isArray(data.followUps)
              ? data.followUps
              : INITIAL_FOLLOWUPS,
            wspTemplate: data.wspTemplate || DEFAULT_WSP_TEMPLATE,
            webhookUrl: data.webhookUrl || '',
          });
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setState({
            clients: INITIAL_CLIENTS,
            promotions: INITIAL_PROMOTIONS,
            alerts: INITIAL_ALERTS,
            followUps: INITIAL_FOLLOWUPS,
            wspTemplate: DEFAULT_WSP_TEMPLATE,
            webhookUrl: '',
          });
          setLoading(false);
          console.error(err);
        }
      }
    })();

    return () => {
      cancelled = true;
      if (corporateSyncTimerRef.current) {
        window.clearTimeout(corporateSyncTimerRef.current);
      }
    };
  }, [corpToken]);

  const updateCorporateState = (updater: (prev: AppState) => AppState) => {
    setState((prev) => {
      const next = updater(prev);
      if (corpToken) {
        if (corporateSyncTimerRef.current) {
          window.clearTimeout(corporateSyncTimerRef.current);
        }
        corporateSyncTimerRef.current = window.setTimeout(() => {
          void fetch('/api/corporate-workspace', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${corpToken}`,
            },
            body: JSON.stringify(next),
          }).catch((err) => {
            console.error('Error sincronizando cartera corporativa:', err);
          });
        }, 250);
      }
      return next;
    });
  };

  // Load workspace for Firebase verified user
  useEffect(() => {
    if (corpToken) return;
    if (!uid || !user) {
      setState(EMPTY_STATE);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    const userDocRef = doc(db, 'users', uid);
    const settingsDocRef = doc(db, 'users', uid, 'settings', 'main');

    const bootstrapAndListen = async () => {
      try {
        const userSnap = await getDoc(userDocRef);
        if (!userSnap.exists()) {
          await setDoc(userDocRef, {
            uid,
            email: clampStr(user.email ?? 'usuario@coney.pe', 254, 'usuario@coney.pe'),
            displayName: clampStr(
              user.displayName || user.email?.split('@')[0] || 'Administrador Coney',
              120,
              'Administrador Coney'
            ),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        const settingsSnap = await getDoc(settingsDocRef);
        if (!settingsSnap.exists()) {
          const batch = writeBatch(db);
          batch.set(settingsDocRef, {
            ownerId: uid,
            wspTemplate: DEFAULT_WSP_TEMPLATE.slice(0, 1000),
            webhookUrl: '',
            seeded: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          for (const c of INITIAL_CLIENTS) {
            const payload = sanitizeClientPayload(c, uid);
            batch.set(doc(db, 'users', uid, 'clients', payload.id), {
              ...payload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          for (const p of INITIAL_PROMOTIONS) {
            const payload = sanitizePromotionPayload(p, uid);
            batch.set(doc(db, 'users', uid, 'promotions', payload.id), {
              ...payload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          for (const f of INITIAL_FOLLOWUPS) {
            const payload = sanitizeFollowUpPayload(f, uid);
            batch.set(doc(db, 'users', uid, 'followUps', payload.id), {
              ...payload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          for (const a of INITIAL_ALERTS) {
            const payload = sanitizeAlertPayload(a, uid);
            batch.set(doc(db, 'users', uid, 'alerts', payload.id), {
              ...payload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          await batch.commit();
        }
      } catch (err) {
        if (!cancelled) {
          reportError(err, OperationType.WRITE, `users/${uid}`);
        }
        return;
      }

      if (cancelled) return;

      const unsubSettings = onSnapshot(
        settingsDocRef,
        (snap) => {
          if (snap.exists()) {
            const data = snap.data();
            setState((prev) => ({
              ...prev,
              wspTemplate:
                typeof data.wspTemplate === 'string' && data.wspTemplate
                  ? data.wspTemplate
                  : DEFAULT_WSP_TEMPLATE,
              webhookUrl:
                typeof data.webhookUrl === 'string' ? data.webhookUrl : '',
            }));
          }
        },
        (err) => reportError(err, OperationType.GET, `users/${uid}/settings/main`)
      );

      const clientsQuery = query(
        collection(db, 'users', uid, 'clients'),
        where('ownerId', '==', uid)
      );
      const unsubClients = onSnapshot(
        clientsQuery,
        (snap) => {
          const items = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              name: String(data.name ?? ''),
              contactPerson: String(data.contactPerson ?? ''),
              docType: data.docType === 'RUC' ? 'RUC' : 'DNI',
              docNumber: String(data.docNumber ?? ''),
              phone: String(data.phone ?? ''),
              cityDistrict: String(data.cityDistrict ?? ''),
              channel: data.channel === 'mayorista' ? 'mayorista' : 'minorista',
              category: String(data.category ?? ''),
              totalPurchasedPEN: Number(data.totalPurchasedPEN ?? 0),
              notes: String(data.notes ?? ''),
            } satisfies Client;
          });
          setState((prev) => ({ ...prev, clients: items }));
          setLoading(false);
        },
        (err) => reportError(err, OperationType.LIST, `users/${uid}/clients`)
      );

      const promosQuery = query(
        collection(db, 'users', uid, 'promotions'),
        where('ownerId', '==', uid)
      );
      const unsubPromos = onSnapshot(
        promosQuery,
        (snap) => {
          const items = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              code: String(data.code ?? ''),
              title: String(data.title ?? ''),
              description: String(data.description ?? ''),
              channel:
                data.channel === 'mayorista' || data.channel === 'minorista'
                  ? data.channel
                  : 'ambos',
              discountPct: Number(data.discountPct ?? 0),
              minUnits: Number(data.minUnits ?? 1),
              startDate: String(data.startDate ?? TODAY_ISO),
              endDate: String(data.endDate ?? TODAY_ISO),
            } satisfies Promotion;
          });
          setState((prev) => ({ ...prev, promotions: items }));
        },
        (err) => reportError(err, OperationType.LIST, `users/${uid}/promotions`)
      );

      const followUpsQuery = query(
        collection(db, 'users', uid, 'followUps'),
        where('ownerId', '==', uid)
      );
      const unsubFollowUps = onSnapshot(
        followUpsQuery,
        (snap) => {
          const items = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              clientId: String(data.clientId ?? ''),
              promotionId: data.promotionId ? String(data.promotionId) : undefined,
              contactMethod: data.contactMethod as ClientFollowUp['contactMethod'],
              stage: data.stage as ClientFollowUp['stage'],
              contactCount: Number(data.contactCount ?? 0),
              lastContactDate: String(data.lastContactDate ?? TODAY_ISO),
              nextContactDate: String(data.nextContactDate ?? TODAY_ISO),
              assignedTo: String(data.assignedTo ?? ''),
              notes: String(data.notes ?? ''),
            } satisfies ClientFollowUp;
          });
          setState((prev) => ({ ...prev, followUps: items }));
        },
        (err) => reportError(err, OperationType.LIST, `users/${uid}/followUps`)
      );

      const alertsQuery = query(
        collection(db, 'users', uid, 'alerts'),
        where('ownerId', '==', uid)
      );
      const unsubAlerts = onSnapshot(
        alertsQuery,
        (snap) => {
          const items = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              clientId: String(data.clientId ?? ''),
              promotionId: String(data.promotionId ?? ''),
              reason: String(data.reason ?? ''),
              customMessage: data.customMessage
                ? String(data.customMessage)
                : undefined,
              status: data.status === 'Enviada' ? 'Enviada' : 'Pendiente',
              scheduledDate: String(data.scheduledDate ?? TODAY_ISO),
              sentAt: data.sentAt ? String(data.sentAt) : undefined,
            } satisfies WhatsAppAlert;
          });
          setState((prev) => ({ ...prev, alerts: items }));
        },
        (err) => reportError(err, OperationType.LIST, `users/${uid}/alerts`)
      );

      return () => {
        unsubSettings();
        unsubClients();
        unsubPromos();
        unsubFollowUps();
        unsubAlerts();
      };
    };

    let cleanupListeners: (() => void) | undefined;
    void bootstrapAndListen().then((cleanup) => {
      if (cancelled && cleanup) cleanup();
      else cleanupListeners = cleanup;
    });

    return () => {
      cancelled = true;
      if (cleanupListeners) cleanupListeners();
      if (settingsTimerRef.current) {
        window.clearTimeout(settingsTimerRef.current);
      }
    };
  }, [uid, user, corpToken]);

  // Clients CRUD
  const addClient = (client: Omit<Client, 'id'>) => {
    const id = `cli-${Date.now()}`;
    if (corpToken) {
      updateCorporateState((prev) => ({
        ...prev,
        clients: [{ ...client, id }, ...prev.clients],
      }));
      return id;
    }
    if (!uid) return id;

    const payload = sanitizeClientPayload({ ...client, id }, uid);
    void (async () => {
      try {
        await setDoc(doc(db, 'users', uid, 'clients', payload.id), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        reportError(err, OperationType.CREATE, `users/${uid}/clients/${payload.id}`);
      }
    })();
    return payload.id;
  };

  const registerSelfClient = (
    rawName: string,
    rawPhone: string,
    channel: ClientChannel = 'minorista'
  ): { client: Client; alertsCreated: number; isExisting: boolean } => {
    const cleanName = clampStr(rawName, 160, 'Cliente Coney') || 'Cliente Coney';
    const digitsOnly = rawPhone.replace(/\D/g, '');
    const cleanPhone =
      digitsOnly.startsWith('51') && digitsOnly.length > 9
        ? digitsOnly.slice(2)
        : digitsOnly;
    const normalizedTarget = normalizePeruPhone(cleanPhone);

    const existing = state.clients.find(
      (c) => normalizePeruPhone(c.phone) === normalizedTarget
    );

    const targetClient: Client = existing
      ? {
          ...existing,
          name: cleanName || existing.name,
          contactPerson: cleanName || existing.contactPerson,
        }
      : {
          id: `cli-${Date.now()}`,
          name: cleanName,
          contactPerson: cleanName,
          docType: 'DNI',
          docNumber: 'Por completar',
          phone: cleanPhone.length >= 6 ? cleanPhone.slice(0, 24) : '999999999',
          cityDistrict: 'Chiclayo',
          channel,
          category:
            channel === 'mayorista'
              ? 'Mayorista Emprendedor'
              : 'Minorista Ocasional',
          totalPurchasedPEN: 0,
          notes: 'Auto-registro desde Panel Principal',
        };

    const activePromos = state.promotions.filter(
      (p) =>
        getPromotionStatus(p.startDate, p.endDate) === 'Activa' &&
        (p.channel === 'ambos' || p.channel === targetClient.channel)
    );

    const existingPromoIds = new Set(
      state.alerts
        .filter(
          (a) => a.clientId === targetClient.id && a.status === 'Pendiente'
        )
        .map((a) => a.promotionId)
    );

    const newAlerts: WhatsAppAlert[] = activePromos
      .filter((p) => !existingPromoIds.has(p.id))
      .map((promo, idx) => ({
        id: sanitizeId(`wsp-${Date.now()}-${idx}-${targetClient.id}`),
        clientId: targetClient.id,
        promotionId: promo.id,
        reason: 'Auto-registro desde Panel Principal',
        status: 'Pendiente',
        scheduledDate: TODAY_ISO,
      }));

    const hasFollowUp = state.followUps.some(
      (f) => f.clientId === targetClient.id
    );
    const newFollowUp: ClientFollowUp[] = hasFollowUp
      ? []
      : [
          {
            id: sanitizeId(`seg-${Date.now()}`),
            clientId: targetClient.id,
            promotionId: activePromos[0]?.id,
            contactMethod: 'WhatsApp',
            stage: 'Por Contactar',
            contactCount: 0,
            lastContactDate: TODAY_ISO,
            nextContactDate: TODAY_ISO,
            assignedTo:
              targetClient.channel === 'mayorista'
                ? 'Diego Morales'
                : 'Lucía Paredes',
            notes:
              'Cliente auto-registrado desde el Panel Principal. Enviar catálogo y promociones vigentes.',
          },
        ];

    if (corpToken) {
      updateCorporateState((prev) => ({
        ...prev,
        clients: existing
          ? prev.clients.map((c) => (c.id === existing.id ? targetClient : c))
          : [targetClient, ...prev.clients],
        alerts: [...newAlerts, ...prev.alerts],
        followUps: [...newFollowUp, ...prev.followUps],
      }));
    } else if (uid) {
      void (async () => {
        try {
          const batch = writeBatch(db);
          const clientRef = doc(db, 'users', uid, 'clients', targetClient.id);
          const clientPayload = sanitizeClientPayload(targetClient, uid);
          if (existing) {
            batch.update(clientRef, {
              name: clientPayload.name,
              contactPerson: clientPayload.contactPerson,
              updatedAt: serverTimestamp(),
            });
          } else {
            batch.set(clientRef, {
              ...clientPayload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          for (const alert of newAlerts) {
            const alertPayload = sanitizeAlertPayload(alert, uid);
            batch.set(doc(db, 'users', uid, 'alerts', alertPayload.id), {
              ...alertPayload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          for (const fu of newFollowUp) {
            const fuPayload = sanitizeFollowUpPayload(fu, uid);
            batch.set(doc(db, 'users', uid, 'followUps', fuPayload.id), {
              ...fuPayload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          await batch.commit();
        } catch (err) {
          reportError(
            err,
            OperationType.WRITE,
            `users/${uid}/clients/${targetClient.id}`
          );
        }
      })();
    }

    return {
      client: targetClient,
      alertsCreated: newAlerts.length,
      isExisting: Boolean(existing),
    };
  };

  const updateClient = (id: string, patch: Partial<Client>) => {
    if (corpToken) {
      updateCorporateState((prev) => ({
        ...prev,
        clients: prev.clients.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      }));
      return;
    }
    if (!uid) return;
    const current = state.clients.find((c) => c.id === id);
    if (!current) return;

    const merged = sanitizeClientPayload({ ...current, ...patch, id }, uid);
    const updateData = {
      name: merged.name,
      contactPerson: merged.contactPerson,
      docType: merged.docType,
      docNumber: merged.docNumber,
      phone: merged.phone,
      cityDistrict: merged.cityDistrict,
      channel: merged.channel,
      category: merged.category,
      totalPurchasedPEN: merged.totalPurchasedPEN,
      notes: merged.notes,
      updatedAt: serverTimestamp(),
    };

    void (async () => {
      try {
        await updateDoc(doc(db, 'users', uid, 'clients', id), updateData);
      } catch (err) {
        reportError(err, OperationType.UPDATE, `users/${uid}/clients/${id}`);
      }
    })();
  };

  const deleteClient = (id: string) => {
    if (corpToken) {
      updateCorporateState((prev) => ({
        ...prev,
        clients: prev.clients.filter((c) => c.id !== id),
        alerts: prev.alerts.filter((a) => a.clientId !== id),
        followUps: prev.followUps.filter((f) => f.clientId !== id),
      }));
      return;
    }
    if (!uid) return;
    void (async () => {
      try {
        const batch = writeBatch(db);
        batch.delete(doc(db, 'users', uid, 'clients', id));
        for (const a of state.alerts.filter((al) => al.clientId === id)) {
          batch.delete(doc(db, 'users', uid, 'alerts', a.id));
        }
        for (const f of state.followUps.filter((fu) => fu.clientId === id)) {
          batch.delete(doc(db, 'users', uid, 'followUps', f.id));
        }
        await batch.commit();
      } catch (err) {
        reportError(err, OperationType.DELETE, `users/${uid}/clients/${id}`);
      }
    })();
  };

  // Promotions CRUD
  const addPromotion = (promo: Omit<Promotion, 'id'>) => {
    const id = `promo-${Date.now()}`;
    if (corpToken) {
      updateCorporateState((prev) => ({
        ...prev,
        promotions: [{ ...promo, id }, ...prev.promotions],
      }));
      return id;
    }
    if (!uid) return id;
    const payload = sanitizePromotionPayload({ ...promo, id }, uid);
    void (async () => {
      try {
        await setDoc(doc(db, 'users', uid, 'promotions', payload.id), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        reportError(
          err,
          OperationType.CREATE,
          `users/${uid}/promotions/${payload.id}`
        );
      }
    })();
    return payload.id;
  };

  const updatePromotion = (id: string, patch: Partial<Promotion>) => {
    if (corpToken) {
      updateCorporateState((prev) => ({
        ...prev,
        promotions: prev.promotions.map((p) =>
          p.id === id ? { ...p, ...patch } : p
        ),
      }));
      return;
    }
    if (!uid) return;
    const current = state.promotions.find((p) => p.id === id);
    if (!current) return;

    const merged = sanitizePromotionPayload({ ...current, ...patch, id }, uid);
    void (async () => {
      try {
        await updateDoc(doc(db, 'users', uid, 'promotions', id), {
          code: merged.code,
          title: merged.title,
          description: merged.description,
          channel: merged.channel,
          discountPct: merged.discountPct,
          minUnits: merged.minUnits,
          startDate: merged.startDate,
          endDate: merged.endDate,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        reportError(err, OperationType.UPDATE, `users/${uid}/promotions/${id}`);
      }
    })();
  };

  const deletePromotion = (id: string) => {
    if (corpToken) {
      updateCorporateState((prev) => ({
        ...prev,
        promotions: prev.promotions.filter((p) => p.id !== id),
        alerts: prev.alerts.filter((a) => a.promotionId !== id),
        followUps: prev.followUps.map((f) =>
          f.promotionId === id ? { ...f, promotionId: undefined } : f
        ),
      }));
      return;
    }
    if (!uid) return;
    void (async () => {
      try {
        const batch = writeBatch(db);
        batch.delete(doc(db, 'users', uid, 'promotions', id));
        for (const a of state.alerts.filter((al) => al.promotionId === id)) {
          batch.delete(doc(db, 'users', uid, 'alerts', a.id));
        }
        for (const f of state.followUps.filter((fu) => fu.promotionId === id)) {
          batch.update(doc(db, 'users', uid, 'followUps', f.id), {
            promotionId: deleteField(),
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
      } catch (err) {
        reportError(err, OperationType.DELETE, `users/${uid}/promotions/${id}`);
      }
    })();
  };

  // Follow-ups CRUD
  const addFollowUp = (followUp: Omit<ClientFollowUp, 'id'>) => {
    const id = `seg-${Date.now()}`;
    if (corpToken) {
      updateCorporateState((prev) => ({
        ...prev,
        followUps: [{ ...followUp, id }, ...prev.followUps],
      }));
      return id;
    }
    if (!uid) return id;
    const payload = sanitizeFollowUpPayload({ ...followUp, id }, uid);
    void (async () => {
      try {
        await setDoc(doc(db, 'users', uid, 'followUps', payload.id), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        reportError(
          err,
          OperationType.CREATE,
          `users/${uid}/followUps/${payload.id}`
        );
      }
    })();
    return payload.id;
  };

  const updateFollowUp = (id: string, patch: Partial<ClientFollowUp>) => {
    if (corpToken) {
      updateCorporateState((prev) => ({
        ...prev,
        followUps: prev.followUps.map((f) =>
          f.id === id ? { ...f, ...patch } : f
        ),
      }));
      return;
    }
    if (!uid) return;
    const current = state.followUps.find((f) => f.id === id);
    if (!current) return;

    const merged = sanitizeFollowUpPayload({ ...current, ...patch, id }, uid);
    void (async () => {
      try {
        await updateDoc(doc(db, 'users', uid, 'followUps', id), {
          clientId: merged.clientId,
          promotionId: merged.promotionId ? merged.promotionId : deleteField(),
          contactMethod: merged.contactMethod,
          stage: merged.stage,
          contactCount: merged.contactCount,
          lastContactDate: merged.lastContactDate,
          nextContactDate: merged.nextContactDate,
          assignedTo: merged.assignedTo,
          notes: merged.notes,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        reportError(err, OperationType.UPDATE, `users/${uid}/followUps/${id}`);
      }
    })();
  };

  const logContactTouch = (id: string) => {
    if (corpToken) {
      updateCorporateState((prev) => ({
        ...prev,
        followUps: prev.followUps.map((f) =>
          f.id === id
            ? {
                ...f,
                contactCount: f.contactCount + 1,
                lastContactDate: TODAY_ISO,
                stage: f.stage === 'Por Contactar' ? 'Contactado' : f.stage,
              }
            : f
        ),
      }));
      return;
    }
    if (!uid) return;
    const current = state.followUps.find((f) => f.id === id);
    if (!current) return;

    const nextCount = Math.min(10000, current.contactCount + 1);
    const nextStage =
      current.stage === 'Por Contactar' ? 'Contactado' : current.stage;

    void (async () => {
      try {
        await updateDoc(doc(db, 'users', uid, 'followUps', id), {
          contactCount: nextCount,
          lastContactDate: TODAY_ISO,
          stage: nextStage,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        reportError(err, OperationType.UPDATE, `users/${uid}/followUps/${id}`);
      }
    })();
  };

  const deleteFollowUp = (id: string) => {
    if (corpToken) {
      updateCorporateState((prev) => ({
        ...prev,
        followUps: prev.followUps.filter((f) => f.id !== id),
      }));
      return;
    }
    if (!uid) return;
    void (async () => {
      try {
        await deleteDoc(doc(db, 'users', uid, 'followUps', id));
      } catch (err) {
        reportError(err, OperationType.DELETE, `users/${uid}/followUps/${id}`);
      }
    })();
  };

  // WhatsApp Alerts CRUD
  const addAlert = (alert: Omit<WhatsAppAlert, 'id'>) => {
    const id = sanitizeId(
      `wsp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    );
    if (corpToken) {
      updateCorporateState((prev) => ({
        ...prev,
        alerts: [{ ...alert, id }, ...prev.alerts],
      }));
      return id;
    }
    if (!uid) return id;
    const payload = sanitizeAlertPayload({ ...alert, id }, uid);
    void (async () => {
      try {
        await setDoc(doc(db, 'users', uid, 'alerts', payload.id), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        reportError(err, OperationType.CREATE, `users/${uid}/alerts/${payload.id}`);
      }
    })();
    return payload.id;
  };

  const generateAlertsForPromotion = (promotionId: string): number => {
    const promo = state.promotions.find((p) => p.id === promotionId);
    if (!promo) return 0;

    const matchingClients = state.clients.filter(
      (c) => promo.channel === 'ambos' || c.channel === promo.channel
    );

    const existingKeys = new Set(
      state.alerts
        .filter((a) => a.promotionId === promotionId && a.status === 'Pendiente')
        .map((a) => a.clientId)
    );

    const newAlerts: WhatsAppAlert[] = [];
    for (const client of matchingClients) {
      if (!existingKeys.has(client.id)) {
        newAlerts.push({
          id: sanitizeId(`wsp-${Date.now()}-${client.id}`),
          clientId: client.id,
          promotionId: promo.id,
          reason: `Alerta por vigencia (${promo.startDate} al ${promo.endDate})`,
          status: 'Pendiente',
          scheduledDate: TODAY_ISO,
        });
      }
    }

    if (newAlerts.length > 0) {
      if (corpToken) {
        updateCorporateState((prev) => ({
          ...prev,
          alerts: [...newAlerts, ...prev.alerts],
        }));
      } else if (uid) {
        void (async () => {
          try {
            const batch = writeBatch(db);
            for (const alert of newAlerts) {
              const payload = sanitizeAlertPayload(alert, uid);
              batch.set(doc(db, 'users', uid, 'alerts', payload.id), {
                ...payload,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
            await batch.commit();
          } catch (err) {
            reportError(err, OperationType.WRITE, `users/${uid}/alerts`);
          }
        })();
      }
    }

    return newAlerts.length;
  };

  const markAlertSent = (id: string) => {
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    const sentAt = `${TODAY_ISO} · ${timeStr}`.slice(0, 60);

    if (corpToken) {
      updateCorporateState((prev) => ({
        ...prev,
        alerts: prev.alerts.map((a) =>
          a.id === id ? { ...a, status: 'Enviada', sentAt } : a
        ),
      }));
      return;
    }
    if (!uid) return;

    void (async () => {
      try {
        await updateDoc(doc(db, 'users', uid, 'alerts', id), {
          status: 'Enviada',
          sentAt,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        reportError(err, OperationType.UPDATE, `users/${uid}/alerts/${id}`);
      }
    })();
  };

  const markAlertPending = (id: string) => {
    if (corpToken) {
      updateCorporateState((prev) => ({
        ...prev,
        alerts: prev.alerts.map((a) =>
          a.id === id ? { ...a, status: 'Pendiente', sentAt: undefined } : a
        ),
      }));
      return;
    }
    if (!uid) return;
    void (async () => {
      try {
        await updateDoc(doc(db, 'users', uid, 'alerts', id), {
          status: 'Pendiente',
          sentAt: deleteField(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        reportError(err, OperationType.UPDATE, `users/${uid}/alerts/${id}`);
      }
    })();
  };

  const deleteAlert = (id: string) => {
    if (corpToken) {
      updateCorporateState((prev) => ({
        ...prev,
        alerts: prev.alerts.filter((a) => a.id !== id),
      }));
      return;
    }
    if (!uid) return;
    void (async () => {
      try {
        await deleteDoc(doc(db, 'users', uid, 'alerts', id));
      } catch (err) {
        reportError(err, OperationType.DELETE, `users/${uid}/alerts/${id}`);
      }
    })();
  };

  const persistSettings = (nextTemplate: string, nextWebhook: string) => {
    if (!uid) return;
    if (settingsTimerRef.current) {
      window.clearTimeout(settingsTimerRef.current);
    }
    settingsTimerRef.current = window.setTimeout(() => {
      void (async () => {
        try {
          await updateDoc(doc(db, 'users', uid, 'settings', 'main'), {
            wspTemplate: nextTemplate.slice(0, 1000),
            webhookUrl: nextWebhook.slice(0, 500),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          reportError(
            err,
            OperationType.UPDATE,
            `users/${uid}/settings/main`
          );
        }
      })();
    }, 400);
  };

  const setWspTemplate = (wspTemplate: string) => {
    if (corpToken) {
      updateCorporateState((prev) => ({ ...prev, wspTemplate }));
      return;
    }
    setState((prev) => {
      persistSettings(wspTemplate, prev.webhookUrl);
      return { ...prev, wspTemplate };
    });
  };

  const setWebhookUrl = (webhookUrl: string) => {
    if (corpToken) {
      updateCorporateState((prev) => ({ ...prev, webhookUrl }));
      return;
    }
    setState((prev) => {
      persistSettings(prev.wspTemplate, webhookUrl);
      return { ...prev, webhookUrl };
    });
  };

  const resetDemoData = () => {
    if (corpToken) {
      updateCorporateState(() => ({
        clients: INITIAL_CLIENTS,
        promotions: INITIAL_PROMOTIONS,
        alerts: INITIAL_ALERTS,
        followUps: INITIAL_FOLLOWUPS,
        wspTemplate: DEFAULT_WSP_TEMPLATE,
        webhookUrl: '',
      }));
      return;
    }
    if (!uid) return;
    void (async () => {
      try {
        const batch = writeBatch(db);
        const cols = ['alerts', 'followUps', 'clients', 'promotions'] as const;
        for (const colName of cols) {
          const snap = await getDocs(
            query(
              collection(db, 'users', uid, colName),
              where('ownerId', '==', uid)
            )
          );
          for (const d of snap.docs) {
            batch.delete(d.ref);
          }
        }

        batch.update(doc(db, 'users', uid, 'settings', 'main'), {
          wspTemplate: DEFAULT_WSP_TEMPLATE.slice(0, 1000),
          webhookUrl: '',
          seeded: true,
          updatedAt: serverTimestamp(),
        });

        for (const c of INITIAL_CLIENTS) {
          const payload = sanitizeClientPayload(c, uid);
          batch.set(doc(db, 'users', uid, 'clients', payload.id), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        for (const p of INITIAL_PROMOTIONS) {
          const payload = sanitizePromotionPayload(p, uid);
          batch.set(doc(db, 'users', uid, 'promotions', payload.id), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        for (const f of INITIAL_FOLLOWUPS) {
          const payload = sanitizeFollowUpPayload(f, uid);
          batch.set(doc(db, 'users', uid, 'followUps', payload.id), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        for (const a of INITIAL_ALERTS) {
          const payload = sanitizeAlertPayload(a, uid);
          batch.set(doc(db, 'users', uid, 'alerts', payload.id), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        await batch.commit();
      } catch (err) {
        reportError(err, OperationType.WRITE, `users/${uid}`);
      }
    })();
  };

  return {
    ...state,
    loading,
    addClient,
    registerSelfClient,
    updateClient,
    deleteClient,
    addPromotion,
    updatePromotion,
    deletePromotion,
    addFollowUp,
    updateFollowUp,
    logContactTouch,
    deleteFollowUp,
    addAlert,
    generateAlertsForPromotion,
    markAlertSent,
    markAlertPending,
    deleteAlert,
    setWspTemplate,
    setWebhookUrl,
    resetDemoData,
  };
}
