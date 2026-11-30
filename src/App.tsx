import { useEffect, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { AuthGateView } from './components/AuthGateView';
import { ClientsView } from './components/ClientsView';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomePanelView } from './components/HomePanelView';
import {
  AlertModal,
  ClientModal,
  FollowUpModal,
  PromotionModal,
} from './components/Modals';
import { PromotionsView } from './components/PromotionsView';
import { SeguimientoView } from './components/SeguimientoView';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { WhatsAppAlertsView } from './components/WhatsAppAlertsView';
import { auth, signOut } from './firebase';
import {
  CorporateSession,
  useCommercialStore,
} from './hooks/useCommercialStore';
import { ActiveTab, Promotion } from './types/commercial';

type ModalState =
  | { type: 'none' }
  | { type: 'client' }
  | { type: 'followup'; defaultClientId?: string }
  | { type: 'promotion'; editing?: Promotion | null }
  | { type: 'alert'; defaultClientId?: string };

function CommercialWorkspace({
  user,
  corporateSession,
  onSignOut,
}: {
  user: User | null;
  corporateSession: CorporateSession | null;
  onSignOut: () => void;
}) {
  const store = useCommercialStore(user, corporateSession);
  const [activeTab, setActiveTab] = useState<ActiveTab>('inicio');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [modal, setModal] = useState<ModalState>({ type: 'none' });

  const handlePrimaryAction = () => {
    if (activeTab === 'inicio') setActiveTab('clientes');
    else if (activeTab === 'dashboard' || activeTab === 'clientes')
      setModal({ type: 'client' });
    else if (activeTab === 'seguimiento') setModal({ type: 'followup' });
    else if (activeTab === 'promociones')
      setModal({ type: 'promotion', editing: null });
    else setModal({ type: 'alert' });
  };

  if (store.loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-2xl px-6 py-5 text-sm text-slate-600 shadow-xs">
          Cargando cartera comercial de Jugueterías Coney...
        </div>
      </div>
    );
  }

  const activeFollowUpsCount = store.followUps.filter(
    (f) => f.stage !== 'Pedido Cerrado'
  ).length;

  const counts = {
    clients: store.clients.length,
    followUps: activeFollowUpsCount,
    promotions: store.promotions.length,
    pendingAlerts: store.alerts.filter((a) => a.status === 'Pendiente').length,
  };

  const activeEmail = corporateSession?.email ?? user?.email ?? null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        counts={counts}
        onResetDemo={store.resetDemoData}
        userEmail={activeEmail}
        onSignOut={onSignOut}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          activeTab={activeTab}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onPrimaryAction={handlePrimaryAction}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {activeTab === 'inicio' && (
            <HomePanelView
              clientsCount={store.clients.length}
              followUpsCount={activeFollowUpsCount}
              pendingAlertsCount={counts.pendingAlerts}
              promotions={store.promotions}
              onSelfRegister={store.registerSelfClient}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'dashboard' && (
            <DashboardView
              clients={store.clients}
              followUps={store.followUps}
              promotions={store.promotions}
              alerts={store.alerts}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'clientes' && (
            <ClientsView
              clients={store.clients}
              onCreateClient={() => setModal({ type: 'client' })}
              onUpdateClient={store.updateClient}
              onDeleteClient={store.deleteClient}
              onCreateAlertForClient={(clientId) => {
                setModal({ type: 'alert', defaultClientId: clientId });
              }}
            />
          )}

          {activeTab === 'seguimiento' && (
            <SeguimientoView
              followUps={store.followUps}
              clients={store.clients}
              promotions={store.promotions}
              onCreateFollowUp={() => setModal({ type: 'followup' })}
              onUpdateFollowUp={store.updateFollowUp}
              onLogContactTouch={store.logContactTouch}
              onDeleteFollowUp={store.deleteFollowUp}
            />
          )}

          {activeTab === 'promociones' && (
            <PromotionsView
              promotions={store.promotions}
              onCreatePromotion={() =>
                setModal({ type: 'promotion', editing: null })
              }
              onEditPromotion={(promo) =>
                setModal({ type: 'promotion', editing: promo })
              }
              onUpdatePromotion={store.updatePromotion}
              onDeletePromotion={store.deletePromotion}
              onGenerateAlerts={store.generateAlertsForPromotion}
            />
          )}

          {activeTab === 'alertas' && (
            <WhatsAppAlertsView
              alerts={store.alerts}
              clients={store.clients}
              promotions={store.promotions}
              wspTemplate={store.wspTemplate}
              webhookUrl={store.webhookUrl}
              onChangeTemplate={store.setWspTemplate}
              onChangeWebhookUrl={store.setWebhookUrl}
              onGenerateAlertsForPromotion={store.generateAlertsForPromotion}
              onMarkSent={store.markAlertSent}
              onMarkPending={store.markAlertPending}
              onDeleteAlert={store.deleteAlert}
              onCreateAlert={() => setModal({ type: 'alert' })}
            />
          )}
        </main>
      </div>

      {modal.type === 'client' && (
        <ClientModal
          onClose={() => setModal({ type: 'none' })}
          onSave={store.addClient}
        />
      )}

      {modal.type === 'followup' && (
        <FollowUpModal
          defaultClientId={modal.defaultClientId}
          clients={store.clients}
          promotions={store.promotions}
          onClose={() => setModal({ type: 'none' })}
          onSave={store.addFollowUp}
        />
      )}

      {modal.type === 'promotion' && (
        <PromotionModal
          initial={modal.editing}
          onClose={() => setModal({ type: 'none' })}
          onSave={(data, existingId) => {
            if (existingId) store.updatePromotion(existingId, data);
            else store.addPromotion(data);
          }}
        />
      )}

      {modal.type === 'alert' && (
        <AlertModal
          defaultClientId={modal.defaultClientId}
          clients={store.clients}
          promotions={store.promotions}
          wspTemplate={store.wspTemplate}
          onClose={() => setModal({ type: 'none' })}
          onSave={(data) => {
            store.addAlert(data);
            setActiveTab('alertas');
          }}
        />
      )}
    </div>
  );
}

export function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [corporateSession, setCorporateSession] =
    useState<CorporateSession | null>(null);
  const [, setReloadTick] = useState(0);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      if (nextUser && nextUser.emailVerified) {
        try {
          await nextUser.getIdToken(true);
        } catch {
          // Proceed with current token if offline
        }
      }
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const isFirebaseVerified = Boolean(user && user.emailVerified);
  const isAuthenticated = isFirebaseVerified || Boolean(corporateSession);

  const handleSignOut = () => {
    setCorporateSession(null);
    if (user) {
      void signOut(auth);
    }
  };

  return (
    <ErrorBoundary>
      {!authReady ? (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="bg-white border border-slate-200 rounded-2xl px-6 py-5 text-sm text-slate-600 shadow-xs">
            Verificando sesión...
          </div>
        </div>
      ) : !isAuthenticated ? (
        <AuthGateView
          user={user}
          onUserReloaded={() => {
            setUser(auth.currentUser);
            setReloadTick((t) => t + 1);
          }}
          onCorporateLogin={(session) => setCorporateSession(session)}
        />
      ) : (
        <CommercialWorkspace
          user={isFirebaseVerified ? user : null}
          corporateSession={corporateSession}
          onSignOut={handleSignOut}
        />
      )}
    </ErrorBoundary>
  );
}

export default App;
