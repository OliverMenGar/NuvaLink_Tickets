import type { Ticket, TicketPriority, TicketStatus, UserRole } from '../types';

/**
 * Obtiene la etiqueta amigable en español de los estatus del sistema:
 * 1. todo -> Por Hacer
 * 2. progress -> En Progreso
 * 3. review -> En Revisión
 * 4. completed -> Completado
 */
export function getStatusLabel(status: TicketStatus | string): string {
  switch (status) {
    case 'to_work':
    case 'todo':
      return 'Por Hacer';
    case 'progress':
      return 'En Progreso';
    case 'review':
      return 'En Revisión';
    case 'completed':
      return 'Completado';
    default:
      return status;
  }
}

/**
 * Obtiene la etiqueta amigable de prioridad en español.
 */
export function getPriorityLabel(priority: string): string {
  switch (priority) {
    case 'urgent':
      return 'Urgente';
    case 'high':
      return 'Alta';
    case 'normal':
      return 'Media';
    case 'low':
      return 'Baja';
    default:
      return priority;
  }
}

export interface TicketWebhookPayload {
  // Identificador
  id: string;
  ticketId?: string;
  folio?: string;
  clave?: string;
  key?: string;

  // Acción / Evento
  action: 'create' | 'status_update' | 'assignee_update' | string;
  accion: string;
  event?: string;
  evento?: string;
  tipoEvento?: string;

  // Título y Descripción
  title: string;
  titulo: string;
  description: string;
  descripcion: string;

  // Área y Puesto
  area: string;
  requesterArea: string;
  areaSolicitante?: string;
  puesto: string;
  requesterPosition: string;
  puestoSolicitante?: string;
  space: string;
  espacio?: string;

  // Solicitante y Rol
  reporter: string;
  solicitante: string;
  reportadoPor?: string;
  reportedBy?: string;
  requesterEmail?: string;
  email?: string;
  correo?: string;
  correoElectronico?: string;
  correoSolicitante?: string;
  userRole: UserRole;
  rol: UserRole;
  isAdmin: boolean;
  esAdmin: boolean;
  modifiedBy?: string;
  modificadoPor?: string;
  currentUser?: string;
  usuarioActual?: string;

  // Prioridad y Estado (Los 3 estatus oficiales)
  priority: string;
  prioridad: string;
  priorityLabel?: string;
  status: TicketStatus;
  estado: string;
  statusLabel?: string;
  previousStatus?: TicketStatus;
  estatusAnterior?: string;
  estadoAnterior?: string;

  // Fechas
  dueDate: string;
  fechaLimite: string;
  fechaEntrega?: string;
  createdDate: string;
  fechaCreacion: string;
  submittedAt: string;
  enviadoEl: string;
  updatedAt?: string;
  actualizadoEl?: string;
  isOverdue?: boolean;
  estaVencido?: boolean;

  // Responsables
  assignees: {
    name: string;
    avatarInitials: string;
  }[];
  assigneeNames: string[];
  assigneeNamesText: string;
  responsables: string;
  responsable: string;
  responsableNombre?: string;
  assignedTo: string;
  asignadoA: string;

  // Comentarios
  comments?: unknown[];
  comentarios?: unknown[];

  // Objeto anidado de ticket
  ticket?: unknown;

  [key: string]: unknown;
}

export interface WebhookResponse {
  ok: boolean;
  status?: number;
  data?: unknown;
  error?: string;
}

const DEFAULT_WEBHOOK_URL = 'https://n8n.albapesamascotas.net/webhook/ticketEntry';
const DEFAULT_GET_TICKETS_WEBHOOK_URL = 'https://n8n.albapesamascotas.net/webhook/getTickets';
const DEFAULT_REVIEW_WEBHOOK_URL = 'https://n8n.albapesamascotas.net/webhook/reviewTask';
const DEFAULT_PROGRESS_WEBHOOK_URL = 'https://n8n.albapesamascotas.net/webhook/inProgressTask';
const DEFAULT_COMPLETED_WEBHOOK_URL = 'https://n8n.albapesamascotas.net/webhook/completeTask';
const DEFAULT_DELETE_WEBHOOK_URL = 'https://n8n.albapesamascotas.net/webhook/deleteTicket';

/**
 * Envía la información del ticket solicitado o actualizado al webhook de n8n vía POST.
 * Incluye todos los datos del ticket, el rol y la acción ('create', 'status_update' o 'assignee_update').
 */
