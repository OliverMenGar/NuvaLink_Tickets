import React from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { KanbanBoard } from './components/KanbanBoard';
import { TicketList } from './components/TicketList';
import { CalendarView } from './components/CalendarView';
import { TicketDrawer } from './components/TicketDrawer';
import { CreateTicketModal } from './components/CreateTicketModal';
// import { LoginForm } from './components/LoginForm';
import type { Ticket, TicketStatus, UserRole } from './types';
import { sendTicketWebhook, sendReviewWebhook, sendProgressWebhook, sendCompletedWebhook, sendAssigneeWebhook, sendDeleteWebhook, fetchTicketsFromWebhook } from './services/ticketWebhook';

interface AuthSession {
  username: string;
  role: UserRole;
}

const LAST_TICKET_SEQ_KEY = 'tickets_last_tic_number';

function getNextTicketNumber(ticketList: Ticket[]): number {
  const ticketNums = ticketList
    .map((t) => {
      const match = String(t.id || '').trim().match(/(\d+)$/);
      return match ? parseInt(match[1], 10) : NaN;
    })
    .filter((n) => !isNaN(n));

  let storedLast = 0;
  try {
    const raw = localStorage.getItem(LAST_TICKET_SEQ_KEY);
    if (raw) {
      const parsed = parseInt(raw, 10);
      if (!isNaN(parsed)) storedLast = parsed;
    }
  } catch {
    // Ignore localStorage errors
  }

  const maxExisting = Math.max(100, storedLast, ...ticketNums);
  return maxExisting + 1;
}

const DEFAULT_AUTH_SESSION: AuthSession = {
  username: 'OJEAN',
  role: 'admin'
};

