export interface Comment {
  id: string;
  author: string;
  time: string;
  text: string;
}

export type TicketStatus = 'to_work' | 'todo' | 'progress' | 'review' | 'completed';
export type TicketPriority = 'low' | 'normal' | 'high' | 'urgent';
export type UserRole = 'admin' | 'requester';

export interface Ticket {
  id: string;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  assignees: {
    name: string;
    avatarInitials: string;
  }[];
  reporter: string;
  dueDate: string; // YYYY-MM-DD
  createdDate: string; // YYYY-MM-DD
  space: string;
  requesterArea?: string;
  requesterPosition?: string;
  requesterEmail?: string;
  comments: Comment[];
}