export async function sendTicketWebhook(
  ticket: Ticket,
  userRole: UserRole,
  action: 'create' | 'status_update' | 'assignee_update' | string = 'create',
  previousStatus?: TicketStatus,
  currentUsername?: string
): Promise<WebhookResponse> {
  const url = import.meta.env.VITE_TICKET_WEBHOOK_URL || DEFAULT_WEBHOOK_URL;

  const areaValue = ticket.requesterArea || ticket.space || '';
  const positionValue = ticket.requesterPosition || '';
  const emailValue = ticket.requesterEmail || '';
  const assigneeList = (ticket.assignees || []).map((a) => a.name);
  const assigneeText = assigneeList.join(', ');
  const primaryAssignee = assigneeList[0] || 'Sin asignar';
  const nowIso = new Date().toISOString();

  const currentStatusLabel = getStatusLabel(ticket.status);
  const previousStatusLabel = previousStatus ? getStatusLabel(previousStatus) : undefined;
  const priorityLabel = getPriorityLabel(ticket.priority);
  const isOverdue = ticket.dueDate ? new Date(ticket.dueDate) < new Date() : false;
  const modifier = currentUsername || (userRole === 'admin' ? 'OJEAN' : ticket.reporter || 'Usuario');

  let accionLabel = 'Creación de Ticket';
  let eventName = 'ticket_create';
  if (action === 'assignee_update') {
    accionLabel = 'Asignación de Responsable';
    eventName = 'assignee_update';
  } else if (action === 'status_update') {
    accionLabel = 'Actualización de Estatus';
    eventName = 'status_update';
  } else if (action !== 'create') {
    accionLabel = action;
    eventName = action;
  }

  const payload: TicketWebhookPayload = {
    // 1. Datos crudos del ticket en la raíz para compatibilidad directa
    ...ticket,

    // Identificador
    id: ticket.id,
    ticketId: ticket.id,
    folio: ticket.id,
    clave: ticket.id,
    key: ticket.id,

    // Acción / Evento
    action,
    accion: accionLabel,
    event: eventName,
    evento: eventName,
    tipoEvento: accionLabel,

    // Título y Descripción
    title: ticket.title,
    titulo: ticket.title,
    description: ticket.description,
    descripcion: ticket.description,

    // Área y Puesto
    area: areaValue,
    requesterArea: areaValue,
    areaSolicitante: areaValue,
    puesto: positionValue,
    requesterPosition: positionValue,
    puestoSolicitante: positionValue,
    space: ticket.space,
    espacio: ticket.space,

    // Solicitante y Rol
    reporter: ticket.reporter,
    solicitante: ticket.reporter,
    reportadoPor: ticket.reporter,
    reportedBy: ticket.reporter,
    requesterEmail: emailValue,
    email: emailValue,
    correo: emailValue,
    correoElectronico: emailValue,
    correoSolicitante: emailValue,
    userRole,
    rol: userRole,
    isAdmin: userRole === 'admin',
    esAdmin: userRole === 'admin',
    modifiedBy: modifier,
    modificadoPor: modifier,
    currentUser: modifier,
    usuarioActual: modifier,

    // Prioridad y Estado (Los 3 estatus: 'todo', 'progress', 'completed')
    priority: ticket.priority,
    prioridad: priorityLabel,
    priorityLabel,
    status: ticket.status,
    estado: currentStatusLabel,
    statusLabel: currentStatusLabel,
    previousStatus,
    estatusAnterior: previousStatusLabel,
    estadoAnterior: previousStatusLabel,

    // Fechas
    dueDate: ticket.dueDate,
    fechaLimite: ticket.dueDate,
    fechaEntrega: ticket.dueDate,
    createdDate: ticket.createdDate,
    fechaCreacion: ticket.createdDate,
    submittedAt: nowIso,
    enviadoEl: nowIso,
    updatedAt: nowIso,
    actualizadoEl: nowIso,
    isOverdue,
    estaVencido: isOverdue,

    // Responsables
    assignees: ticket.assignees || [],
    assigneeNames: assigneeList,
    assigneeNamesText: assigneeText,
    responsables: assigneeText,
    responsable: primaryAssignee,
    responsableNombre: assigneeText,
    assignedTo: assigneeText,
    asignadoA: assigneeText,

    // Comentarios
    comments: ticket.comments || [],
    comentarios: ticket.comments || [],

    // Objeto anidado de ticket para compatibilidad completa
    ticket: {
      ...ticket,
      responsables: assigneeText,
      responsable: primaryAssignee,
      assignedTo: assigneeText,
      asignadoA: assigneeText,
    },
  };

  try {
    console.log('[sendTicketWebhook] Sending create/update payload to:', url, payload);
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });
    console.log('[sendTicketWebhook] Webhook response received. Status:', response.status, response.statusText);

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      console.warn(`Webhook respondió con estado ${response.status}:`, errorText);
      return {
        ok: false,
        status: response.status,
        error: `Error ${response.status}: ${errorText || response.statusText}`,
      };
    }

    let data: unknown = null;
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      data = await response.json().catch(() => null);
    } else {
      data = await response.text().catch(() => null);
    }

    return {
      ok: true,
      status: response.status,
      data,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error de conexión con el webhook de n8n';
    console.error('Error enviando ticket al webhook de n8n:', err);
    return {
      ok: false,
      error: message,
    };
  }
}

/**
 * Envía la información del ticket cuando se selecciona o actualiza el responsable en la vista admin
 * al webhook de n8n configurado: VITE_ASSIGN_WEBHOOK_URL o por defecto VITE_TICKET_WEBHOOK_URL (ticketEntry).
 */
