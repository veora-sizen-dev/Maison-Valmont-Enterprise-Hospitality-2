/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import type {
  InventoryItem,
  Order,
  RoomBooking,
  TableReservation,
} from '../api/contracts/schemas';

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: 'order' | 'booking' | 'system' | 'loyalty';
  read: boolean;
  timestamp: string;
  href?: string;
}

export function buildHospitalityNotifications(params: {
  branchName: string;
  isStaff: boolean;
  orders: Order[];
  reservations: TableReservation[];
  bookings: RoomBooking[];
  inventory?: InventoryItem[];
  readIds?: ReadonlySet<string>;
}): NotificationItem[] {
  const readIds = params.readIds ?? new Set<string>();
  const items: NotificationItem[] = [];

  if (params.isStaff) {
    const lowStock = (params.inventory ?? []).filter((it) => it.quantity <= it.reorderPoint);
    for (const stock of lowStock.slice(0, 3)) {
      const id = `notif-stock-${stock.id}`;
      items.push({
        id,
        title: `Low Stock Alert · ${stock.name}`,
        message: `${stock.quantity} ${stock.unit} remaining (reorder threshold ${stock.reorderPoint}).`,
        category: 'system',
        read: readIds.has(id),
        timestamp: params.branchName,
        href: '/admin?tab=inventory',
      });
    }

    const activeOrders = params.orders.filter(
      (o) => o.status === 'received' || o.status === 'preparing' || o.status === 'ready'
    );
    for (const o of activeOrders.slice(0, 3)) {
      const id = `notif-staff-ord-${o.id}-${o.status}`;
      items.push({
        id,
        title: `Kitchen Ticket ${o.id} (${o.status.toUpperCase()})`,
        message: `${o.customerName} · ${o.items.length} plate(s) · ${o.channel.replace('_', ' ')}`,
        category: 'order',
        read: readIds.has(id),
        timestamp: o.createdAt.slice(0, 10),
        href: '/admin?tab=orders',
      });
    }

    const upcomingRes = params.reservations.filter(
      (r) => r.status === 'waitlist' || r.status === 'confirmed'
    );
    for (const r of upcomingRes.slice(0, 2)) {
      const id = `notif-staff-res-${r.id}-${r.status}`;
      items.push({
        id,
        title: `Table ${r.status === 'waitlist' ? 'Waitlist' : 'Hold'} · ${r.guestName}`,
        message: `${r.partySize} guests · ${r.date} at ${r.timeSlot} (${r.seatingArea})`,
        category: 'booking',
        read: readIds.has(id),
        timestamp: `${r.date} ${r.timeSlot}`,
        href: '/admin?tab=reservations',
      });
    }
  } else {
    const activeGuestOrders = params.orders.filter(
      (o) => o.status !== 'cancelled' && o.status !== 'completed'
    );
    for (const o of activeGuestOrders.slice(0, 3)) {
      const id = `notif-guest-ord-${o.id}-${o.status}`;
      items.push({
        id,
        title: `Order ${o.id} · ${o.status.toUpperCase()}`,
        message: `${o.items.map((it) => `${it.quantity}× ${it.name}`).join(', ')}`,
        category: 'order',
        read: readIds.has(id),
        timestamp: o.createdAt.slice(0, 10),
        href: '/account',
      });
    }

    const activeBookings = params.bookings.filter(
      (b) => b.status === 'confirmed' || b.status === 'checked_in'
    );
    for (const b of activeBookings.slice(0, 2)) {
      const id = `notif-guest-bkg-${b.id}-${b.status}`;
      items.push({
        id,
        title: `Suite Stay ${b.confirmationCode}`,
        message: `${b.roomName} · ${b.checkIn} → ${b.checkOut}`,
        category: 'booking',
        read: readIds.has(id),
        timestamp: b.checkIn,
        href: '/account',
      });
    }

    const activeReservations = params.reservations.filter(
      (r) => r.status === 'confirmed' || r.status === 'waitlist'
    );
    for (const r of activeReservations.slice(0, 2)) {
      const id = `notif-guest-res-${r.id}-${r.status}`;
      items.push({
        id,
        title: `Dining Table ${r.status === 'waitlist' ? 'Waitlist' : 'Confirmed'}`,
        message: `${r.partySize} guests · ${r.date} at ${r.timeSlot} (${r.seatingArea})`,
        category: 'booking',
        read: readIds.has(id),
        timestamp: `${r.date} ${r.timeSlot}`,
        href: '/account',
      });
    }
  }

  return items.slice(0, 10);
}
