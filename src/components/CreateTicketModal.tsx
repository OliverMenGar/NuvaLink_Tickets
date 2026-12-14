import React from 'react';
import type { Ticket, TicketPriority } from '../types';
import { X } from 'lucide-react';

interface CreateTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateTicket: (ticket: Omit<Ticket, 'id' | 'createdDate' | 'comments'>) => Promise<void> | void;
  userRole: 'admin' | 'requester';
  currentUsername: string;
  nextTicketId: string;
}

export const CreateTicketModal: React.FC<CreateTicketModalProps> = ({
  isOpen,
  onClose,
  onCreateTicket,
  userRole,
  currentUsername,
  nextTicketId
}) => {
  const isAdmin = userRole === 'admin';
  const [title, setTitle] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [requesterArea, setRequesterArea] = React.useState('');
  const [requesterPosition, setRequesterPosition] = React.useState('');
  const [requesterEmail, setRequesterEmail] = React.useState('');
  const [space, setSpace] = React.useState('Tecnología & TI');
  const [priority, setPriority] = React.useState<TicketPriority>('low');
  const [selectedAssignees, setSelectedAssignees] = React.useState<{ name: string; avatarInitials: string }[]>([
    { name: 'Sin asignar', avatarInitials: 'SA' }
  ]);
  const today = new Date().toISOString().split('T')[0];
  const [dueDate, setDueDate] = React.useState(today);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // Cada vez que se abra el modal o cambie el rol, asegurarse de inicializar la fecha y responsables
  React.useEffect(() => {
    if (isOpen) {
      setDueDate(today);
      setSelectedAssignees([{ name: 'Sin asignar', avatarInitials: 'SA' }]);
      setPriority('low');
      setRequesterEmail('');
    }
  }, [isOpen, today]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || isSubmitting) return;

    try {
      setIsSubmitting(true);
      await onCreateTicket({
        title: title.trim(),
        description: description.trim(),
        space: isAdmin ? space : (requesterArea.trim() || 'Tecnología & TI'),
        requesterArea: requesterArea.trim(),
        requesterPosition: requesterPosition.trim(),
        requesterEmail: requesterEmail.trim(),
        priority,
        status: 'to_work',
        assignees: isAdmin ? selectedAssignees : [{ name: 'Sin asignar', avatarInitials: 'SA' }],
        reporter: currentUsername,
        dueDate: isAdmin ? dueDate : today
      });

      // Reset form
      setTitle('');
      setDescription('');
      setRequesterArea('');
      setRequesterPosition('');
      setRequesterEmail('');
      setSpace('Tecnología & TI');
      setPriority('low');
      setSelectedAssignees([{ name: 'Sin asignar', avatarInitials: 'SA' }]);
      setDueDate(today);
      onClose();
    } catch (err) {
      console.error('Error al procesar el ticket:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={`modal-overlay ${isOpen ? 'open' : ''}`} onClick={onClose}>
      <div className="modal-container" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h3 className="modal-title">Crear Nuevo Ticket</h3>
            <span
              style={{
                fontSize: '12px',
                fontWeight: 700,
                padding: '3px 10px',
                borderRadius: '6px',
                backgroundColor: '#e6eefc',
                color: '#002d72',
                border: '1px solid #cbe2f9'
              }}
            >
              {nextTicketId}
            </span>
          </div>
          <button className="drawer-close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-content">
            <div className="form-group">
              <label className="form-label">Título del Ticket *</label>
              <input 
                type="text" 
                className="form-input" 
                placeholder="Ejemplo: Mi licencia de office no esta activa..." 
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Descripción</label>
              <textarea 
                className="form-textarea" 
                placeholder="Describe brevemente el problema..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Nombre del solicitante *</label>
              <input 
                type="text" 
                className="form-input" 
                value={currentUsername}
                disabled
                readOnly
                style={{
                  backgroundColor: '#f1f5f9',
                  cursor: 'not-allowed',
                  color: '#64748b'
                }}
                title="El solicitante se asigna automáticamente según el usuario actual"
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group">
                <label className="form-label">Área del solicitante *</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="Ej: Contabilidad, Ventas, Logística..." 
                  required
                  value={requesterArea}
                  onChange={(e) => setRequesterArea(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Puesto del solicitante *</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="Ej: Analista, Auxiliar, Gerente..." 
                  required
                  value={requesterPosition}
                  onChange={(e) => setRequesterPosition(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Correo electrónico laboral *</label>
              <input 
                type="email" 
                className="form-input" 
                placeholder="Ej: nombre@albapesa.com.mx" 
                required
                value={requesterEmail}
                onChange={(e) => setRequesterEmail(e.target.value)}
              />
            </div>

            {isAdmin && (
              <div style={{ display: 'grid' }}>
                {/* <div className="form-group">
                  <label className="form-label">Área de trabajo</label>
                  <select 
                    className="form-select"
                    value={space}
                    onChange={(e) => setSpace(e.target.value)}
                  >
                    <option value="Tecnología & TI">Tecnología & TI</option>
                    <option value="Operaciones">Operaciones</option>
                    <option value="Finanzas & Facturas">Finanzas & Facturas</option>
                    <option value="Soporte al Cliente">Soporte al Cliente</option>
                  </select>
                </div> */}

                <div className="form-group">
                  <label className="form-label">Prioridad</label>
                  <select 
                    className="form-select"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TicketPriority)}
                  >
                    <option value="low">Baja</option>
                    <option value="normal">Media</option>
                    <option value="high">Alta</option>
                    <option value="urgent">Urgente (Naranja)</option>
                  </select>
                </div>
              </div>
            )}


            {/* Admin puede editar la fecha límite y responsables; No Admin ve la fecha del día fija */}
            {isAdmin ? (
              <>
                <div className="form-group">
                  <label className="form-label">Fecha Límite</label>
                  <input 
                    type="date" 
                    className="form-input"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: '16px' }}>
                  <label className="form-label">Responsables</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '6px' }}>
                    {['OJEAN', 'MLOPEZ', 'RPADILLA'].map((name) => {
                      const isAssigned = selectedAssignees.some(a => a.name === name);
                      return (
                        <button
                          key={name}
                          type="button"
                          onClick={() => {
                            let newAssignees = [...selectedAssignees];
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
                            
                            setSelectedAssignees(newAssignees);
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
                </div>
              </>
            ) : (
              <div className="form-group">
                <label className="form-label">Fecha Solicitada</label>
                <input 
                  type="date" 
                  className="form-input"
                  value={today}
                  disabled
                  readOnly
                  style={{
                    backgroundColor: '#f1f5f9',
                    cursor: 'not-allowed',
                    color: '#64748b'
                  }}
                  title="La fecha solicitada se asigna automáticamente al día de hoy"
                />
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={isSubmitting}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Enviando...' : 'Crear Ticket'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