export async function sendAssigneeWebhook(
  ticket: Ticket,
  userRole: UserRole,
  currentUsername?: string
): Promise<WebhookResponse> {
  const url =
    import.meta.env.VITE_ASSIGN_WEBHOOK_URL ||
    import.meta.env.VITE_TICKET_WEBHOOK_URL ||
    DEFAULT_WEBHOOK_URL;

  const areaValue = ticket.requesterArea || ticket.space || '';
  const positionValue = ticket.requesterPosition || '';
  const emailValue = ticket.requesterEmail || '';
  const assigneeList = (ticket.assignees || []).map((a) => a.name);
  const assigneeText = assigneeList.join(', ');
  const primaryAssignee = assigneeList[0] || 'Sin asignar';
  const nowIso = new Date().toISOString();

  const currentStatusLabel = getStatusLabel(ticket.status);
  const priorityLabel = getPriorityLabel(ticket.priority);
  const isOverdue = ticket.dueDate ? new Date(ticket.dueDate) < new Date() : false;
  const modifier = currentUsername || (userRole === 'admin' ? 'OJEAN' : ticket.reporter || 'Usuario');

  const payload = {
    // 1. Datos crudos del ticket en la raíz
    ...ticket,

    // 2. Identificadores
    id: ticket.id,
    ticketId: ticket.id,
    folio: ticket.id,
    clave: ticket.id,
    key: ticket.id,

    // 3. Acción / Evento
    action: 'assignee_update',
    accion: 'Asignación de Responsable',
    event: 'assignee_update',
    evento: 'assignee_update',
    tipoEvento: 'Asignación de Responsable',

    // 4. Título y Descripción
    title: ticket.title,
    titulo: ticket.title,
    description: ticket.description,
    descripcion: ticket.description,

    // 5. Estado y Prioridad
    status: ticket.status,
    estado: currentStatusLabel,
    statusLabel: currentStatusLabel,
    priority: ticket.priority,
    prioridad: priorityLabel,
    priorityLabel,

    // 6. Área, Puesto y Espacio
    space: ticket.space,
    espacio: ticket.space,
    area: areaValue,
    requesterArea: areaValue,
    areaSolicitante: areaValue,
    position: positionValue,
    puesto: positionValue,
    requesterPosition: positionValue,
    puestoSolicitante: positionValue,

    // 7. Solicitante / Reportero
    reporter: ticket.reporter,
    solicitante: ticket.reporter,
    reportadoPor: ticket.reporter,
    reportedBy: ticket.reporter,
    requesterEmail: emailValue,
    email: emailValue,
    correo: emailValue,
    correoElectronico: emailValue,
    correoSolicitante: emailValue,

    // 8. Usuario que realiza la acción
    modifiedBy: modifier,
    modificadoPor: modifier,
    currentUser: modifier,
    usuarioActual: modifier,
    userRole,
    rol: userRole,
    isAdmin: userRole === 'admin',
    esAdmin: userRole === 'admin',

    // 9. Responsables (formatos plural y singular para compatibilidad)
    assignees: ticket.assignees || [],
    assigneeNames: assigneeList,
    assigneeNamesText: assigneeText,
    responsables: assigneeText,
    responsable: primaryAssignee,
    responsableNombre: assigneeText,
    assignedTo: assigneeText,
    asignadoA: assigneeText,

    // 10. Fechas
    dueDate: ticket.dueDate,
    fechaLimite: ticket.dueDate,
    fechaEntrega: ticket.dueDate,
    createdDate: ticket.createdDate,
    fechaCreacion: ticket.createdDate,
    submittedAt: nowIso,
    enviadoEl: nowIso,
    updatedAt: nowIso,
    actualizadoEl: nowIso,
    isOverdue,
    estaVencido: isOverdue,

    // 11. Comentarios
    comments: ticket.comments || [],
    comentarios: ticket.comments || [],

    // 12. Objeto anidado de ticket para compatibilidad
    ticket: {
      ...ticket,
      responsables: assigneeText,
      responsable: primaryAssignee,
      assignedTo: assigneeText,
      asignadoA: assigneeText,
    },
  };

  try {
    console.log('[sendAssigneeWebhook] Sending assignee update payload to:', url, payload);
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });
    console.log('[sendAssigneeWebhook] Webhook response received. Status:', response.status, response.statusText);

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      console.warn(`Webhook asignación respondió con estado ${response.status}:`, errorText);
      return {
        ok: false,
        status: response.status,
        error: `Error ${response.status}: ${errorText || response.statusText}`,
      };
    }

    let data: unknown = null;
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      data = await response.json().catch(() => null);
    } else {
      data = await response.text().catch(() => null);
    }

    return {
      ok: true,
      status: response.status,
      data,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error de conexión con el webhook de asignación';
    console.error('Error enviando ticket al webhook de asignación:', err);
    return {
      ok: false,
      error: message,
    };
  }
}

/**
 * Envía la información del ticket cuando su estatus cambia a 'En Revisión' (review)
 * al webhook de n8n especificado: https://n8n.albapesamascotas.net/webhook/reviewTask
 */