function App() {
  const [authSession, setAuthSession] = React.useState<AuthSession>(() => {
    const saved = localStorage.getItem('tickets_auth_session');
    if (saved) {
      try { return JSON.parse(saved); } catch { return DEFAULT_AUTH_SESSION; }
    }
    return DEFAULT_AUTH_SESSION;
  });

  const [userRole, setUserRole] = React.useState<UserRole>(() => authSession.role || 'admin');
  const [tickets, setTickets] = React.useState<Ticket[]>([]);
  const [isLoadingTickets, setIsLoadingTickets] = React.useState<boolean>(true);
  const [activeView, setActiveView] = React.useState<'board' | 'list' | 'calendar'>('board');
  const [activeFilter, setActiveFilter] = React.useState<'all' | 'my' | 'reported' | 'urgent'>('all');
  const [selectedTicket, setSelectedTicket] = React.useState<Ticket | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = React.useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = React.useState(false);
  const [toast, setToast] = React.useState<{ type: 'info' | 'success' | 'error'; message: string } | null>(null);

  // Debounce de 5 segundos para la asignación de responsables
  const assigneeTimeoutsRef = React.useRef<{ [ticketId: string]: ReturnType<typeof setTimeout> }>({});
  const ticketsRef = React.useRef(tickets);
  ticketsRef.current = tickets;

  // Limpiar temporizadores pendientes al desmontar el componente
  React.useEffect(() => {
    return () => {
      Object.values(assigneeTimeoutsRef.current).forEach(t => clearTimeout(t));
    };
  }, []);

  // Cargar tickets desde el webhook getTickets de n8n al iniciar
  React.useEffect(() => {
    let isMounted = true;
    async function loadTickets() {
      setIsLoadingTickets(true);
      const res = await fetchTicketsFromWebhook();
      if (!isMounted) return;
      if (res.ok) {
        setTickets(res.tickets);
      } else {
        showToast('error', `⚠️ No se pudieron cargar los tickets desde n8n: ${res.error || 'Error de conexión'}`);
      }
      setIsLoadingTickets(false);
    }
    loadTickets();
    return () => {
      isMounted = false;
    };
  }, []);

  const showToast = (type: 'info' | 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast(prev => prev && prev.message === message ? null : prev);
    }, 6000);
  };

  const handleToggleRole = () => {
    setUserRole(prev => (prev === 'admin' ? 'requester' : 'admin'));
  };

  const handleLogout = () => {
    setAuthSession(DEFAULT_AUTH_SESSION);
    setUserRole('admin');
    localStorage.removeItem('tickets_auth_session');
  };

  // Filter calculations for sidebar counts
  const counts = React.useMemo(() => {
    const activeUserName = authSession ? authSession.username : (userRole === 'admin' ? 'OJEAN' : 'Ana Pérez');

    const userTickets = userRole === 'admin'
      ? tickets
      : tickets.filter(t => t.reporter.toUpperCase() === activeUserName.toUpperCase() || t.assignees.some(a => a.name.toUpperCase() === activeUserName.toUpperCase()));

    return {
      all: userTickets.length,
      my: userTickets.filter(t => t.assignees.some(a => a.name.toUpperCase() === activeUserName.toUpperCase())).length,
      reported: userTickets.filter(t => t.reporter.toUpperCase() === activeUserName.toUpperCase()).length,
      urgent: userTickets.filter(t => t.priority === 'urgent').length
    };
  }, [tickets, userRole, authSession]);

  // Filter & search tickets for main view display
  const filteredTickets = React.useMemo(() => {
    let result = [...tickets];
    const activeUserName = authSession ? authSession.username : (userRole === 'admin' ? 'OJEAN' : 'Ana Pérez');

    // Restrict visibility for requester (only see their own or assigned to them)
    if (userRole === 'requester') {
      result = result.filter(t => t.reporter.toUpperCase() === activeUserName.toUpperCase() || t.assignees.some(a => a.name.toUpperCase() === activeUserName.toUpperCase()));
    }

    // Apply sidebar filter
    if (activeFilter === 'my') {
      result = result.filter(t => t.assignees.some(a => a.name.toUpperCase() === activeUserName.toUpperCase()));
    } else if (activeFilter === 'reported') {
      result = result.filter(t => t.reporter.toUpperCase() === activeUserName.toUpperCase());
    } else if (activeFilter === 'urgent') {
      result = result.filter(t => t.priority === 'urgent');
    }

    return result;
  }, [tickets, activeFilter, userRole, authSession]);

  const handleTicketClick = (ticket: Ticket) => {
    setSelectedTicket(ticket);
    setIsDrawerOpen(true);
  };

  const handleMoveTicket = async (ticketId: string, newStatus: TicketStatus) => {
    if (userRole !== 'admin') {
      showToast('error', 'Solo los administradores pueden cambiar el estado de los tickets.');
      return;
    }
    console.log('[App] handleMoveTicket called:', { ticketId, newStatus });
    const cleanId = ticketId.trim().toUpperCase();
    const prevTicket = tickets.find(t => t.id.trim().toUpperCase() === cleanId);
    if (!prevTicket) {
      console.warn('[App] handleMoveTicket: Ticket not found for id:', ticketId, 'available tickets:', tickets.map(t => t.id));
      return;
    }
    if (prevTicket.status === newStatus) {
      console.log('[App] handleMoveTicket: Ticket is already in status:', newStatus);
      return;
    }

    const previousStatus = prevTicket.status;
    const updatedTicket: Ticket = { ...prevTicket, status: newStatus };

    // Cancelar cualquier temporizador de asignación pendiente si cambia de estado
    if (assigneeTimeoutsRef.current[cleanId]) {
      clearTimeout(assigneeTimeoutsRef.current[cleanId]);
      delete assigneeTimeoutsRef.current[cleanId];
    }

    setTickets(prev => prev.map(t => t.id.trim().toUpperCase() === cleanId ? updatedTicket : t));

    // Sync active drawer ticket status if open
    if (selectedTicket && selectedTicket.id.trim().toUpperCase() === cleanId) {
      setSelectedTicket(prev => prev ? { ...prev, status: newStatus } : null);
    }

    if (newStatus === 'review') {
      const activeUserName = authSession ? authSession.username : (userRole === 'admin' ? 'OJEAN' : 'Ana Pérez');
      console.log('[App] Ticket moved to "review", invoking sendReviewWebhook...', updatedTicket);
      showToast('info', `Enviando ${updatedTicket.id} al webhook reviewTask...`);
      try {
        const res = await sendReviewWebhook(updatedTicket, userRole, previousStatus, activeUserName);
        console.log('[App] sendReviewWebhook result:', res);
        if (res.ok) {
          showToast('success', `✅ Ticket ${updatedTicket.id} enviado a n8n con éxito (200 OK)`);
        } else {
          showToast('error', `⚠️ Error de n8n (${res.status || 'fallo'}): ${res.error || 'Revisa consola'}`);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Error de conexión';
        console.error('[App] sendReviewWebhook exception:', err);
        showToast('error', `❌ Error de red al contactar webhook: ${msg}`);
      }
    } else if (newStatus === 'progress') {
      const activeUserName = authSession ? authSession.username : (userRole === 'admin' ? 'OJEAN' : 'Ana Pérez');
      console.log('[App] Ticket moved to "progress", invoking sendProgressWebhook...', updatedTicket);
      showToast('info', `Enviando ${updatedTicket.id} al webhook inProgressTask...`);
      try {
        const res = await sendProgressWebhook(updatedTicket, userRole, previousStatus, activeUserName);
        console.log('[App] sendProgressWebhook result:', res);
        if (res.ok) {
          showToast('success', `✅ Ticket ${updatedTicket.id} en progreso enviado a n8n (200 OK)`);
        } else {
          showToast('error', `⚠️ Error de n8n (${res.status || 'fallo'}): ${res.error || 'Revisa consola'}`);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Error de conexión';
        console.error('[App] sendProgressWebhook exception:', err);
        showToast('error', `❌ Error de red al contactar webhook: ${msg}`);
      }
    } else if (newStatus === 'completed') {
      const activeUserName = authSession ? authSession.username : (userRole === 'admin' ? 'OJEAN' : 'Ana Pérez');
      console.log('[App] Ticket moved to "completed", invoking sendCompletedWebhook...', updatedTicket);
      showToast('info', `Enviando ${updatedTicket.id} al webhook completeTask...`);
      try {
        const res = await sendCompletedWebhook(updatedTicket, userRole, previousStatus, activeUserName);
        console.log('[App] sendCompletedWebhook result:', res);
        if (res.ok) {
          showToast('success', `✅ Ticket ${updatedTicket.id} completado enviado a n8n (200 OK)`);
        } else {
          showToast('error', `⚠️ Error de n8n (${res.status || 'fallo'}): ${res.error || 'Revisa consola'}`);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Error de conexión';
        console.error('[App] sendCompletedWebhook exception:', err);
        showToast('error', `❌ Error de red al contactar webhook: ${msg}`);
      }
    }
  };

  const handleUpdateTicket = async (updatedTicket: Ticket) => {
    console.log('[App] handleUpdateTicket called:', updatedTicket);
    const prevTicket = tickets.find(t => t.id === updatedTicket.id);
    const previousStatus = prevTicket?.status;
    const activeUserName = authSession ? authSession.username : (userRole === 'admin' ? 'OJEAN' : 'Ana Pérez');

    // Solo los administradores pueden cambiar el estado
    if (userRole !== 'admin' && previousStatus && updatedTicket.status !== previousStatus) {
      showToast('error', 'Solo los administradores pueden cambiar el estado de los tickets.');
      updatedTicket = { ...updatedTicket, status: previousStatus };
    }

    // Detectar si cambiaron los responsables asignados
    const prevAssigneesText = (prevTicket?.assignees || []).map(a => a.name).sort().join(',') || '';
    const newAssigneesText = (updatedTicket.assignees || []).map(a => a.name).sort().join(',');
    const assigneesChanged = prevTicket !== undefined && prevAssigneesText !== newAssigneesText;

    setTickets(prev => prev.map(t => t.id === updatedTicket.id ? updatedTicket : t));
    setSelectedTicket(updatedTicket);

    if (updatedTicket.status === 'review' && previousStatus !== 'review') {
      if (assigneeTimeoutsRef.current[updatedTicket.id]) {
        clearTimeout(assigneeTimeoutsRef.current[updatedTicket.id]);
        delete assigneeTimeoutsRef.current[updatedTicket.id];
      }
      const activeUserName = authSession ? authSession.username : (userRole === 'admin' ? 'OJEAN' : 'Ana Pérez');
      console.log('[App] Ticket status updated to "review", invoking sendReviewWebhook...', updatedTicket);
      showToast('info', `Enviando ${updatedTicket.id} al webhook reviewTask...`);
      try {
        const res = await sendReviewWebhook(updatedTicket, userRole, previousStatus, activeUserName);
        console.log('[App] sendReviewWebhook result:', res);
        if (res.ok) {
          showToast('success', `✅ Ticket ${updatedTicket.id} enviado a n8n con éxito (200 OK)`);
        } else {
          showToast('error', `⚠️ Error de n8n (${res.status || 'fallo'}): ${res.error || 'Revisa consola'}`);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Error de conexión';
        console.error('[App] sendReviewWebhook exception:', err);
        showToast('error', `❌ Error de red al contactar webhook: ${msg}`);
      }
    } else if (updatedTicket.status === 'progress' && previousStatus !== 'progress') {
      if (assigneeTimeoutsRef.current[updatedTicket.id]) {
        clearTimeout(assigneeTimeoutsRef.current[updatedTicket.id]);
        delete assigneeTimeoutsRef.current[updatedTicket.id];
      }
      const activeUserName = authSession ? authSession.username : (userRole === 'admin' ? 'OJEAN' : 'Ana Pérez');
      console.log('[App] Ticket status updated to "progress", invoking sendProgressWebhook...', updatedTicket);
      showToast('info', `Enviando ${updatedTicket.id} al webhook inProgressTask...`);
      try {
        const res = await sendProgressWebhook(updatedTicket, userRole, previousStatus, activeUserName);
        console.log('[App] sendProgressWebhook result:', res);
        if (res.ok) {
          showToast('success', `✅ Ticket ${updatedTicket.id} en progreso enviado a n8n (200 OK)`);
        } else {
          showToast('error', `⚠️ Error de n8n (${res.status || 'fallo'}): ${res.error || 'Revisa consola'}`);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Error de conexión';
        console.error('[App] sendProgressWebhook exception:', err);
        showToast('error', `❌ Error de red al contactar webhook: ${msg}`);
      }
    } else if (updatedTicket.status === 'completed' && previousStatus !== 'completed') {
      if (assigneeTimeoutsRef.current[updatedTicket.id]) {
        clearTimeout(assigneeTimeoutsRef.current[updatedTicket.id]);
        delete assigneeTimeoutsRef.current[updatedTicket.id];
      }
      const activeUserName = authSession ? authSession.username : (userRole === 'admin' ? 'OJEAN' : 'Ana Pérez');
      console.log('[App] Ticket status updated to "completed", invoking sendCompletedWebhook...', updatedTicket);
      showToast('info', `Enviando ${updatedTicket.id} al webhook completeTask...`);
      try {
        const res = await sendCompletedWebhook(updatedTicket, userRole, previousStatus, activeUserName);
        console.log('[App] sendCompletedWebhook result:', res);
        if (res.ok) {
          showToast('success', `✅ Ticket ${updatedTicket.id} completado enviado a n8n (200 OK)`);
        } else {
          showToast('error', `⚠️ Error de n8n (${res.status || 'fallo'}): ${res.error || 'Revisa consola'}`);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Error de conexión';
        console.error('[App] sendCompletedWebhook exception:', err);
        showToast('error', `❌ Error de red al contactar webhook: ${msg}`);
      }
    } else if (assigneesChanged) {
      console.log('[App] Assignees changed for ticket, waiting 5 seconds before sending webhook...', updatedTicket);
      const ticketId = updatedTicket.id;
      const assigneeNames = updatedTicket.assignees.map(a => a.name).join(', ') || 'Sin asignar';

      // Si ya había una cuenta atrás previa para este ticket, reiniciarla (debounce)
      if (assigneeTimeoutsRef.current[ticketId]) {
        clearTimeout(assigneeTimeoutsRef.current[ticketId]);
      }

      showToast('info', `Responsables: ${assigneeNames}. Esperando 5s por si agregas más...`);

      assigneeTimeoutsRef.current[ticketId] = setTimeout(async () => {
        delete assigneeTimeoutsRef.current[ticketId];
        // Obtener el estado más reciente del ticket para enviar todos los responsables acumulados
        const latestTicket = ticketsRef.current.find(t => t.id === ticketId) || updatedTicket;
        const currentAssigneeNames = latestTicket.assignees.map(a => a.name).join(', ') || 'Sin asignar';

        console.log('[App] 5s elapsed, invoking sendAssigneeWebhook for:', latestTicket);
        showToast('info', `Enviando asignación (${currentAssigneeNames}) al webhook...`);
        try {
          const res = await sendAssigneeWebhook(latestTicket, userRole, activeUserName);
          console.log('[App] sendAssigneeWebhook result:', res);
          if (res.ok) {
            showToast('success', `✅ Responsable(s) (${currentAssigneeNames}) enviado a n8n con éxito (200 OK)`);
          } else {
            showToast('error', `⚠️ Error de n8n al asignar (${res.status || 'fallo'}): ${res.error || 'Revisa consola'}`);
          }
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Error de conexión';
          console.error('[App] sendAssigneeWebhook exception:', err);
          showToast('error', `❌ Error de red al enviar asignación: ${msg}`);
        }
      }, 5000);
    } else if (userRole === 'admin' && prevTicket) {
      const otherFieldsChanged =
        prevTicket.title !== updatedTicket.title ||
        prevTicket.description !== updatedTicket.description ||
        prevTicket.priority !== updatedTicket.priority ||
        prevTicket.dueDate !== updatedTicket.dueDate ||
        prevTicket.reporter !== updatedTicket.reporter ||
        (prevTicket.requesterEmail || '') !== (updatedTicket.requesterEmail || '') ||
        prevTicket.status !== updatedTicket.status;

      if (otherFieldsChanged) {
        console.log('[App] Ticket details updated by admin, invoking sendTicketWebhook...', updatedTicket);
        showToast('info', `Guardando cambios de ${updatedTicket.id}...`);
        try {
          const res = await sendTicketWebhook(updatedTicket, userRole, 'status_update', previousStatus, activeUserName);
          if (res.ok) {
            showToast('success', `✅ Cambios de ${updatedTicket.id} guardados y enviados a n8n (200 OK)`);
          } else {
            showToast('error', `⚠️ Cambios guardados localmente; error n8n (${res.status || 'fallo'}): ${res.error || 'Revisa consola'}`);
          }
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Error de conexión';
          console.error('[App] sendTicketWebhook update exception:', err);
          showToast('error', `❌ Cambios guardados localmente; error de red: ${msg}`);
        }
      }
    }
  };

  const handleDeleteTicket = async (ticketId: string) => {
    const ticketToDelete = tickets.find(t => t.id === ticketId);
    setTickets(prev => prev.filter(t => t.id !== ticketId));
    setIsDrawerOpen(false);
    setSelectedTicket(null);

    if (!ticketToDelete) return;

    const activeUserName = authSession ? authSession.username : (userRole === 'admin' ? 'OJEAN' : 'Ana Pérez');
    showToast('info', `Eliminando ${ticketToDelete.id} en n8n...`);
    try {
      const res = await sendDeleteWebhook(ticketToDelete, userRole, activeUserName);
      if (res.ok) {
        showToast('success', `✅ Ticket ${ticketToDelete.id} eliminado en n8n (200 OK)`);
      } else {
        showToast('error', `⚠️ Eliminado localmente; error n8n (${res.status || 'fallo'}): ${res.error || 'Revisa consola'}`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error de conexión';
      console.error('[App] sendDeleteWebhook exception:', err);
      showToast('error', `❌ Eliminado localmente; error de red: ${msg}`);
    }
  };

  const nextTicketId = React.useMemo(() => {
    return `TIC-${getNextTicketNumber(tickets)}`;
  }, [tickets]);

  const handleCreateTicket = async (newTicketData: Omit<Ticket, 'id' | 'createdDate' | 'comments'>) => {
    // Generate next ticket ID sequence
    const nextNum = getNextTicketNumber(tickets);
    const newId = `TIC-${nextNum}`;
    try {
      localStorage.setItem(LAST_TICKET_SEQ_KEY, String(nextNum));
    } catch {
      // Ignore localStorage errors
    }

    const authorName = authSession ? authSession.username : (userRole === 'admin' ? 'OJEAN' : 'Ana Pérez');

    const newTicket: Ticket = {
      ...newTicketData,
      id: newId,
      createdDate: new Date().toISOString().split('T')[0],
      comments: [],
      reporter: newTicketData.reporter?.trim() || authorName
    };

    setTickets(prev => [newTicket, ...prev]);

    // Enviar datos al webhook de n8n (tanto admin como no-admin)
    showToast('info', `Enviando ticket ${newTicket.id} al webhook...`);
    try {
      const res = await sendTicketWebhook(newTicket, userRole, 'create', undefined, authorName);
      if (res.ok) {
        showToast('success', `✅ Ticket ${newTicket.id} creado y enviado a n8n con éxito (200 OK)`);
      } else {
        showToast('error', `⚠️ Error de n8n al crear (${res.status || 'fallo'}): ${res.error || 'Revisa consola'}`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error de conexión';
      console.error('[App] sendTicketWebhook exception:', err);
      showToast('error', `❌ Error de red al crear ticket en webhook: ${msg}`);
    }
  };

  const getHeaderTitle = () => {
    switch (activeFilter) {
      case 'my': return 'Mis Tickets Asignados';
      case 'reported': return 'Tickets Reportados por Mí';
      case 'urgent': return 'Tickets de Prioridad Urgente';
      case 'all':
      default:
        return 'Todos los Tickets Internos';
    }
  };

  return (
    <div className="app-container">
      <Sidebar
        activeFilter={activeFilter}
        setActiveFilter={setActiveFilter}
        counts={counts}
        userRole={userRole}
        activeUsername={authSession.username}
        onLogout={handleLogout}
        onToggleRole={handleToggleRole}
      />

      <main className="main-content">
        <Header
          activeView={activeView}
          setActiveView={setActiveView}
          title={getHeaderTitle()}
          onCreateTicketClick={() => setIsCreateModalOpen(true)}
          userRole={userRole}
          onToggleRole={handleToggleRole}
        />

        <div className="content-pane">
          {isLoadingTickets ? (
            <div style={{ padding: '48px', textAlign: 'center', color: '#64748b', fontSize: '14px' }}>
              Cargando tickets desde n8n...
            </div>
          ) : (
            <>
              {activeView === 'board' && (
                <KanbanBoard
                  tickets={filteredTickets}
                  onTicketClick={handleTicketClick}
                  onMoveTicket={handleMoveTicket}
                  userRole={userRole}
                />
              )}

              {activeView === 'list' && (
                <TicketList
                  tickets={filteredTickets}
                  onTicketClick={handleTicketClick}
                  userRole={userRole}
                />
              )}

              {activeView === 'calendar' && (
                <CalendarView
                  tickets={filteredTickets}
                  onTicketClick={handleTicketClick}
                />
              )}
            </>
          )}
        </div>
      </main>

      <TicketDrawer
        ticket={selectedTicket}
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        onUpdateTicket={handleUpdateTicket}
        onDeleteTicket={handleDeleteTicket}
        userRole={userRole}
        currentUsername={authSession.username}
      />

      <CreateTicketModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreateTicket={handleCreateTicket}
        userRole={userRole}
        currentUsername={authSession.username}
        nextTicketId={nextTicketId}
      />

      {toast && (
        <div style={{
          position: 'fixed',
          top: '24px',
          right: '24px',
          zIndex: 99999,
          padding: '12px 20px',
          borderRadius: '8px',
          backgroundColor: toast.type === 'success' ? '#10b981' : toast.type === 'error' ? '#ef4444' : '#002d72',
          color: '#ffffff',
          fontSize: '13px',
          fontWeight: 600,
          boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          maxWidth: '460px'
        }}>
          <span>{toast.message}</span>
          <button
            onClick={() => setToast(null)}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#ffffff',
              cursor: 'pointer',
              fontSize: '16px',
              lineHeight: 1,
              padding: '0 4px',
              opacity: 0.8
            }}
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}

export default App;
