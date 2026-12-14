import React from 'react';
import {
  Inbox,
  Settings,
  ChevronDown,
  ChevronRight,
  AlertTriangle,
  User,
  Activity,
  Plus,
  LogOut,
  Globe,
  Newspaper,
  Folder,
  Users,
  CreditCard,
  DollarSign
} from 'lucide-react';

import type { UserRole } from '../types';

interface SidebarProps {
  activeFilter: 'all' | 'my' | 'reported' | 'urgent';
  setActiveFilter: (filter: 'all' | 'my' | 'reported' | 'urgent') => void;
  counts: {
    all: number;
    my: number;
    reported: number;
    urgent: number;
  };
  userRole: UserRole;
  activeUsername?: string;
  onLogout?: () => void;
  onToggleRole?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeFilter,
  setActiveFilter,
  counts,
  userRole,
  activeUsername,
  onLogout,
  onToggleRole
}) => {
  const [ticketsExpanded, setTicketsExpanded] = React.useState(true);
  const [intranetExpanded, setIntranetExpanded] = React.useState(false);
  const [proveedoresExpanded, setProveedoresExpanded] = React.useState(false);

  return (
    <aside className="sidebar">
      <div className="sidebar-header" style={{ justifyContent: 'center', padding: '0 10px' }}>
        <img src="/imgs/LogoAzul.webp" alt="Logo Alba" style={{ height: '44px', maxWidth: '100%', objectFit: 'contain' }} />
      </div>

      <div className="sidebar-content">
        <div>
          <div className="sidebar-section-title">Accesos rápidos</div>


          {/* Section: Intranet */}
          <div className="space-item-header" onClick={() => setIntranetExpanded(!intranetExpanded)} style={{ marginBottom: '4px', marginTop: '12px', cursor: 'pointer' }}>
            {/* {intranetExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            <span style={{ fontSize: '13px', fontWeight: 600 }}>Intranet</span> */}
          </div>

          {intranetExpanded && (
            <div style={{ paddingLeft: '16px' }}>
              <ul className="sidebar-menu">
                <li className="sidebar-item">
                  <Globe size={18} />
                  <span>Inicio Intranet</span>
                </li>
                <li className="sidebar-item">
                  <Newspaper size={18} />
                  <span>Noticias y Avisos</span>
                </li>
                <li className="sidebar-item">
                  <Folder size={18} />
                  <span>Documentos Internos</span>
                </li>
              </ul>
            </div>
          )}

          {/* Section: Tickets */}
          <div className="space-item-header" onClick={() => setTicketsExpanded(!ticketsExpanded)} style={{ marginBottom: '4px', cursor: 'pointer' }}>
            {ticketsExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            <span style={{ fontSize: '13px', fontWeight: 600 }}>Tickets</span>
          </div>

          {ticketsExpanded && (
            <div style={{ paddingLeft: '16px' }}>
              <ul className="sidebar-menu">
                {userRole === 'admin' ? (
                  <>
                    <li
                      className={`sidebar-item ${activeFilter === 'all' ? 'active' : ''}`}
                      onClick={() => setActiveFilter('all')}
                    >
                      <Inbox size={18} />
                      <span>Todos los Tickets</span>
                      <span className="sidebar-item-count">{counts.all}</span>
                    </li>
                    <li
                      className={`sidebar-item ${activeFilter === 'my' ? 'active' : ''}`}
                      onClick={() => setActiveFilter('my')}
                    >
                      <User size={18} />
                      <span>Mis Tickets Asignados</span>
                      <span className="sidebar-item-count">{counts.my}</span>
                    </li>
                    <li
                      className={`sidebar-item ${activeFilter === 'reported' ? 'active' : ''}`}
                      onClick={() => setActiveFilter('reported')}
                    >
                      <Activity size={18} />
                      <span>Reportados por mi</span>
                      <span className="sidebar-item-count">{counts.reported}</span>
                    </li>
                    <li
                      className={`sidebar-item ${activeFilter === 'urgent' ? 'active' : ''}`}
                      onClick={() => setActiveFilter('urgent')}
                    >
                      <AlertTriangle size={18} className="text-orange" />
                      <span className="text-orange" style={{ fontWeight: activeFilter === 'urgent' ? '600' : 'normal' }}>Tickets Urgentes</span>
                      <span className="sidebar-item-count bg-orange-light text-orange">{counts.urgent}</span>
                    </li>
                  </>
                ) : (
                  <li
                    className={`sidebar-item ${activeFilter === 'reported' ? 'active' : ''}`}
                    onClick={() => setActiveFilter('reported')}
                  >
                    <Activity size={18} />
                    <span>Reportados por mi</span>
                    <span className="sidebar-item-count">{counts.reported}</span>
                  </li>
                )}
              </ul>

              {userRole === 'admin' && (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px', marginBottom: '8px', padding: '0 8px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-text-light)', letterSpacing: '0.05em' }}>Áreas de trabajo</span>
                    <Plus size={12} className="cursor-pointer" style={{ color: 'var(--color-text-light)' }} />
                  </div>
                  <ul className="sidebar-spaces-list" style={{ paddingLeft: '8px', marginBottom: '16px' }}>
                    <li className="sidebar-item">
                      <span className="space-color-dot" style={{ backgroundColor: '#002d72' }}></span>
                      <span style={{ fontSize: '13px' }}>Sistemas</span>
                    </li>
                    <li className="sidebar-item">
                      <span className="space-color-dot" style={{ backgroundColor: '#f97316' }}></span>
                      <span style={{ fontSize: '13px' }}>Administración</span>
                    </li>
                    <li className="sidebar-item">
                      <span className="space-color-dot" style={{ backgroundColor: '#10b981' }}></span>
                      <span style={{ fontSize: '13px' }}>RH</span>
                    </li>
                    <li className="sidebar-item">
                      <span className="space-color-dot" style={{ backgroundColor: '#a855f7' }}></span>
                      <span style={{ fontSize: '13px' }}>Mascotas</span>
                    </li>
                  </ul>
                </>
              )}
            </div>
          )}

          {/* Section: Proveedores */}
          <div className="space-item-header" onClick={() => setProveedoresExpanded(!proveedoresExpanded)} style={{ marginBottom: '4px', marginTop: '12px', cursor: 'pointer' }}>
            {/* {proveedoresExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />} */}
             {/* <span style={{ fontSize: '13px', fontWeight: 600 }}>Proveedores</span>  */}
          </div>

          {proveedoresExpanded && (
            <div style={{ paddingLeft: '16px' }}>
              <ul className="sidebar-menu">
                <li className="sidebar-item">
                  <Users size={18} />
                  <span>Listado de Proveedores</span>
                </li>
                <li className="sidebar-item">
                  <CreditCard size={18} />
                  <span>Facturas Recibidas</span>
                </li>
                <li className="sidebar-item">
                  <DollarSign size={18} />
                  <span>Pagos Programados</span>
                </li>
              </ul>
            </div>
          )}
        </div>
      </div>

      <div className="sidebar-user" style={{ flexDirection: 'column', gap: '10px', alignItems: 'stretch' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div className={`avatar ${userRole === 'requester' ? 'orange' : ''}`} style={{ width: '36px', height: '36px', fontSize: '13px' }}>
            {activeUsername ? activeUsername.substring(0, 2).toUpperCase() : (userRole === 'admin' ? 'OJ' : 'AP')}
          </div>
          <div className="user-info" style={{ flexGrow: 1 }}>
            <span className="user-name">{activeUsername || (userRole === 'admin' ? 'OJEAN' : 'Ana Pérez')}</span>
            <span className="user-role">{userRole === 'admin' ? 'Sistemas (Admin)' : 'Usuario Solicitante'}</span>
          </div>
          {onLogout ? (
            <button
              onClick={onLogout}
              title="Cerrar sesión"
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                color: '#ef4444',
                padding: '4px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <LogOut size={18} />
            </button>
          ) : (
            <Settings size={18} style={{ color: '#64748b', cursor: 'pointer' }} />
          )}
        </div>

        {onToggleRole && (
          <button
            onClick={onToggleRole}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              padding: '7px 12px',
              borderRadius: '6px',
              border: userRole === 'admin' ? '1px solid #fed7aa' : '1px solid #bfdbfe',
              backgroundColor: userRole === 'admin' ? '#fff7ed' : '#eff6ff',
              color: userRole === 'admin' ? '#ea580c' : '#1d4ed8',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              width: '100%'
            }}
            title="Alternar entre vista Admin y No Admin"
          >
            <span>🔄 Cambiar a vista: {userRole === 'admin' ? 'No Admin' : 'Admin'}</span>
          </button>
        )}
      </div>
    </aside>
  );
};