export async function sendReviewWebhook(
  ticket: Ticket,
  userRole: UserRole,
  previousStatus?: TicketStatus,
  currentUsername?: string
): Promise<WebhookResponse> {
  const url = import.meta.env.VITE_REVIEW_WEBHOOK_URL || DEFAULT_REVIEW_WEBHOOK_URL;

  const areaValue = ticket.requesterArea || ticket.space || '';
  const positionValue = ticket.requesterPosition || '';
  const emailValue = ticket.requesterEmail || '';
  const assigneeList = (ticket.assignees || []).map((a) => a.name);
  const assigneeText = assigneeList.join(', ');
  const nowIso = new Date().toISOString();

  const currentStatusLabel = getStatusLabel(ticket.status || 'review');
  const previousStatusLabel = previousStatus ? getStatusLabel(previousStatus) : '';
  const priorityLabel = getPriorityLabel(ticket.priority);

  const isOverdue = ticket.dueDate ? new Date(ticket.dueDate) < new Date() : false;
  const commentsList = ticket.comments || [];
  const commentsFormatted = commentsList.map(
    (c) => `[${c.author} - ${c.time}]: ${c.text}`
  ).join('\n');

  const modifier = currentUsername || (userRole === 'admin' ? 'OJEAN' : ticket.reporter || 'Usuario');

  const payload = {
    // 1. Datos crudos del ticket en la raíz (para compatibilidad directa)
    ...ticket,
    status: 'review' as TicketStatus,

    // 2. Identificadores
    id: ticket.id,
    ticketId: ticket.id,
    folio: ticket.id,
    clave: ticket.id,
    key: ticket.id,

    // 3. Acción / Evento
    action: 'status_update',
    accion: 'Cambio a En Revisión',
    event: 'review_task',
    evento: 'review_task',
    tipoEvento: 'Revisión de Tarea',

    // 4. Título y Descripción
    title: ticket.title,
    titulo: ticket.title,
    description: ticket.description,
    descripcion: ticket.description,

    // 5. Estado y Transición
    estado: currentStatusLabel,
    statusLabel: currentStatusLabel,
    previousStatus: previousStatus || '',
    estatusAnterior: previousStatusLabel,
    estadoAnterior: previousStatusLabel,

    // 6. Prioridad
    priority: ticket.priority,
    prioridad: priorityLabel,
    priorityLabel: priorityLabel,

    // 7. Área, Puesto y Espacio de trabajo
    space: ticket.space,
    espacio: ticket.space,
    area: areaValue,
    requesterArea: areaValue,
    areaSolicitante: areaValue,
    position: positionValue,
    puesto: positionValue,
    requesterPosition: positionValue,
    puestoSolicitante: positionValue,

    // 8. Solicitante / Reportero
    reporter: ticket.reporter,
    solicitante: ticket.reporter,
    reportadoPor: ticket.reporter,
    reportedBy: ticket.reporter,
    requesterEmail: emailValue,
    email: emailValue,
    correo: emailValue,
    correoElectronico: emailValue,
    correoSolicitante: emailValue,

    // 9. Usuario que realiza la acción
    modifiedBy: modifier,
    modificadoPor: modifier,
    currentUser: modifier,
    usuarioActual: modifier,
    userRole: userRole,
    rol: userRole,
    isAdmin: userRole === 'admin',
    esAdmin: userRole === 'admin',

    // 10. Responsables
    assignees: ticket.assignees || [],
    assigneeNames: assigneeList,
    assigneeNamesText: assigneeText,
    responsables: assigneeText,
    responsable: assigneeList[0] || 'Sin asignar',
    assignedTo: assigneeText,
    asignadoA: assigneeText,

    // 11. Fechas y Vencimiento
    dueDate: ticket.dueDate,
    fechaLimite: ticket.dueDate,
    fechaEntrega: ticket.dueDate,
    createdDate: ticket.createdDate,
    fechaCreacion: ticket.createdDate,
    submittedAt: nowIso,
    enviadoEl: nowIso,
    updatedAt: nowIso,
    actualizadoEl: nowIso,
    isOverdue,
    estaVencido: isOverdue,

    // 12. Comentarios
    comments: commentsList,
    comentarios: commentsList,
    commentsCount: commentsList.length,
    totalComentarios: commentsList.length,
    commentsText: commentsFormatted,
    comentariosTexto: commentsFormatted,

    // 13. Objeto anidado de ticket para compatibilidad con cualquier flujo de n8n
    ticket: {
      ...ticket,
      status: 'review' as TicketStatus,
    },
  };

  try {
    console.log('[sendReviewWebhook] Sending complete review payload to:', url, payload);
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });
    console.log('[sendReviewWebhook] Webhook response received. Status:', response.status, response.statusText);

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      console.warn(`Webhook reviewTask respondió con estado ${response.status}:`, errorText);
      return {
        ok: false,
        status: response.status,
        error: `Error ${response.status}: ${errorText || response.statusText}`,
      };
    }

    let data: unknown = null;
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      data = await response.json().catch(() => null);
    } else {
      data = await response.text().catch(() => null);
    }

    return {
      ok: true,
      status: response.status,
      data,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error de conexión con el webhook reviewTask';
    console.error('Error enviando ticket al webhook reviewTask de n8n:', err);
    return {
      ok: false,
      error: message,
    };
  }
}

