import { AppNotification, Booking, UserAccount, UserRole, UserSession } from '../types/parking';

const KEYS = {
  USERS: 'parkmate_users_v2',
  SESSION: 'parkmate_session_v2',
  BOOKINGS: 'parkmate_bookings_v2',
  NOTIFICATIONS: 'parkmate_notifications_v2',
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function loadUsers(): UserAccount[] {
  return safeRead<UserAccount[]>(KEYS.USERS, []);
}

export function saveUsers(users: UserAccount[]): void {
  safeWrite(KEYS.USERS, users);
}

export function loadSession(): UserSession | null {
  return safeRead<UserSession | null>(KEYS.SESSION, null);
}

export function saveSession(session: UserSession | null): void {
  if (!session) {
    localStorage.removeItem(KEYS.SESSION);
    return;
  }
  // Never store password hash or salt in active session
  const safeSession: UserSession = {
    id: session.id,
    fullName: session.fullName,
    position: session.position,
    email: session.email,
    createdAt: session.createdAt,
  };
  safeWrite(KEYS.SESSION, safeSession);
}

export function loadBookings(): Booking[] {
  return safeRead<Booking[]>(KEYS.BOOKINGS, []);
}

export function saveBookings(bookings: Booking[]): void {
  safeWrite(KEYS.BOOKINGS, bookings);
}

export function loadNotifications(): AppNotification[] {
  return safeRead<AppNotification[]>(KEYS.NOTIFICATIONS, []);
}

export function saveNotifications(notifications: AppNotification[]): void {
  safeWrite(KEYS.NOTIFICATIONS, notifications);
}

export function findConflictingBooking(
  bookings: Booking[],
  locationId: string,
  slotNumber: string,
  role: UserRole,
  arrivalIso?: string,
  departureIso?: string
): Booking | undefined {
  const activeForSlot = bookings.filter(
    (b) => b.status === 'Active' && b.locationId === locationId && b.slotNumber === slotNumber
  );

  if (activeForSlot.length === 0) return undefined;

  // Student and Faculty passes do not have arrival/departure windows, so any active booking blocks the slot
  if (role !== 'Visitor' || !arrivalIso || !departureIso) {
    return activeForSlot[0];
  }

  const newStart = new Date(arrivalIso).getTime();
  const newEnd = new Date(departureIso).getTime();

  return activeForSlot.find((b) => {
    // Existing Student/Faculty pass has no time window -> blocks the slot until cancelled
    if (!b.arrivalTime || !b.departureTime) return true;
    const existingStart = new Date(b.arrivalTime).getTime();
    const existingEnd = new Date(b.departureTime).getTime();
    return newStart < existingEnd && newEnd > existingStart;
  });
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function getDefaultTimeRange(): { arrival: string; departure: string } {
  const now = new Date();
  now.setMinutes(Math.ceil(now.getMinutes() / 15) * 15, 0, 0);
  const end = new Date(now.getTime() + 2 * 60 * 60 * 1000);

  const toLocalInput = (dt: Date) => {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(
      dt.getHours()
    )}:${pad(dt.getMinutes())}`;
  };

  return {
    arrival: toLocalInput(now),
    departure: toLocalInput(end),
  };
}
