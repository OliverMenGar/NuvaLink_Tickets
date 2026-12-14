import React from 'react';
import type { Ticket } from '../types';
import { Calendar, ShieldAlert } from 'lucide-react';

interface TicketListProps {
  tickets: Ticket[];
  onTicketClick: (ticket: Ticket) => void;
  userRole?: 'admin' | 'requester';
}

export const TicketList: React.FC<TicketListProps> = ({ tickets, onTicketClick, userRole = 'admin' }) => {
  const isAdmin = userRole === 'admin';
  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'to_work':
      case 'todo':
        return 'Por Hacer';
      case 'progress': return 'En Progreso';
      case 'review': return 'En Revisión';
      case 'completed': return 'Completado';
      default: return status;
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return <span className="badge-priority bg-orange-light text-orange">Urgente</span>;
      case 'high':
        return <span className="badge-priority" style={{ backgroundColor: '#fef2f2', color: '#ef4444' }}>Alta</span>;
      case 'normal':
        return <span className="badge-priority" style={{ backgroundColor: '#e6eefc', color: '#002d72' }}>Media</span>;
      case 'low':
      default:
        return <span className="badge-priority" style={{ backgroundColor: '#f1f5f9', color: '#64748b' }}>Baja</span>;
    }
  };

  return (
    <div className="list-container">
      {tickets.length === 0 ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
          No se encontraron tickets con los filtros actuales.
        </div>
      ) : (
        <table className="list-table">
          <thead>
            <tr>
              <th style={{ width: '100px' }}>Clave</th>
              <th>Título</th>
              {isAdmin && <th>Área de trabajo</th>}
              <th>Prioridad</th>
              <th>Estado</th>
              <th>Responsable</th>
              <th>Fecha Límite</th>
              <th>Fecha Inicio</th>
              <th>Reportero</th>
            </tr>
          </thead>
          <tbody>
            {tickets.map((ticket) => {
              const isOverdue = new Date(ticket.dueDate) < new Date() && ticket.status !== 'completed';

              return (
                <tr key={ticket.id} onClick={() => onTicketClick(ticket)}>
                  <td style={{ fontWeight: 700, color: '#64748b' }}>{ticket.id}</td>
                  <td className="ticket-title-cell">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {ticket.priority === 'urgent' && <ShieldAlert size={16} className="text-orange" />}
                      {ticket.title}
                    </div>
                  </td>
                  {isAdmin && (
                    <td>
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
                            fontSize: '11px',
                            padding: '4px 10px',
                            borderRadius: '6px',
                            fontWeight: 600,
                            ...styles
                          }}>
                            {ticket.space}
                          </span>
                        );
                      })()}
                    </td>
                  )}
                  <td>{getPriorityBadge(ticket.priority)}</td>
                  <td>
                    <span className={`status-badge ${ticket.status}`}>
                      {getStatusLabel(ticket.status)}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        {ticket.assignees.map((assignee, idx) => (
                          <div 
                            key={idx}
                            className={`avatar ${ticket.priority === 'urgent' ? 'orange' : ''}`} 
                            style={{ 
                              width: '24px', 
                              height: '24px', 
                              fontSize: '10px',
                              marginLeft: idx > 0 ? '-8px' : '0',
                              border: '1.5px solid var(--color-white)',
                              boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                            }}
                          >
                            
                            {assignee.avatarInitials}
                          </div>
                        ))}
                      </div>
                      <span style={{ fontSize: '13px', fontWeight: 500 }}>
                        {ticket.assignees.map(a => a.name).join(', ')}
                      </span>
                    </div>
                  </td>
                  <td style={{ color: isOverdue ? 'var(--color-orange)' : 'inherit', fontWeight: isOverdue ? 600 : 'normal' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Calendar size={14} />
                      <span>{ticket.dueDate}</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
};