/**
 * Envía la información del ticket cuando su estatus cambia a 'En Progreso' (progress)
 * al webhook de n8n especificado: https://n8n.albapesamascotas.net/webhook/inProgressTask
 */
export async function sendProgressWebhook(
  ticket: Ticket,
  userRole: UserRole,
  previousStatus?: TicketStatus,
  currentUsername?: string
): Promise<WebhookResponse> {
  const url = import.meta.env.VITE_PROGRESS_WEBHOOK_URL || DEFAULT_PROGRESS_WEBHOOK_URL;

  const areaValue = ticket.requesterArea || ticket.space || '';
  const positionValue = ticket.requesterPosition || '';
  const emailValue = ticket.requesterEmail || '';
  const assigneeList = (ticket.assignees || []).map((a) => a.name);
  const assigneeText = assigneeList.join(', ');
  const nowIso = new Date().toISOString();

  const currentStatusLabel = getStatusLabel(ticket.status || 'progress');
  const previousStatusLabel = previousStatus ? getStatusLabel(previousStatus) : '';
  const priorityLabel = getPriorityLabel(ticket.priority);

  const isOverdue = ticket.dueDate ? new Date(ticket.dueDate) < new Date() : false;
  const commentsList = ticket.comments || [];
  const commentsFormatted = commentsList.map(
    (c) => `[${c.author} - ${c.time}]: ${c.text}`
  ).join('\n');

  const modifier = currentUsername || (userRole === 'admin' ? 'OJEAN' : ticket.reporter || 'Usuario');

  const payload = {
    // 1. Datos crudos del ticket en la raíz
    ...ticket,
    status: 'progress' as TicketStatus,

    // 2. Identificadores
    id: ticket.id,
    ticketId: ticket.id,
    folio: ticket.id,
    clave: ticket.id,
    key: ticket.id,

    // 3. Acción / Evento
    action: 'status_update',
    accion: 'Cambio a En Progreso',
    event: 'in_progress_task',
    evento: 'in_progress_task',
    tipoEvento: 'Tarea en Progreso',

    // 4. Título y Descripción
    title: ticket.title,
    titulo: ticket.title,
    description: ticket.description,
    descripcion: ticket.description,

    // 5. Estado y Transición
    estado: currentStatusLabel,
    statusLabel: currentStatusLabel,
    previousStatus: previousStatus || '',
    estatusAnterior: previousStatusLabel,
    estadoAnterior: previousStatusLabel,

    // 6. Prioridad
    priority: ticket.priority,
    prioridad: priorityLabel,
    priorityLabel: priorityLabel,

    // 7. Área, Puesto y Espacio de trabajo
    space: ticket.space,
    espacio: ticket.space,
    area: areaValue,
    requesterArea: areaValue,
    areaSolicitante: areaValue,
    position: positionValue,
    puesto: positionValue,
    requesterPosition: positionValue,
    puestoSolicitante: positionValue,

    // 8. Solicitante / Reportero
    reporter: ticket.reporter,
    solicitante: ticket.reporter,
    reportadoPor: ticket.reporter,
    reportedBy: ticket.reporter,
    requesterEmail: emailValue,
    email: emailValue,
    correo: emailValue,
    correoElectronico: emailValue,
    correoSolicitante: emailValue,

    // 9. Usuario que realiza la acción
    modifiedBy: modifier,
    modificadoPor: modifier,
    currentUser: modifier,
    usuarioActual: modifier,
    userRole: userRole,
    rol: userRole,
    isAdmin: userRole === 'admin',
    esAdmin: userRole === 'admin',

    // 10. Responsables
    assignees: ticket.assignees || [],
    assigneeNames: assigneeList,
    assigneeNamesText: assigneeText,
    responsables: assigneeText,
    responsable: assigneeList[0] || 'Sin asignar',
    assignedTo: assigneeText,
    asignadoA: assigneeText,

    // 11. Fechas y Vencimiento
    dueDate: ticket.dueDate,
    fechaLimite: ticket.dueDate,
    fechaEntrega: ticket.dueDate,
    createdDate: ticket.createdDate,
    fechaCreacion: ticket.createdDate,
    submittedAt: nowIso,
    enviadoEl: nowIso,
    updatedAt: nowIso,
    actualizadoEl: nowIso,
    isOverdue,
    estaVencido: isOverdue,

    // 12. Comentarios
    comments: commentsList,
    comentarios: commentsList,
    commentsCount: commentsList.length,
    totalComentarios: commentsList.length,
    commentsText: commentsFormatted,
    comentariosTexto: commentsFormatted,

    // 13. Objeto anidado de ticket para compatibilidad
    ticket: {
      ...ticket,
      status: 'progress' as TicketStatus,
    },
  };

  try {
    console.log('[sendProgressWebhook] Sending complete inProgress payload to:', url, payload);
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });
    console.log('[sendProgressWebhook] Webhook response received. Status:', response.status, response.statusText);

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      console.warn(`Webhook inProgressTask respondió con estado ${response.status}:`, errorText);
      return {
        ok: false,
        status: response.status,
        error: `Error ${response.status}: ${errorText || response.statusText}`,
      };
    }

    let data: unknown = null;
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      data = await response.json().catch(() => null);
    } else {
      data = await response.text().catch(() => null);
    }

    return {
      ok: true,
      status: response.status,
      data,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error de conexión con el webhook inProgressTask';
    console.error('Error enviando ticket al webhook inProgressTask de n8n:', err);
    return {
      ok: false,
      error: message,
    };
  }
}

