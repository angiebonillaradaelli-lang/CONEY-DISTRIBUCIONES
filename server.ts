import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

const DEFAULT_WSP_TEMPLATE =
  'Hola {contacto}, te saludamos de *Jugueterías Coney (Chiclayo)* 🎁. Tenemos vigente la promoción *{promocion}* ({descuento}% de descuento, desde {min_unidades} unid.) válida del *{fecha_inicio}* al *{fecha_fin}*. Escríbenos para separar tu pedido {canal}.';

const INITIAL_WORKSPACE_DATA = {
  clients: [
    {
      id: 'cli-01',
      name: 'Bazar y Juguetería El Sol del Norte',
      contactPerson: 'Rosaura Mendoza',
      docType: 'RUC',
      docNumber: '20604182911',
      phone: '979441820',
      cityDistrict: 'Mercado Modelo, Chiclayo',
      channel: 'mayorista',
      category: 'Mayorista Diamante',
      totalPurchasedPEN: 28450,
      notes: 'Cajas cerradas de figuras de acción y carros RC.',
    },
    {
      id: 'cli-02',
      name: 'Comercial Los Andes E.I.R.L.',
      contactPerson: 'Héctor Saldaña',
      docType: 'RUC',
      docNumber: '20538910422',
      phone: '942815309',
      cityDistrict: 'Jaén, Cajamarca',
      channel: 'mayorista',
      category: 'Mayorista Diamante',
      totalPurchasedPEN: 34200,
      notes: 'Envío por agencia martes y viernes.',
    },
    {
      id: 'cli-03',
      name: 'Novedades Lupita Moshoqueque',
      contactPerson: 'Guadalupe Tafur',
      docType: 'DNI',
      docNumber: '42198340',
      phone: '958204117',
      cityDistrict: 'José Leonardo Ortiz, Chiclayo',
      channel: 'mayorista',
      category: 'Mayorista Emprendedor',
      totalPurchasedPEN: 9850,
      notes: 'Compra por docena surtida.',
    },
    {
      id: 'cli-04',
      name: 'Colegio Particular San Agustín',
      contactPerson: 'Lic. Patricia Guevara',
      docType: 'RUC',
      docNumber: '20480119234',
      phone: '974550812',
      cityDistrict: 'Santa Victoria, Chiclayo',
      channel: 'mayorista',
      category: 'Institucional / Colegios',
      totalPurchasedPEN: 14600,
      notes: 'Agasajo navideño nivel inicial y primaria.',
    },
    {
      id: 'cli-05',
      name: 'Distribuidora Ferreñafe Kids',
      contactPerson: 'Marco Vásquez',
      docType: 'RUC',
      docNumber: '10456789123',
      phone: '966312940',
      cityDistrict: 'Ferreñafe, Lambayeque',
      channel: 'mayorista',
      category: 'Mayorista Emprendedor',
      totalPurchasedPEN: 7420,
      notes: 'Interesado en pistas y carros RC.',
    },
    {
      id: 'cli-06',
      name: 'Karla Sofía Ballena Requejo',
      contactPerson: 'Karla Ballena',
      docType: 'DNI',
      docNumber: '46812904',
      phone: '988120455',
      cityDistrict: 'La Victoria, Chiclayo',
      channel: 'minorista',
      category: 'Club Coney Minorista',
      totalPurchasedPEN: 1480,
      notes: 'Clienta frecuente de regalos y muñecas.',
    },
    {
      id: 'cli-07',
      name: 'Jorge Luis Céspedes',
      contactPerson: 'Jorge Céspedes',
      docType: 'DNI',
      docNumber: '41093827',
      phone: '951774320',
      cityDistrict: 'Pimentel, Chiclayo',
      channel: 'minorista',
      category: 'Club Coney Minorista',
      totalPurchasedPEN: 960,
      notes: 'Compra bloques armables y juegos de mesa.',
    },
    {
      id: 'cli-08',
      name: 'Fiorella Ramírez Custodio',
      contactPerson: 'Fiorella Ramírez',
      docType: 'DNI',
      docNumber: '72409188',
      phone: '934608119',
      cityDistrict: 'Chiclayo Centro',
      channel: 'minorista',
      category: 'Minorista Ocasional',
      totalPurchasedPEN: 215,
      notes: 'Compró peluche en tienda.',
    },
  ],
  promotions: [
    {
      id: 'promo-01',
      code: 'NAV-MAY-24',
      title: 'Escala Navideña Caja Máster',
      description:
        'Descuento por volumen en cajas cerradas de figuras de acción, muñecas y vehículos RC.',
      channel: 'mayorista',
      discountPct: 24,
      minUnits: 24,
      startDate: '2026-10-15',
      endDate: '2026-11-26',
    },
    {
      id: 'promo-02',
      code: 'DOCENA-16',
      title: 'Surtido Emprendedor por Docena',
      description:
        'Combina desde 12 unidades entre peluches, didácticos y muñecas con tarifa preferencial Chiclayo.',
      channel: 'mayorista',
      discountPct: 16,
      minUnits: 12,
      startDate: '2026-11-01',
      endDate: '2026-12-10',
    },
    {
      id: 'promo-03',
      code: 'CONEY-COMBO',
      title: 'Combo Regalo + Envoltura Navideña',
      description:
        'Juguete principal más juego de mesa o peluche con descuento directo en tienda y empaque de regalo.',
      channel: 'minorista',
      discountPct: 12,
      minUnits: 2,
      startDate: '2026-11-15',
      endDate: '2026-12-24',
    },
    {
      id: 'promo-04',
      code: 'CLUB-BLOQUES',
      title: 'Semana de Bloques y Armables',
      description:
        'Descuento especial para clientes minoristas en sets de construcción y didácticos.',
      channel: 'minorista',
      discountPct: 20,
      minUnits: 1,
      startDate: '2026-11-18',
      endDate: '2026-11-25',
    },
    {
      id: 'promo-05',
      code: 'REYES-2X1',
      title: 'Liquidación Bajada de Reyes',
      description:
        'Descuentos especiales en peluches y juegos de mesa para rotación de temporada.',
      channel: 'ambos',
      discountPct: 35,
      minUnits: 2,
      startDate: '2026-12-26',
      endDate: '2027-01-10',
    },
  ],
  alerts: [
    {
      id: 'wsp-01',
      clientId: 'cli-01',
      promotionId: 'promo-01',
      reason: 'Promoción vence en 5 días',
      status: 'Pendiente',
      scheduledDate: '2026-11-21',
    },
    {
      id: 'wsp-02',
      clientId: 'cli-03',
      promotionId: 'promo-02',
      reason: 'Campaña activa por docena',
      status: 'Pendiente',
      scheduledDate: '2026-11-21',
    },
    {
      id: 'wsp-03',
      clientId: 'cli-06',
      promotionId: 'promo-04',
      reason: 'Promoción vence en 4 días',
      status: 'Pendiente',
      scheduledDate: '2026-11-21',
    },
    {
      id: 'wsp-04',
      clientId: 'cli-02',
      promotionId: 'promo-01',
      reason: 'Preventa mayorista enviada',
      status: 'Enviada',
      scheduledDate: '2026-11-19',
      sentAt: '19 nov 2026 · 10:30',
    },
  ],
  followUps: [
    {
      id: 'seg-01',
      clientId: 'cli-01',
      promotionId: 'promo-01',
      contactMethod: 'Visita en Tienda',
      stage: 'En Negociación',
      contactCount: 3,
      lastContactDate: '2026-11-22',
      nextContactDate: '2026-11-24',
      assignedTo: 'Diego Morales',
      notes:
        'Confirmar despacho de 3 cajas máster de figuras de acción y 2 de carros RC antes de cierre.',
    },
    {
      id: 'seg-02',
      clientId: 'cli-03',
      promotionId: 'promo-02',
      contactMethod: 'WhatsApp',
      stage: 'Cotización Enviada',
      contactCount: 2,
      lastContactDate: '2026-11-21',
      nextContactDate: '2026-11-24',
      assignedTo: 'Lucía Paredes',
      notes:
        'Se envió catálogo navideño por docena surtida. Pendiente confirmación de pedido.',
    },
    {
      id: 'seg-03',
      clientId: 'cli-04',
      promotionId: 'promo-01',
      contactMethod: 'Llamada',
      stage: 'Contactado',
      contactCount: 2,
      lastContactDate: '2026-11-20',
      nextContactDate: '2026-11-25',
      assignedTo: 'Carlos Coney',
      notes:
        'Colegio evalúa 320 paquetes didácticos navideños. Volver a llamar el miércoles.',
    },
    {
      id: 'seg-04',
      clientId: 'cli-06',
      promotionId: 'promo-04',
      contactMethod: 'WhatsApp',
      stage: 'Pedido Cerrado',
      contactCount: 4,
      lastContactDate: '2026-11-23',
      nextContactDate: '2026-12-01',
      assignedTo: 'Lucía Paredes',
      notes:
        'Separó 2 sets de bloques armables en tienda Chiclayo. Contactar en diciembre para regalos.',
    },
    {
      id: 'seg-05',
      clientId: 'cli-08',
      promotionId: 'promo-03',
      contactMethod: 'WhatsApp',
      stage: 'Por Contactar',
      contactCount: 1,
      lastContactDate: '2026-11-18',
      nextContactDate: '2026-11-24',
      assignedTo: 'Lucía Paredes',
      notes: 'Enviar combo regalo + envoltura navideña por WhatsApp.',
    },
  ],
  wspTemplate: DEFAULT_WSP_TEMPLATE,
  webhookUrl: '',
};

