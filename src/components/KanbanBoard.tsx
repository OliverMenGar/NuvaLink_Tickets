import React from 'react';
import type { Ticket, TicketStatus } from '../types';
import { Calendar, MessageSquare, AlertCircle } from 'lucide-react';

interface KanbanBoardProps {
  tickets: Ticket[];
  onTicketClick: (ticket: Ticket) => void;
  onMoveTicket: (ticketId: string, newStatus: TicketStatus) => void;
  userRole: 'admin' | 'requester';
}

interface Column {
  id: TicketStatus;
  title: string;
  color: string;
}

const COLUMNS: Column[] = [
  { id: 'to_work', title: 'Por Hacer', color: '#64748b' },
  { id: 'progress', title: 'En Progreso', color: '#002d72' }, // Azul Rey
  { id: 'review', title: 'En Revisión', color: '#f97316' },   // Naranja
  { id: 'completed', title: 'Completado', color: '#10b981' }   // Verde
];

let activeDragTicketId: string | null = null;

export const KanbanBoard: React.FC<KanbanBoardProps> = ({
  tickets,
  onTicketClick,
  onMoveTicket,
  userRole
}) => {
  const isAdmin = userRole === 'admin';
  const [draggedOverColumn, setDraggedOverColumn] = React.useState<TicketStatus | null>(null);

  const handleDragStart = (e: React.DragEvent, ticketId: string) => {
    if (!isAdmin) {
      e.preventDefault();
      return;
    }
    activeDragTicketId = ticketId;
    try {
      e.dataTransfer.setData('text/plain', ticketId);
      e.dataTransfer.setData('text', ticketId);
    } catch {
      // Ignore
    }
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, status: TicketStatus) => {
    if (!isAdmin) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = 'move';
    }
    setDraggedOverColumn(status);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (!isAdmin) return;
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setDraggedOverColumn(null);
    }
  };

  const handleDrop = (e: React.DragEvent, status: TicketStatus) => {
    e.preventDefault();
    e.stopPropagation();
    setDraggedOverColumn(null);

    if (!isAdmin) return;

    let ticketId = '';
    try {
      ticketId = e.dataTransfer.getData('text/plain') || e.dataTransfer.getData('text');
    } catch {
      // Ignore
    }
    if (!ticketId && activeDragTicketId) {
      ticketId = activeDragTicketId;
    }

    console.log('[KanbanBoard] Drop event fired. Ticket ID:', ticketId, 'Column Status:', status);
    if (ticketId) {
      onMoveTicket(ticketId, status);
    }

    setTimeout(() => {
      activeDragTicketId = null;
    }, 500);
  };

  const handleDragEnd = () => {
    setDraggedOverColumn(null);
    setTimeout(() => {
      activeDragTicketId = null;
    }, 500);
  };

  const formatPriority = (priority: string) => {
    switch (priority) {
      case 'urgent': return { label: 'Urgente', className: 'urgent' };
      case 'high': return { label: 'Alta', className: 'high' };
      case 'normal': return { label: 'Media', className: 'normal' };
      case 'low': return { label: 'Baja', className: 'low' };
      default: return { label: priority, className: 'low' };
    }
  };

  const getPriorityClass = (priority: string) => {
    return `priority-${priority}`;
  };

  return (
    <div className="board-container">
      {COLUMNS.map((column) => {
        const columnTickets = tickets.filter(t => t.status === column.id || (column.id === 'to_work' && t.status === 'todo'));
        const isDraggedOver = draggedOverColumn === column.id;

        return (
          <div
            key={column.id}
            className="board-column"
            style={{
              backgroundColor: isDraggedOver ? '#e2e8f0' : undefined,
              transition: 'background-color 0.2s ease',
              border: isDraggedOver ? '2px dashed var(--color-blue-rey)' : '2px solid transparent'
            }}
            onDragOver={isAdmin ? (e) => handleDragOver(e, column.id) : undefined}
            onDragEnter={isAdmin ? (e) => handleDragOver(e, column.id) : undefined}
            onDragLeave={isAdmin ? handleDragLeave : undefined}
            onDrop={isAdmin ? (e) => handleDrop(e, column.id) : undefined}
          >
            <div className="board-column-header" style={{ pointerEvents: 'none' }}>
              <div className="board-column-title-container">
                <span className="board-column-dot" style={{ backgroundColor: column.color }}></span>
                <span className="board-column-title">{column.title}</span>
              </div>
              <span className="board-column-count">{columnTickets.length}</span>
            </div>

            <div 
              className="board-cards-container"
              onDragOver={isAdmin ? (e) => handleDragOver(e, column.id) : undefined}
              onDragEnter={isAdmin ? (e) => handleDragOver(e, column.id) : undefined}
              onDrop={isAdmin ? (e) => handleDrop(e, column.id) : undefined}
            >
              {columnTickets.length === 0 ? (
                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flex: 1,
                  minHeight: '100px',
                  color: '#94a3b8',
                  fontSize: '11px',
                  border: '1px dashed #cbd5e1',
                  borderRadius: '8px',
                  padding: '12px',
                  textAlign: 'center',
                  pointerEvents: 'none'
                }}>
                  {isAdmin ? 'Arrastra tareas aquí' : 'Sin tareas'}
                </div>
              ) : (
                columnTickets.map((ticket) => {
                  const prio = formatPriority(ticket.priority);
                  const isOverdue = new Date(ticket.dueDate) < new Date() && ticket.status !== 'completed';

                  return (
                    <div
                      key={ticket.id}
                      className={`ticket-card ${getPriorityClass(ticket.priority)}`}
                      draggable={isAdmin}
                      onDragStart={isAdmin ? (e) => handleDragStart(e, ticket.id) : undefined}
                      onDragEnd={isAdmin ? handleDragEnd : undefined}
                      onDragOver={isAdmin ? (e) => handleDragOver(e, column.id) : undefined}
                      onDrop={isAdmin ? (e) => handleDrop(e, column.id) : undefined}
                      style={{ cursor: isAdmin ? 'grab' : 'pointer' }}
                      onClick={() => onTicketClick(ticket)}
                    >
                      <div className="ticket-card-header">
                        <span className="ticket-card-key">{ticket.id}</span>
                        <span className={`ticket-card-priority-badge ${prio.className}`}>
                          {prio.label}
                        </span>
                      </div>

                      <div className="ticket-card-title">{ticket.title}</div>

                      {isAdmin && (
                        <div style={{ fontSize: '12px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          {(() => {
                            const getSpaceStyles = (s: string) => {
                              switch (s) {
                                case 'Tecnología & TI':
                                case 'Sistemas':
                                  return { backgroundColor: '#e6eefc', color: '#002d72', border: '1px solid #cbe2f9' };
                                case 'Operaciones':
                                  return { backgroundColor: '#fff7ed', color: '#f97316', border: '1px solid #ffedd5' };
                                case 'Finanzas & Facturas':
                                  return { backgroundColor: '#ecfdf5', color: '#10b981', border: '1px solid #d1fae5' };
                                case 'Soporte al Cliente':
                                  return { backgroundColor: '#faf5ff', color: '#a855f7', border: '1px solid #f3e8ff' };
                                default:
                                  return { backgroundColor: '#f1f5f9', color: '#475569', border: '1px solid #e2e8f0' };
                              }
                            };
                            const styles = getSpaceStyles(ticket.space);
                            return (
                              <span style={{ 
                                fontSize: '10px', 
                                padding: '2px 8px', 
                                borderRadius: '4px', 
                                fontWeight: 600,
                                ...styles 
                              }}>
                                {ticket.space}
                              </span>
                            );
                          })()}
                        </div>
                      )}

                      <div className="ticket-card-footer">
                        <div className={`ticket-card-date ${isOverdue ? 'overdue' : ''}`}>
                          <Calendar size={12} />
                          <span>{ticket.dueDate}</span>
                          {isOverdue && <AlertCircle size={10} style={{ marginLeft: '2px' }} />}
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          {ticket.comments.length > 0 && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '2px', fontSize: '11px', color: '#64748b' }}>
                              <MessageSquare size={12} />
                               <span>{ticket.comments.length}</span>
                            </div>
                          )}
                          <div style={{ display: 'flex', alignItems: 'center' }}>
                            {ticket.assignees.map((assignee, idx) => (
                              <div
                                key={idx}
                                className={`avatar ${ticket.priority === 'urgent' ? 'orange' : ''}`}
                                style={{
                                  width: '22px',
                                  height: '22px',
                                  fontSize: '9px',
                                  marginLeft: idx > 0 ? '-8px' : '0',
                                  border: '1.5px solid var(--color-white)',
                                  boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                                }}
                              >
                                {assignee.avatarInitials}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