/**
 * Envía la información del ticket cuando su estatus cambia a 'Completado' (completed)
 * al webhook de n8n especificado: https://n8n.albapesamascotas.net/webhook/completeTask
 */
export async function sendCompletedWebhook(
  ticket: Ticket,
  userRole: UserRole,
  previousStatus?: TicketStatus,
  currentUsername?: string
): Promise<WebhookResponse> {
  const url = import.meta.env.VITE_COMPLETED_WEBHOOK_URL || DEFAULT_COMPLETED_WEBHOOK_URL;

  const areaValue = ticket.requesterArea || ticket.space || '';
  const positionValue = ticket.requesterPosition || '';
  const emailValue = ticket.requesterEmail || '';
  const assigneeList = (ticket.assignees || []).map((a) => a.name);
  const assigneeText = assigneeList.join(', ');
  const nowIso = new Date().toISOString();

  const currentStatusLabel = getStatusLabel(ticket.status || 'completed');
  const previousStatusLabel = previousStatus ? getStatusLabel(previousStatus) : '';
  const priorityLabel = getPriorityLabel(ticket.priority);

  const isOverdue = ticket.dueDate ? new Date(ticket.dueDate) < new Date() : false;
  const commentsList = ticket.comments || [];
  const commentsFormatted = commentsList.map(
    (c) => `[${c.author} - ${c.time}]: ${c.text}`
  ).join('\n');

  const modifier = currentUsername || (userRole === 'admin' ? 'OJEAN' : ticket.reporter || 'Usuario');

  const payload = {
    // 1. Datos crudos del ticket en la raíz
    ...ticket,
    status: 'completed' as TicketStatus,

    // 2. Identificadores
    id: ticket.id,
    ticketId: ticket.id,
    folio: ticket.id,
    clave: ticket.id,
    key: ticket.id,

    // 3. Acción / Evento
    action: 'status_update',
    accion: 'Cambio a Completado',
    event: 'complete_task',
    evento: 'complete_task',
    tipoEvento: 'Tarea Completada',

    // 4. Título y Descripción
    title: ticket.title,
    titulo: ticket.title,
    description: ticket.description,
    descripcion: ticket.description,

    // 5. Estado y Transición
    estado: currentStatusLabel,
    statusLabel: currentStatusLabel,
    previousStatus: previousStatus || '',
    estatusAnterior: previousStatusLabel,
    estadoAnterior: previousStatusLabel,

    // 6. Prioridad
    priority: ticket.priority,
    prioridad: priorityLabel,
    priorityLabel: priorityLabel,

    // 7. Área, Puesto y Espacio de trabajo
    space: ticket.space,
    espacio: ticket.space,
    area: areaValue,
    requesterArea: areaValue,
    areaSolicitante: areaValue,
    position: positionValue,
    puesto: positionValue,
    requesterPosition: positionValue,
    puestoSolicitante: positionValue,

    // 8. Solicitante / Reportero
    reporter: ticket.reporter,
    solicitante: ticket.reporter,
    reportadoPor: ticket.reporter,
    reportedBy: ticket.reporter,
    requesterEmail: emailValue,
    email: emailValue,
    correo: emailValue,
    correoElectronico: emailValue,
    correoSolicitante: emailValue,

    // 9. Usuario que realiza la acción
    modifiedBy: modifier,
    modificadoPor: modifier,
    currentUser: modifier,
    usuarioActual: modifier,
    userRole: userRole,
    rol: userRole,
    isAdmin: userRole === 'admin',
    esAdmin: userRole === 'admin',

    // 10. Responsables
    assignees: ticket.assignees || [],
    assigneeNames: assigneeList,
    assigneeNamesText: assigneeText,
    responsables: assigneeText,
    responsable: assigneeList[0] || 'Sin asignar',
    assignedTo: assigneeText,
    asignadoA: assigneeText,

    // 11. Fechas y Vencimiento
    dueDate: ticket.dueDate,
    fechaLimite: ticket.dueDate,
    fechaEntrega: ticket.dueDate,
    createdDate: ticket.createdDate,
    fechaCreacion: ticket.createdDate,
    submittedAt: nowIso,
    enviadoEl: nowIso,
    updatedAt: nowIso,
    actualizadoEl: nowIso,
    completedAt: nowIso,
    completadoEl: nowIso,
    isOverdue,
    estaVencido: isOverdue,

    // 12. Comentarios
    comments: commentsList,
    comentarios: commentsList,
    commentsCount: commentsList.length,
    totalComentarios: commentsList.length,
    commentsText: commentsFormatted,
    comentariosTexto: commentsFormatted,

    // 13. Objeto anidado de ticket para compatibilidad
    ticket: {
      ...ticket,
      status: 'completed' as TicketStatus,
    },
  };

  try {
    console.log('[sendCompletedWebhook] Sending complete completed payload to:', url, payload);
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });
    console.log('[sendCompletedWebhook] Webhook response received. Status:', response.status, response.statusText);

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      console.warn(`Webhook completeTask respondió con estado ${response.status}:`, errorText);
      return {
        ok: false,
        status: response.status,
        error: `Error ${response.status}: ${errorText || response.statusText}`,
      };
    }

    let data: unknown = null;
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      data = await response.json().catch(() => null);
    } else {
      data = await response.text().catch(() => null);
    }

    return {
      ok: true,
      status: response.status,
      data,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error de conexión con el webhook completeTask';
    console.error('Error enviando ticket al webhook completeTask de n8n:', err);
    return {
      ok: false,
      error: message,
    };
  }
}