interface ClaimedCorporateAccount {
  email: string;
  displayName: string;
  salt: string;
  hash: string;
}

interface CorporateSessionPayload {
  email: string;
  displayName: string;
  exp: number;
}

interface WorkspacePayload {
  clients: unknown[];
  promotions: unknown[];
  alerts: unknown[];
  followUps: unknown[];
  wspTemplate: string;
  webhookUrl: string;
}

let claimedAccount: ClaimedCorporateAccount | null = null;
let workspaceData: WorkspacePayload = structuredClone(INITIAL_WORKSPACE_DATA);

function getEnvCorporateCreds(): {
  email: string;
  password: string;
  displayName: string;
} | null {
  const envEmail = (process.env.CORPORATE_ACCESS_EMAIL || '').trim().toLowerCase();
  const envPass = process.env.CORPORATE_ACCESS_PASSWORD || '';
  if (envEmail && envPass) {
    return {
      email: envEmail,
      password: envPass,
      displayName: 'Jugueterías Coney (Corporativo)',
    };
  }
  return null;
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function safeEqualText(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signToken(payload: CorporateSessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): CorporateSessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  if (!safeEqualText(sig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as CorporateSessionPayload;
    if (
      typeof parsed.email !== 'string' ||
      typeof parsed.displayName !== 'string' ||
      typeof parsed.exp !== 'number' ||
      Date.now() > parsed.exp
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

interface AuthenticatedRequest extends Request {
  corporateUser?: CorporateSessionPayload;
}

function requireCorporateAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  const header = req.headers.authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (!match) {
    res.status(401).json({ error: 'Sesión corporativa requerida.' });
    return;
  }
  const session = verifyToken(match[1]);
  if (!session) {
    res.status(401).json({ error: 'Sesión inválida o expirada.' });
    return;
  }
  req.corporateUser = session;
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/corporate-auth/status', (_req, res) => {
    const envCreds = getEnvCorporateCreds();
    const configured = Boolean(envCreds || claimedAccount);
    const configuredEmailHint = envCreds
      ? envCreds.email
      : claimedAccount
        ? claimedAccount.email
        : null;

    res.json({
      configured,
      defaultSuggestedEmail: 'ventas@jugueteriasconey.pe',
      configuredEmailHint,
    });
  });

  app.post('/api/corporate-auth/setup', (req, res) => {
    if (getEnvCorporateCreds() || claimedAccount) {
      res.status(409).json({
        error: 'El correo corporativo ya está configurado. Inicia sesión.',
      });
      return;
    }

    const rawEmail =
      typeof req.body?.email === 'string'
        ? req.body.email.trim().toLowerCase()
        : '';
    const rawPassword =
      typeof req.body?.password === 'string' ? req.body.password : '';
    const rawDisplayName =
      typeof req.body?.displayName === 'string'
        ? req.body.displayName.trim().slice(0, 120)
        : '';

    if (!isValidEmail(rawEmail)) {
      res.status(400).json({ error: 'Ingresa un correo corporativo válido.' });
      return;
    }
    if (rawPassword.length < 6 || rawPassword.length > 128) {
      res.status(400).json({
        error: 'La contraseña debe tener entre 6 y 128 caracteres.',
      });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPassword(rawPassword, salt);
    const displayName =
      rawDisplayName || rawEmail.split('@')[0] || 'Jugueterías Coney';

    claimedAccount = {
      email: rawEmail,
      displayName,
      salt,
      hash,
    };

    const payload: CorporateSessionPayload = {
      email: rawEmail,
      displayName,
      exp: Date.now() + TOKEN_TTL_MS,
    };
    const token = signToken(payload);

    res.status(201).json({
      token,
      user: { email: payload.email, displayName: payload.displayName },
    });
  });

  app.post('/api/corporate-auth/login', (req, res) => {
    const rawEmail =
      typeof req.body?.email === 'string'
        ? req.body.email.trim().toLowerCase()
        : '';
    const rawPassword =
      typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(rawEmail) || !rawPassword) {
      res.status(400).json({ error: 'Ingresa correo y contraseña válidos.' });
      return;
    }

    const envCreds = getEnvCorporateCreds();
    if (envCreds) {
      const emailMatches = safeEqualText(rawEmail, envCreds.email);
      const passMatches = safeEqualText(rawPassword, envCreds.password);
      if (!emailMatches || !passMatches) {
        res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
        return;
      }
      const payload: CorporateSessionPayload = {
        email: envCreds.email,
        displayName: envCreds.displayName,
        exp: Date.now() + TOKEN_TTL_MS,
      };
      res.json({
        token: signToken(payload),
        user: { email: payload.email, displayName: payload.displayName },
      });
      return;
    }

    if (!claimedAccount) {
      res.status(404).json({
        error:
          'Aún no se ha configurado el correo corporativo. Configúralo primero.',
      });
      return;
    }

    const emailMatches = safeEqualText(rawEmail, claimedAccount.email);
    const candidateHash = hashPassword(rawPassword, claimedAccount.salt);
    const hashMatches = safeEqualText(candidateHash, claimedAccount.hash);

    if (!emailMatches || !hashMatches) {
      res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
      return;
    }

    const payload: CorporateSessionPayload = {
      email: claimedAccount.email,
      displayName: claimedAccount.displayName,
      exp: Date.now() + TOKEN_TTL_MS,
    };

    res.json({
      token: signToken(payload),
      user: { email: payload.email, displayName: payload.displayName },
    });
  });

  app.get(
    '/api/corporate-auth/me',
    requireCorporateAuth,
    (req: AuthenticatedRequest, res) => {
      res.json({
        user: {
          email: req.corporateUser?.email,
          displayName: req.corporateUser?.displayName,
        },
      });
    }
  );

  app.get(
    '/api/corporate-workspace',
    requireCorporateAuth,
    (_req: AuthenticatedRequest, res) => {
      res.json(workspaceData);
    }
  );

  app.put(
    '/api/corporate-workspace',
    requireCorporateAuth,
    (req: AuthenticatedRequest, res) => {
      const body = req.body;
      if (
        !body ||
        typeof body !== 'object' ||
        !Array.isArray(body.clients) ||
        !Array.isArray(body.promotions) ||
        !Array.isArray(body.alerts) ||
        !Array.isArray(body.followUps)
      ) {
        res.status(400).json({ error: 'Formato de cartera inválido.' });
        return;
      }

      if (
        body.clients.length > 500 ||
        body.promotions.length > 200 ||
        body.alerts.length > 2000 ||
        body.followUps.length > 1000
      ) {
        res.status(400).json({ error: 'Límite de registros excedido.' });
        return;
      }

      workspaceData = {
        clients: body.clients,
        promotions: body.promotions,
        alerts: body.alerts,
        followUps: body.followUps,
        wspTemplate:
          typeof body.wspTemplate === 'string'
            ? body.wspTemplate.slice(0, 1000)
            : DEFAULT_WSP_TEMPLATE,
        webhookUrl:
          typeof body.webhookUrl === 'string'
            ? body.webhookUrl.slice(0, 500)
            : '',
      };

      res.json({ ok: true });
    }
  );

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
