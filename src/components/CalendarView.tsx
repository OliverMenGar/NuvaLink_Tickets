import React from 'react';
import type { Ticket } from '../types';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface CalendarViewProps {
  tickets: Ticket[];
  onTicketClick: (ticket: Ticket) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({ tickets, onTicketClick }) => {
  // Use July 2026 as default since the current time is July 2026, but make it state-based
  const [currentDate, setCurrentDate] = React.useState(new Date(2026, 6, 9)); // July is index 6

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthNames = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];

  // Helper to get number of days in the month
  const getDaysInMonth = (y: number, m: number) => {
    return new Date(y, m + 1, 0).getDate();
  };

  // Helper to get the starting day of the week (0 = Sunday, 1 = Monday, etc.)
  const getStartDayOfWeek = (y: number, m: number) => {
    return new Date(y, m, 1).getDay();
  };

  const daysInMonth = getDaysInMonth(year, month);
  const startDayOfWeek = getStartDayOfWeek(year, month); // e.g. Wednesday = 3
  
  // Previous month days to fill start of grid
  const prevMonthIndex = month === 0 ? 11 : month - 1;
  const prevYear = month === 0 ? year - 1 : year;
  const prevMonthDaysCount = getDaysInMonth(prevYear, prevMonthIndex);
  
  const calendarCells = [];

  // 1. Previous month padding
  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    const day = prevMonthDaysCount - i;
    const dateStr = `${prevYear}-${String(prevMonthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    calendarCells.push({
      day,
      monthType: 'prev',
      dateString: dateStr,
      isToday: false
    });
  }

  // 2. Current month days
  const todayStr = '2026-07-09'; // Force today according to user meta
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    calendarCells.push({
      day,
      monthType: 'current',
      dateString: dateStr,
      isToday: dateStr === todayStr
    });
  }

  // 3. Next month padding to round up to multiple of 7
  const totalCellsSoFar = calendarCells.length;
  const remainingCells = totalCellsSoFar % 7 === 0 ? 0 : 7 - (totalCellsSoFar % 7);
  const nextMonthIndex = month === 11 ? 0 : month + 1;
  const nextYear = month === 11 ? year + 1 : year;

  for (let day = 1; day <= remainingCells; day++) {
    const dateStr = `${nextYear}-${String(nextMonthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    calendarCells.push({
      day,
      monthType: 'next',
      dateString: dateStr,
      isToday: false
    });
  }

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const getTicketsForDate = (dateStr: string) => {
    return tickets.filter(t => t.dueDate === dateStr);
  };

  const dayLabels = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

  return (
    <div className="calendar-container">
      <div className="calendar-header">
        <h3 className="calendar-title">
          {monthNames[month]} {year}
        </h3>
        <div className="calendar-nav">
          <button className="btn btn-secondary" style={{ padding: '6px 12px' }} onClick={handlePrevMonth}>
            <ChevronLeft size={16} />
          </button>
          <button 
            className="btn btn-secondary" 
            style={{ padding: '6px 12px', fontSize: '12px' }}
            onClick={() => setCurrentDate(new Date(2026, 6, 9))}
          >
            Hoy
          </button>
          <button className="btn btn-secondary" style={{ padding: '6px 12px' }} onClick={handleNextMonth}>
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div className="calendar-grid" style={{ gridTemplateRows: 'auto repeat(6, 1fr)' }}>
        {dayLabels.map((lbl, idx) => (
          <div key={idx} className="calendar-day-label">{lbl}</div>
        ))}

        {calendarCells.map((cell, idx) => {
          const dayTickets = getTicketsForDate(cell.dateString);
          const isOtherMonth = cell.monthType !== 'current';
          
          return (
            <div 
              key={idx} 
              className={`calendar-cell ${isOtherMonth ? 'other-month' : ''} ${cell.isToday ? 'today' : ''}`}
            >
              <span className="calendar-day-number">{cell.day}</span>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', width: '100%', overflowY: 'auto', flex: 1, minHeight: 0 }}>
                {dayTickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className={`calendar-ticket-badge ${ticket.status}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onTicketClick(ticket);
                    }}
                    title={`${ticket.id}: ${ticket.title}`}
                  >
                    {ticket.id} {ticket.title}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
