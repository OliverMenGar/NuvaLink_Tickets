import React from 'react';
import { 
  Bell,
  Plus, 
  Grid, 
  List, 
  Calendar
} from 'lucide-react';

interface HeaderProps {
  activeView: 'list' | 'board' | 'calendar';
  setActiveView: (view: 'list' | 'board' | 'calendar') => void;
  title: string;
  onCreateTicketClick: () => void;
  userRole?: 'admin' | 'requester';
  onToggleRole?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  setActiveView,
  title,
  onCreateTicketClick,
  userRole,
  onToggleRole
}) => {
  return (
    <header className="header">
      <div className="header-left">
        <h2 className="header-title">
          {title}
        </h2>
      </div>

      <div className="view-selector">
        <button 
          className={`view-btn ${activeView === 'board' ? 'active' : ''}`}
          onClick={() => setActiveView('board')}
          title="Vista Tablero Kanban"
        >
          <Grid size={15} />
          <span>Tablero</span>
        </button>
        <button 
          className={`view-btn ${activeView === 'list' ? 'active' : ''}`}
          onClick={() => setActiveView('list')}
          title="Vista Lista de Tickets"
        >
          <List size={15} />
          <span>Lista</span>
        </button>
        <button 
          className={`view-btn ${activeView === 'calendar' ? 'active' : ''}`}
          onClick={() => setActiveView('calendar')}
          title="Vista Calendario"
        >
          <Calendar size={15} />
          <span>Calendario</span>
        </button>
      </div>

      <div className="header-right">
        {onToggleRole && (
          <button
            onClick={onToggleRole}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '20px',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              border: userRole === 'admin' ? '1px solid #fed7aa' : '1px solid #bfdbfe',
              backgroundColor: userRole === 'admin' ? '#fff7ed' : '#eff6ff',
              color: userRole === 'admin' ? '#ea580c' : '#1d4ed8',
              transition: 'all 0.2s ease'
            }}
            title="Alternar entre vista Admin y No Admin"
          >
            <span>Vista: {userRole === 'admin' ? '👑 Admin' : '👤 No Admin'}</span>
          </button>
        )}

        <button 
          className="btn-create-ticket-header"
          onClick={onCreateTicketClick}
        >
          <Plus size={16} />
          <span>Crear Ticket</span>
        </button>

        <div className="header-bell-container">
          <Bell size={20} />
          <span className="header-bell-badge"></span>
        </div>
      </div>
    </header>
  );
};
