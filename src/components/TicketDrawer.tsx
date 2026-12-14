import React from 'react';
import type { Ticket, TicketStatus, TicketPriority, UserRole } from '../types';
import { X, Trash, Save } from 'lucide-react';

interface TicketDrawerProps {
  ticket: Ticket | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdateTicket: (updatedTicket: Ticket) => void;
  onDeleteTicket: (ticketId: string) => void;
  userRole: UserRole;
  currentUsername: string;
}

export const TicketDrawer: React.FC<TicketDrawerProps> = ({
  ticket,
  isOpen,
  onClose,
  onUpdateTicket,
  onDeleteTicket,
  userRole
}) => {
  const [title, setTitle] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [requesterEmail, setRequesterEmail] = React.useState('');
  const [reporter, setReporter] = React.useState('');
  const [status, setStatus] = React.useState<TicketStatus>('to_work');
  const [priority, setPriority] = React.useState<TicketPriority>('normal');
  const [dueDate, setDueDate] = React.useState('');

  // Sync state when ticket changes
  React.useEffect(() => {
    if (ticket) {
      setTitle(ticket.title);
      setDescription(ticket.description);
      setRequesterEmail(ticket.requesterEmail || '');
      setReporter(ticket.reporter);
      setStatus(ticket.status === 'todo' ? 'to_work' : ticket.status);
      setPriority(ticket.priority);
      setDueDate(ticket.dueDate);
    }
  }, [ticket]);

  if (!ticket) return null;

  const normalizedTicketStatus = ticket.status === 'todo' ? 'to_work' : ticket.status;
  const hasChanges =
    title.trim() !== ticket.title ||
    description !== ticket.description ||
    requesterEmail.trim() !== (ticket.requesterEmail || '') ||
    reporter.trim() !== ticket.reporter ||
    status !== normalizedTicketStatus ||
    priority !== ticket.priority ||
    dueDate !== ticket.dueDate;

  const buildUpdatedTicket = (overrides: Partial<Ticket> = {}): Ticket => ({
    ...ticket,
    title: title.trim() || ticket.title,
    description,
    requesterEmail: requesterEmail.trim(),
    reporter: reporter.trim() || ticket.reporter,
    status,
    priority,
    dueDate,
    ...overrides
  });

  const handleSaveChanges = () => {
    if (userRole !== 'admin') return;
    if (!title.trim()) return;
    onUpdateTicket(buildUpdatedTicket());
  };

  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (userRole !== 'admin') return;
    setStatus(e.target.value as TicketStatus);
  };

  const handlePriorityChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setPriority(e.target.value as TicketPriority);
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDueDate(e.target.value);
  };

  return (
    <div className={`drawer-overlay ${isOpen ? 'open' : ''}`} onClick={onClose}>
      <div className="drawer-container" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div className="drawer-header-left">
            <span className="drawer-ticket-key">{ticket.id}</span>
            {userRole === 'admin' && (
              <span style={{
                fontSize: '11px',
                padding: '2px 8px',
                backgroundColor: '#f1f5f9',
                borderRadius: '12px',
                color: '#64748b',
                fontWeight: 600
              }}>
                {ticket.space}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            {userRole === 'admin' && (
              <button
                className="btn btn-secondary"
                style={{ color: '#ef4444', borderColor: '#fee2e2', padding: '6px' }}
                onClick={() => {
                  if (confirm('¿Estás seguro de eliminar este ticket?')) {
                    onDeleteTicket(ticket.id);
                  }
                }}
                title="Eliminar ticket"
              >
                <Trash size={16} />
              </button>
            )}
            <button className="drawer-close-btn" onClick={onClose}>
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="drawer-content">
          <div>
            <input
              type="text"
              className="drawer-title-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Título del Ticket"
              disabled={userRole !== 'admin'}
            />
          </div>

          <div className="drawer-meta-section">
            <div className="meta-field">
              <span className="meta-label">Estado</span>
              <select
                className="meta-value-select"
                value={status}
                onChange={handleStatusChange}
                disabled={userRole !== 'admin'}
                style={{
                  cursor: userRole === 'admin' ? 'pointer' : 'not-allowed',
                  opacity: userRole === 'admin' ? 1 : 0.8
                }}
              >
                <option value="to_work">Por Hacer</option>
                <option value="progress">En Progreso</option>
                <option value="review">En Revisión</option>
                <option value="completed">Completado</option>
              </select>
            </div>

            {userRole === 'admin' && (
              <div className="meta-field">
                <span className="meta-label">Prioridad</span>
                <select
                  className="meta-value-select"
                  value={priority}
                  onChange={handlePriorityChange}
                >
                  <option value="low">Baja</option>
                  <option value="normal">Media</option>
                  <option value="high">Alta</option>
                  <option value="urgent">Urgente (Naranja)</option>
                </select>
              </div>
            )}

            <div className="meta-field" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '8px' }}>
              <span className="meta-label">Responsables</span>
              {userRole === 'admin' ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '4px' }}>
                  {['OJEAN', 'MLOPEZ', 'RPADILLA'].map((name) => {
                    const isAssigned = ticket.assignees.some(a => a.name === name);
                    return (
                      <button
                        key={name}
                        type="button"
                        onClick={() => {
                          let newAssignees = [...ticket.assignees];
                          // Remove "Sin asignar" if adding real users
                          newAssignees = newAssignees.filter(a => a.name !== 'Sin asignar');
                          
                          if (isAssigned) {
                            newAssignees = newAssignees.filter(a => a.name !== name);
                          } else {
                            const initials = name.substring(0, 2).toUpperCase();
                            newAssignees.push({ name, avatarInitials: initials });
                          }
                          
                          if (newAssignees.length === 0) {
                            newAssignees = [{ name: 'Sin asignar', avatarInitials: 'SA' }];
                          }
                          
                          onUpdateTicket(buildUpdatedTicket({
                            assignees: newAssignees
                          }));
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '6px 12px',
                          borderRadius: '20px',
                          border: isAssigned ? '1.5px solid var(--color-blue-rey)' : '1.5px solid #cbd5e1',
                          backgroundColor: isAssigned ? 'var(--color-blue-rey-light)' : 'var(--color-white)',
                          color: isAssigned ? 'var(--color-blue-rey)' : 'var(--color-text-normal)',
                          cursor: 'pointer',
                          fontSize: '12px',
                          fontWeight: 600,
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <div 
                          className="avatar" 
                          style={{ 
                            width: '18px', 
                            height: '18px', 
                            fontSize: '8px', 
                            backgroundColor: isAssigned ? 'var(--color-blue-rey)' : '#cbd5e1',
                            color: '#ffffff',
                            border: 'none',
                            boxShadow: 'none'
                          }}
                        >
                          {name.substring(0, 2).toUpperCase()}
                        </div>
                        <span>{name}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                  {ticket.assignees.map((assignee, idx) => (
                    <div key={idx} className="meta-value-static" style={{ border: '1px solid var(--color-border)', padding: '4px 10px', borderRadius: '20px' }}>
                      <div className={`avatar ${ticket.priority === 'urgent' ? 'orange' : ''}`} style={{ width: '20px', height: '20px', fontSize: '9px' }}>
                        {assignee.avatarInitials}
                      </div>
                      <span style={{ fontSize: '12px' }}>{assignee.name}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {userRole === 'admin' ? (
              <div className="meta-field">
                <span className="meta-label">Fecha Límite</span>
                <input
                  type="date"
                  className="meta-value-select"
                  value={dueDate}
                  onChange={handleDateChange}
                />
              </div>
            ) : (
              <div className="meta-field">
                <span className="meta-label">Fecha Solicitada</span>
                <span className="meta-value-static" style={{ fontSize: '13px', color: '#475569' }}>
                  {ticket.dueDate || 'Sin fecha asignada'}
                </span>
              </div>
            )}

            {userRole === 'admin' ? (
              <div className="meta-field">
                <span className="meta-label">Solicitante</span>
                <input
                  type="text"
                  className="meta-value-select"
                  value={reporter}
                  onChange={(e) => setReporter(e.target.value)}
                  placeholder="Nombre del solicitante"
                  style={{ flex: 1 }}
                />
              </div>
            ) : (
              <div className="meta-field">
                <span className="meta-label">Solicitante</span>
                <div className="meta-value-static" style={{ fontWeight: 600, color: '#334155', gap: '6px' }}>
                  <div className="avatar" style={{ width: '20px', height: '20px', fontSize: '9px', backgroundColor: '#e2e8f0', color: '#475569', border: 'none', boxShadow: 'none' }}>
                    {ticket.reporter.substring(0, 2).toUpperCase()}
                  </div>
                  <span>{ticket.reporter}</span>
                </div>
              </div>
            )}

            {ticket.requesterArea && (
              <div className="meta-field">
                <span className="meta-label">Área</span>
                <span className="meta-value-static" style={{ fontSize: '13px', color: '#334155', fontWeight: 500 }}>
                  {ticket.requesterArea}
                </span>
              </div>
            )}

            {ticket.requesterPosition && (
              <div className="meta-field">
                <span className="meta-label">Puesto</span>
                <span className="meta-value-static" style={{ fontSize: '13px', color: '#334155', fontWeight: 500 }}>
                  {ticket.requesterPosition}
                </span>
              </div>
            )}

            {userRole === 'admin' ? (
              <div className="meta-field">
                <span className="meta-label">Correo</span>
                <input
                  type="email"
                  className="meta-value-select"
                  value={requesterEmail}
                  onChange={(e) => setRequesterEmail(e.target.value)}
                  placeholder="usuario@albapesa.com"
                  style={{ flex: 1 }}
                />
              </div>
            ) : (
              ticket.requesterEmail && (
                <div className="meta-field">
                  <span className="meta-label">Correo</span>
                  <span className="meta-value-static" style={{ fontSize: '13px', color: '#334155', fontWeight: 500 }}>
                    {ticket.requesterEmail}
                  </span>
                </div>
              )
            )}
          </div>

          <div className="drawer-description-section">
            <span className="meta-label">Descripción</span>
            <textarea
              className="drawer-description-textarea"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Añade una descripción detallada para este ticket..."
              disabled={userRole !== 'admin'}
            />
          </div>

          {userRole === 'admin' && (
            <div style={{
              marginTop: '16px',
              paddingTop: '16px',
              borderTop: '1px solid var(--color-border)',
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '10px'
            }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleSaveChanges}
                disabled={!title.trim()}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  width: '100%',
                  justifyContent: 'center',
                  opacity: hasChanges ? 1 : 0.85
                }}
              >
                <Save size={16} />
                <span>{hasChanges ? 'Guardar Cambios' : 'Guardar'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