/**
 * Envía la solicitud de eliminación del ticket identificado por su ID (`TIC-...`)
 * al webhook de n8n especificado: https://n8n.albapesamascotas.net/webhook/deleteTicket
 */
export async function sendDeleteWebhook(
  ticket: Ticket,
  userRole: UserRole,
  currentUsername?: string
): Promise<WebhookResponse> {
  const url = import.meta.env.VITE_DELETE_WEBHOOK_URL || DEFAULT_DELETE_WEBHOOK_URL;
  const nowIso = new Date().toISOString();
  const modifier = currentUsername || (userRole === 'admin' ? 'OJEAN' : ticket.reporter || 'Usuario');

  const payload = {
    ...ticket,
    id: ticket.id,
    ticketId: ticket.id,
    folio: ticket.id,
    clave: ticket.id,
    key: ticket.id,
    action: 'delete',
    accion: 'Eliminación de Ticket',
    event: 'delete_ticket',
    evento: 'delete_ticket',
    tipoEvento: 'Ticket Eliminado',
    title: ticket.title,
    titulo: ticket.title,
    userRole,
    rol: userRole,
    isAdmin: userRole === 'admin',
    esAdmin: userRole === 'admin',
    modifiedBy: modifier,
    modificadoPor: modifier,
    deletedBy: modifier,
    eliminadoPor: modifier,
    deletedAt: nowIso,
    eliminadoEl: nowIso,
    ticket,
  };

  try {
    console.log('[sendDeleteWebhook] Sending DELETE request to:', url, payload);
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      console.warn(`Webhook deleteTicket respondió con estado ${response.status}:`, errorText);
      return {
        ok: false,
        status: response.status,
        error: `Error ${response.status}: ${errorText || response.statusText}`,
      };
    }

    let data: unknown = null;
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      data = await response.json().catch(() => null);
    } else {
      data = await response.text().catch(() => null);
    }

    return {
      ok: true,
      status: response.status,
      data,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error de conexión con el webhook deleteTicket';
    console.error('Error enviando eliminación al webhook deleteTicket de n8n:', err);
    return {
      ok: false,
      error: message,
    };
  }
}

export interface FetchTicketsResponse {
  ok: boolean;
  tickets: Ticket[];
  status?: number;
  error?: string;
}

function normalizeStatus(rawStatus: unknown): TicketStatus {
  const val = String(rawStatus || 'to_work').trim().toLowerCase();
  if (val === 'todo' || val === 'to_work' || val === 'por hacer') return 'to_work';
  if (val === 'progress' || val === 'in_progress' || val === 'en progreso') return 'progress';
  if (val === 'review' || val === 'en revisión' || val === 'en revision') return 'review';
  if (val === 'completed' || val === 'done' || val === 'completado') return 'completed';
  return 'to_work';
}

function normalizePriority(rawPriority: unknown): TicketPriority {
  const val = String(rawPriority || 'normal').trim().toLowerCase();
  if (val === 'low' || val === 'baja') return 'low';
  if (val === 'normal' || val === 'media' || val === 'medium') return 'normal';
  if (val === 'high' || val === 'alta') return 'high';
  if (val === 'urgent' || val === 'urgente') return 'urgent';
  return 'normal';
}

function normalizeDate(rawDate: unknown): string {
  if (!rawDate) return new Date().toISOString().split('T')[0];
  const str = String(rawDate).trim();
  if (str.includes('T')) return str.split('T')[0];
  return str.slice(0, 10);
}

function normalizeAssignees(row: Record<string, unknown>): { name: string; avatarInitials: string }[] {
  if (Array.isArray(row.assignees) && row.assignees.length > 0) {
    return row.assignees.map((a) => {
      if (typeof a === 'string') {
        return { name: a, avatarInitials: a.substring(0, 2).toUpperCase() };
      }
      const obj = a as Record<string, unknown>;
      const name = String(obj.name || obj.AssigneeName || 'Sin asignar');
      const avatarInitials = String(obj.avatarInitials || obj.AvatarInitials || name.substring(0, 2).toUpperCase());
      return { name, avatarInitials };
    });
  }

  const rawText = String(
    row.Responsables ?? row.responsables ?? row.assigneeNamesText ?? row.PrimaryAssignee ?? row.responsable ?? ''
  ).trim();

  if (!rawText) {
    return [{ name: 'Sin asignar', avatarInitials: 'SA' }];
  }

  const names = rawText
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (names.length === 0) {
    return [{ name: 'Sin asignar', avatarInitials: 'SA' }];
  }

  return names.map((name) => ({
    name,
    avatarInitials: name === 'Sin asignar' ? 'SA' : name.substring(0, 2).toUpperCase(),
  }));
}

function mapRowToTicket(raw: unknown): Ticket | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const row = (obj.json && typeof obj.json === 'object' ? obj.json : obj) as Record<string, unknown>;

  const idCandidates = [row.ticketId, row.folio, row.clave, row.key, row.Id, row.id]
    .map((val) => (val !== undefined && val !== null ? String(val).trim() : ''))
    .filter(Boolean);

  const ticMatch = idCandidates.find((val) => /^tic-\d+$/i.test(val));
  const rawId = ticMatch ? ticMatch.toUpperCase() : (idCandidates[0] || '');
  if (!rawId) return null;

  const id = /^\d+$/.test(rawId) ? `TIC-${rawId}` : rawId;

  const title = String(row.Title ?? row.title ?? row.titulo ?? 'Sin título');
  const description = String(row.Description ?? row.description ?? row.descripcion ?? '');
  const status = normalizeStatus(row.Status ?? row.status ?? row.estado);
  const priority = normalizePriority(row.Priority ?? row.priority ?? row.prioridad);
  const space = String(row.Space ?? row.space ?? row.espacio ?? 'Tecnología & TI');
  const reporter = String(row.Reporter ?? row.reporter ?? row.solicitante ?? 'Sin solicitante');
  const requesterArea = row.RequesterArea ?? row.requesterArea ?? row.area;
  const requesterPosition = row.RequesterPosition ?? row.requesterPosition ?? row.puesto;
  const requesterEmail = row.RequesterEmail ?? row.requesterEmail ?? row.email ?? row.correo;
  const dueDate = normalizeDate(row.DueDate ?? row.dueDate ?? row.fechaLimite);
  const createdDate = normalizeDate(row.CreatedDate ?? row.createdDate ?? row.fechaCreacion);
  const assignees = normalizeAssignees(row);
  const comments = Array.isArray(row.comments) ? (row.comments as Ticket['comments']) : [];

  return {
    id,
    title,
    description,
    status,
    priority,
    assignees,
    reporter,
    dueDate,
    createdDate,
    space,
    requesterArea: requesterArea ? String(requesterArea) : undefined,
    requesterPosition: requesterPosition ? String(requesterPosition) : undefined,
    requesterEmail: requesterEmail ? String(requesterEmail) : undefined,
    comments,
  };
}

/**
 * Obtiene la lista de tickets directamente desde el webhook de n8n (GET getTickets).
 */
export async function fetchTicketsFromWebhook(): Promise<FetchTicketsResponse> {
  const url = import.meta.env.VITE_GET_TICKETS_WEBHOOK_URL || DEFAULT_GET_TICKETS_WEBHOOK_URL;

  try {
    console.log('[fetchTicketsFromWebhook] Fetching tickets from:', url);
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      console.warn(`[fetchTicketsFromWebhook] Error ${response.status}:`, errorText);
      return {
        ok: false,
        tickets: [],
        status: response.status,
        error: `Error ${response.status}: ${errorText || response.statusText}`,
      };
    }

    const data: unknown = await response.json().catch(() => null);
    let rawList: unknown[] = [];

    if (Array.isArray(data)) {
      rawList = data;
    } else if (data && typeof data === 'object') {
      const obj = data as Record<string, unknown>;
      if (Array.isArray(obj.tickets)) rawList = obj.tickets;
      else if (Array.isArray(obj.data)) rawList = obj.data;
      else if (Array.isArray(obj.rows)) rawList = obj.rows;
      else if (Array.isArray(obj.recordset)) rawList = obj.recordset;
      else if (Array.isArray(obj.items)) rawList = obj.items;
      else if (obj.Id || obj.id) rawList = [obj];
    }

    const tickets = rawList
      .map(mapRowToTicket)
      .filter((t): t is Ticket => t !== null);

    console.log('[fetchTicketsFromWebhook] Loaded tickets:', tickets.length);
    return {
      ok: true,
      tickets,
      status: response.status,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error de conexión al obtener tickets de n8n';
    console.error('[fetchTicketsFromWebhook] Exception:', err);
    return {
      ok: false,
      tickets: [],
      error: message,
    };
  }
}
