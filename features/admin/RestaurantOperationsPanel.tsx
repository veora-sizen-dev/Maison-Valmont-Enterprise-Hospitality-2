'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Check, Plus, Trash2 } from 'lucide-react';
import { useDomainQuery, usePlatformData } from '../../shared/api/dal/PlatformDataProvider';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { useAuth } from '../../shared/api/auth/AuthProvider';
import {
  DiningTable,
  InventoryItem,
  MenuItem,
  Order,
  OrderStatus,
  StaffMember,
  TableReservation,
  TenantSettings,
} from '../../shared/api/contracts/schemas';
import { calculateOrderTotals } from '../../shared/api/payments/payments';
import { generateIdempotencyKey } from '../../shared/api/resilience/resilience';

export function RestaurantOperationsPanel() {
  const { branchId, tenantId, activeBranch, adapterId, provider, invalidateDomains, pushToast } = usePlatformData();
  const { money } = useI18n();
  const { user, hasPermission, getIdToken } = useAuth();

  const { data: menu, loading: menuLoading, error: menuError } = useDomainQuery<MenuItem>('menu', { branchId });
  const { data: orders, loading: ordersLoading, error: ordersError } = useDomainQuery<Order>('orders', { branchId });
  const { data: reservations, loading: resLoading } = useDomainQuery<TableReservation>('reservations', { branchId });
  const { data: tables, loading: tablesLoading } = useDomainQuery<DiningTable>('tables', { branchId });
  const { data: inventory, loading: invLoading } = useDomainQuery<InventoryItem>('inventory', { branchId });
  const { data: staff, loading: staffLoading } = useDomainQuery<StaffMember>('staff', { branchId });
  const { data: settingsList } = useDomainQuery<TenantSettings & { id: string }>('settings');

  const activeSettings = settingsList.find((s) => s.id === tenantId || s.tenantId === tenantId) ?? settingsList[0];
  const branchCurrency = activeBranch.currency;

  const [subTab, setSubTab] = useState<'kanban' | 'kds' | 'pos' | 'menu' | 'floor' | 'inventory'>('kanban');
  const [newDishName, setNewDishName] = useState('');
  const [newDishPrice, setNewDishPrice] = useState('34');
  const [posTable, setPosTable] = useState('T-01');
  const [posItems, setPosItems] = useState<MenuItem[]>([]);
  const [posSubmitting, setPosSubmitting] = useState(false);

  const canWriteMenu = hasPermission('menu', 'write', branchId);
  const canWriteOrders = hasPermission('orders', 'write', branchId);

  const logAudit = async (action: string, resource: string) => {
    try {
      await provider.auditLogs.create({
        actorEmail: user.email || 'staff@maisonvalmont.example',
        actorRole: user.role,
        action,
        resource,
        branchId,
        timestamp: new Date().toISOString(),
      });
    } catch {
      // Best-effort audit write
    }
  };

  const advanceOrder = async (order: Order, nextStatus: OrderStatus) => {
    if (!canWriteOrders) {
      pushToast({ title: 'Permission Denied', description: 'Role lacks orders:write scope.', tone: 'error' });
      return;
    }
    try {
      await provider.orders.update(order.id, { status: nextStatus });
      await logAudit(`Advance order ${order.id} -> ${nextStatus}`, 'orders');
      invalidateDomains('orders');
      pushToast({ title: `${order.id} → ${nextStatus.toUpperCase()}`, tone: 'info' });
    } catch (err) {
      pushToast({
        title: 'Order Update Failed',
        description: err instanceof Error ? err.message : 'Unable to update order',
        tone: 'error',
      });
    }
  };

  const handleCreateDish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWriteMenu || !newDishName.trim()) return;
    const dishTitle = newDishName.trim();
    try {
      await provider.menu.create({
        tenantId,
        branchId,
        name: dishTitle,
        description: 'Seasonal house special added via Menu Manager.',
        category: 'Mains',
        mealPeriod: 'dinner',
        priceCents: Math.max(500, Math.round(Number(newDishPrice) * 100)),
        currency: branchCurrency,
        image: '/images/dining-signature.jpg',
        gallery: ['/images/dining-signature.jpg'],
        dietaryTags: ['gluten_free'],
        allergens: [],
        badges: ['new'],
        spiceLevel: 0,
        calories: 510,
        proteinG: 32,
        carbsG: 24,
        fatG: 22,
        ingredients: ['Seasonal Harvest'],
        variants: [{ id: 'v-std', label: 'Standard', priceDeltaCents: 0 }],
        modifiers: [],
        available: true,
        isCombo: false,
        sortOrder: menu.length + 1,
      });
      await logAudit(`Created dish ${dishTitle}`, 'menu');
      setNewDishName('');
      invalidateDomains('menu');
      pushToast({ title: 'Dish Created', description: dishTitle, tone: 'success' });
    } catch (err) {
      pushToast({
        title: 'Dish Creation Failed',
        description: err instanceof Error ? err.message : 'Unable to create menu item',
        tone: 'error',
      });
    }
  };

  const posSubtotalCents = posItems.reduce((s, i) => s + i.priceCents, 0);
  const posVatRate = activeSettings?.taxRatePercent ?? 10;
  const posServiceRate = activeSettings?.serviceChargePercent ?? 5;
  const posBreakdown = calculateOrderTotals({
    subtotalCents: posSubtotalCents,
    discountCents: 0,
    vatRatePercent: posVatRate,
    serviceChargePercent: posServiceRate,
    tipCents: 0,
    splitWays: 1,
  });

  const submitPosTicket = async () => {
    if (posItems.length === 0) return;
    if (!canWriteOrders) {
      pushToast({ title: 'Permission Denied', description: 'Role lacks orders:write scope.', tone: 'error' });
      return;
    }

    const groupedMap = new Map<string, { item: MenuItem; quantity: number }>();
    for (const item of posItems) {
      const existing = groupedMap.get(item.id);
      if (existing) {
        existing.quantity += 1;
      } else {
        groupedMap.set(item.id, { item, quantity: 1 });
      }
    }
    const groupedItems = Array.from(groupedMap.values());

    setPosSubmitting(true);
    try {
      if (adapterId === 'firebase') {
        const authToken = await getIdToken();
        if (!authToken) {
          throw new Error('Verified staff session required to submit live POS orders.');
        }
        const idempotencyKey = generateIdempotencyKey('pos');
        const orderRes = await fetch('/api/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
            'idempotency-key': idempotencyKey,
          },
          body: JSON.stringify({
            tenantId,
            branchId,
            customerName: `POS ${posTable}`,
            channel: 'dine_in',
            currency: branchCurrency,
            tableOrRoomNumber: posTable,
            tipCents: 0,
            paymentMethod: 'stripe',
            items: groupedItems.map(({ item, quantity }) => ({
              menuItemId: item.id,
              quantity,
            })),
          }),
        });
        const orderJson = (await orderRes.json()) as { item?: Order; error?: string };
        if (!orderRes.ok || !orderJson.item) {
          throw new Error(orderJson.error || 'Unable to submit POS ticket');
        }
      } else {
        await provider.orders.create({
          tenantId,
          branchId,
          customerName: `POS ${posTable}`,
          channel: 'dine_in',
          status: 'received',
          tableOrRoomNumber: posTable,
          items: groupedItems.map(({ item, quantity }) => ({
            menuItemId: item.id,
            name: item.name,
            quantity,
            unitPriceCents: item.priceCents,
            modifiers: [],
          })),
          subtotalCents: posBreakdown.subtotalCents,
          discountCents: posBreakdown.discountCents,
          taxCents: posBreakdown.vatCents,
          tipCents: posBreakdown.tipCents,
          totalCents: posBreakdown.totalCents,
          currency: branchCurrency,
          paymentMethod: 'stripe',
          createdAt: new Date().toISOString(),
        });
      }
      await logAudit(`Fired POS ticket for ${posTable} (${branchCurrency})`, 'orders');
      setPosItems([]);
      invalidateDomains('orders');
      pushToast({ title: `POS Ticket Sent to Kitchen (${posTable})`, tone: 'success' });
    } catch (err) {
      pushToast({
        title: 'POS Ticket Failed',
        description: err instanceof Error ? err.message : 'Unable to send POS ticket',
        tone: 'error',
      });
    } finally {
      setPosSubmitting(false);
    }
  };

  const activeKdsTickets = orders.filter((o) => o.status !== 'completed' && o.status !== 'cancelled');
  const availablePosItems = menu.filter((m) => m.available);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-semibold">Restaurant & Kitchen Operations</h2>
        <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-stone-100 dark:bg-stone-800 text-xs">
          {(
            [
              { id: 'kanban', label: 'Order Kanban' },
              { id: 'kds', label: 'Kitchen Display (KDS)' },
              { id: 'pos', label: 'POS Quick-Order' },
              { id: 'menu', label: 'Menu Manager' },
              { id: 'floor', label: 'Floor & Reservations' },
              { id: 'inventory', label: 'Stock & Staff' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`px-3 py-1.5 rounded-md font-medium whitespace-nowrap ${
                subTab === tab.id ? 'bg-white dark:bg-stone-900 shadow-xs' : 'text-stone-500'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {(ordersError || menuError) && (
        <div role="alert" className="rounded-lg border border-red-300 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-xs text-red-700 dark:text-red-300">
          {ordersError || menuError}
        </div>
      )}

      {/* Order Kanban Board */}
      {subTab === 'kanban' && (
        ordersLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-44 rounded-xl bg-stone-100 dark:bg-stone-800 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {(['received', 'preparing', 'ready', 'completed'] as const).map((col) => {
              const colOrders = orders.filter((o) => o.status === col);
              const nextMap: Record<string, OrderStatus> = {
                received: 'preparing',
                preparing: 'ready',
                ready: 'completed',
              };
              return (
                <div key={col} className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide">
                    <span>{col}</span>
                    <span className="font-mono tabular-nums text-stone-500">{colOrders.length}</span>
                  </div>
                  <div className="space-y-2.5">
                    {colOrders.length === 0 ? (
                      <p className="text-[11px] text-stone-400 py-4 text-center border border-dashed border-stone-200 dark:border-stone-800 rounded-lg">
                        No {col} orders
                      </p>
                    ) : (
                      colOrders.map((o) => (
                        <div key={o.id} className="rounded-lg border border-stone-200 dark:border-stone-800 p-3 text-xs space-y-2">
                          <div className="flex justify-between font-semibold">
                            <span className="font-mono">{o.id}</span>
                            <span className="font-mono tabular-nums">{money(o.totalCents)}</span>
                          </div>
                          <p className="text-stone-500">{o.customerName} · {o.tableOrRoomNumber || o.channel}</p>
                          <p className="text-[11px] text-stone-500">{o.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}</p>
                          {nextMap[col] && (
                            <button
                              type="button"
                              onClick={() => advanceOrder(o, nextMap[col])}
                              className="w-full py-1.5 rounded bg-[var(--mv-accent)] text-white font-medium"
                            >
                              Move to {nextMap[col]}
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* Kitchen Display System (KDS) */}
      {subTab === 'kds' && (
        ordersLoading ? (
          <div className="h-44 rounded-xl bg-stone-100 dark:bg-stone-800 animate-pulse" />
        ) : activeKdsTickets.length === 0 ? (
          <div className="rounded-xl border border-dashed border-stone-300 dark:border-stone-700 p-8 text-center text-xs text-stone-500">
            All kitchen tickets for this branch have been cleared.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {activeKdsTickets.map((ticket) => (
              <div key={ticket.id} className="rounded-xl bg-stone-950 text-stone-100 border border-stone-800 p-4 space-y-3 font-mono text-xs">
                <div className="flex items-center justify-between border-b border-stone-800 pb-2">
                  <span className="font-semibold text-amber-400">{ticket.id} · {ticket.tableOrRoomNumber || ticket.channel}</span>
                  <span className="uppercase">{ticket.status}</span>
                </div>
                <ul className="space-y-1.5">
                  {ticket.items.map((item, idx) => (
                    <li key={idx} className="flex justify-between">
                      <span>{item.quantity}× {item.name}</span>
                      <span className="text-stone-400">{item.modifiers.join(', ')}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => advanceOrder(ticket, ticket.status === 'received' ? 'preparing' : 'ready')}
                  className="w-full py-2 rounded bg-emerald-600 text-white font-sans font-medium flex items-center justify-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  Bump Ticket
                </button>
              </div>
            ))}
          </div>
        )
      )}

      {/* POS Quick-Order Terminal */}
      {subTab === 'pos' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-3">
            {menuLoading ? (
              <div className="col-span-full h-36 rounded-xl bg-stone-100 dark:bg-stone-800 animate-pulse" />
            ) : availablePosItems.length === 0 ? (
              <p className="col-span-full text-xs text-stone-500 py-8 text-center">No active dishes available in this branch.</p>
            ) : (
              availablePosItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPosItems((prev) => [...prev, item])}
                  className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-3 text-start hover:border-[var(--mv-accent)] transition-colors space-y-1"
                >
                  <p className="text-xs font-semibold line-clamp-1">{item.name}</p>
                  <p className="font-mono tabular-nums text-xs text-stone-500">{money(item.priceCents)}</p>
                </button>
              ))
            )}
          </div>
          <div className="lg:col-span-4 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold">POS Ticket</span>
              <select
                value={posTable}
                onChange={(e) => setPosTable(e.target.value)}
                aria-label="POS Table"
                className="rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-2 py-1"
              >
                {tables.map((t) => (
                  <option key={t.id} value={t.label}>{t.label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5 min-h-[120px]">
              {posItems.map((it, idx) => (
                <div key={idx} className="flex justify-between">
                  <span>{it.name}</span>
                  <span className="font-mono tabular-nums">{money(it.priceCents)}</span>
                </div>
              ))}
              {posItems.length === 0 && <p className="text-stone-400">Tap plates on the left to ring ticket.</p>}
            </div>
            {posItems.length > 0 && (
              <div className="border-t border-stone-200 dark:border-stone-800 pt-2.5 space-y-1 text-[11px] text-stone-500">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">{money(posBreakdown.subtotalCents)}</span>
                </div>
                <div className="flex justify-between">
                  <span>VAT ({posVatRate}%) &amp; Service ({posServiceRate}%)</span>
                  <span className="font-mono tabular-nums">
                    {money(posBreakdown.vatCents + posBreakdown.serviceChargeCents)}
                  </span>
                </div>
                <div className="flex justify-between font-semibold text-stone-900 dark:text-stone-100 text-xs pt-1">
                  <span>Total ({branchCurrency})</span>
                  <span className="font-mono tabular-nums">{money(posBreakdown.totalCents)}</span>
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={() => void submitPosTicket()}
              disabled={posItems.length === 0 || posSubmitting}
              className="w-full py-2.5 rounded-lg bg-[var(--mv-accent)] text-white font-medium disabled:opacity-40"
            >
              {posSubmitting ? 'Firing Ticket...' : `Fire to Kitchen (${money(posBreakdown.totalCents)})`}
            </button>
          </div>
        </div>
      )}

      {/* Menu Manager CRUD */}
      {subTab === 'menu' && (
        <div className="space-y-4">
          <form onSubmit={handleCreateDish} className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 flex flex-wrap gap-3 items-center text-xs">
            <input
              type="text"
              value={newDishName}
              onChange={(e) => setNewDishName(e.target.value)}
              placeholder="New seasonal dish title..."
              aria-label="New dish title"
              className="flex-1 min-w-[200px] rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2"
            />
            <input
              type="number"
              value={newDishPrice}
              onChange={(e) => setNewDishPrice(e.target.value)}
              aria-label="New dish price USD"
              className="w-28 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 font-mono"
            />
            <button
              type="submit"
              disabled={!canWriteMenu}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--mv-accent)] text-white px-4 py-2 font-medium disabled:opacity-40"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add Dish
            </button>
          </form>

          <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 overflow-x-auto">
            {menuLoading ? (
              <div className="p-6 text-xs text-stone-500">Loading menu catalog...</div>
            ) : menu.length === 0 ? (
              <div className="p-6 text-xs text-stone-500">No menu items configured for this branch yet.</div>
            ) : (
              <table className="w-full text-xs text-start">
                <thead className="border-b border-stone-200 dark:border-stone-800 text-stone-500">
                  <tr>
                    <th className="py-3 px-4">Dish</th>
                    <th className="py-3 px-3">Category</th>
                    <th className="py-3 px-3 text-end">Price</th>
                    <th className="py-3 px-3">Availability</th>
                    <th className="py-3 px-4 text-end">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                  {menu.map((item, idx) => (
                    <tr key={item.id}>
                      <td className="py-3 px-4 font-medium">{item.name}</td>
                      <td className="py-3 px-3 text-stone-500">{item.category}</td>
                      <td className="py-3 px-3 text-end font-mono tabular-nums">{money(item.priceCents)}</td>
                      <td className="py-3 px-3">
                        <button
                          type="button"
                          onClick={async () => {
                            if (!canWriteMenu) return;
                            await provider.menu.update(item.id, { available: !item.available });
                            await logAudit(`Toggled ${item.name} stock -> ${!item.available}`, 'menu');
                            invalidateDomains('menu');
                          }}
                          className={`px-2 py-0.5 rounded border ${item.available ? 'border-emerald-300 text-emerald-700 dark:text-emerald-400' : 'border-red-300 text-red-600'}`}
                        >
                          {item.available ? 'In Stock' : '86’d'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-end space-x-1">
                        <button
                          type="button"
                          aria-label={`Move ${item.name} up`}
                          onClick={async () => {
                            await provider.menu.update(item.id, { sortOrder: Math.max(0, idx - 1) });
                            invalidateDomains('menu');
                          }}
                          className="p-1 hover:bg-stone-100 dark:hover:bg-stone-800 rounded"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Move ${item.name} down`}
                          onClick={async () => {
                            await provider.menu.update(item.id, { sortOrder: idx + 1 });
                            invalidateDomains('menu');
                          }}
                          className="p-1 hover:bg-stone-100 dark:hover:bg-stone-800 rounded"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${item.name}`}
                          onClick={async () => {
                            if (!canWriteMenu) return;
                            await provider.menu.delete(item.id);
                            await logAudit(`Deleted dish ${item.name}`, 'menu');
                            invalidateDomains('menu');
                          }}
                          className="p-1 text-red-600 hover:bg-red-50 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Floor Plan & Reservations Manager */}
      {subTab === 'floor' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
          <div className="lg:col-span-6 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 space-y-3">
            <h3 className="font-semibold text-sm">Table Status Board</h3>
            {tablesLoading ? (
              <p className="text-stone-500">Loading dining floor tables...</p>
            ) : tables.length === 0 ? (
              <p className="text-stone-500">No dining tables configured for this branch.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {tables.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={async () => {
                      const next =
                        t.status === 'available' ? 'occupied' : t.status === 'occupied' ? 'cleaning' : 'available';
                      await provider.tables.update(t.id, { status: next });
                      await logAudit(`Table ${t.label} -> ${next}`, 'tables');
                      invalidateDomains('tables');
                    }}
                    className="rounded-lg border border-stone-200 dark:border-stone-800 p-3 text-start space-y-1 hover:border-[var(--mv-accent)]"
                  >
                    <p className="font-semibold">{t.label} ({t.capacity}p)</p>
                    <p className="text-stone-500 capitalize">{t.status} · {t.area}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="lg:col-span-6 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 space-y-3">
            <h3 className="font-semibold text-sm">Reservations & Waitlist Queue</h3>
            {resLoading ? (
              <p className="text-stone-500">Loading reservations...</p>
            ) : reservations.length === 0 ? (
              <p className="text-stone-500">No table reservations recorded yet.</p>
            ) : (
              reservations.map((r) => (
                <div key={r.id} className="border-t border-stone-100 dark:border-stone-800 pt-2 flex items-center justify-between">
                  <div>
                    <p className="font-medium">{r.guestName} · {r.partySize}p ({r.timeSlot})</p>
                    <p className="text-stone-500 capitalize">{r.seatingArea} · {r.status}</p>
                  </div>
                  <button
                    type="button"
                    disabled={r.status === 'completed' || r.status === 'cancelled'}
                    onClick={async () => {
                      const nextStatus = r.status === 'seated' ? 'completed' : 'seated';
                      try {
                        if (adapterId === 'firebase') {
                          const token = await getIdToken();
                          if (!token) throw new Error('Verified staff session required to update reservations.');
                          const res = await fetch(`/api/reservations/${encodeURIComponent(r.id)}`, {
                            method: 'PATCH',
                            headers: {
                              'Content-Type': 'application/json',
                              Authorization: `Bearer ${token}`,
                            },
                            body: JSON.stringify({ status: nextStatus }),
                          });
                          if (!res.ok) {
                            const err = (await res.json()) as { error?: string };
                            throw new Error(err.error || 'Unable to update reservation');
                          }
                        } else {
                          await provider.reservations.update(r.id, { status: nextStatus });
                        }
                        await logAudit(`Reservation ${r.id} -> ${nextStatus}`, 'reservations');
                        invalidateDomains('reservations');
                        pushToast({ title: `${r.guestName} → ${nextStatus}`, tone: 'success' });
                      } catch (err) {
                        pushToast({
                          title: 'Reservation Update Failed',
                          description: err instanceof Error ? err.message : 'Unable to update reservation',
                          tone: 'error',
                        });
                      }
                    }}
                    className="rounded border border-stone-300 dark:border-stone-700 px-2.5 py-1 disabled:opacity-40"
                  >
                    {r.status === 'seated' ? 'Complete' : 'Seat Party'}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Inventory, Suppliers & Staff Scheduling */}
      {subTab === 'inventory' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
          <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 space-y-3">
            <h3 className="font-semibold text-sm">Stock Ledger & Supplier Directory</h3>
            {invLoading ? (
              <p className="text-stone-500">Loading cellar & pantry stock...</p>
            ) : inventory.length === 0 ? (
              <p className="text-stone-500">No inventory SKUs tracked for this branch.</p>
            ) : (
              inventory.map((inv) => {
                const low = inv.quantity <= inv.reorderPoint;
                return (
                  <div key={inv.id} className="border-t border-stone-100 dark:border-stone-800 pt-2 flex items-center justify-between">
                    <div>
                      <p className="font-medium">{inv.name} ({inv.sku})</p>
                      <p className="text-stone-500">{inv.supplierName} · Reorder at {inv.reorderPoint} {inv.unit}</p>
                    </div>
                    <div className="text-end">
                      <p className={`font-mono tabular-nums font-semibold ${low ? 'text-amber-600' : ''}`}>
                        {inv.quantity} {inv.unit}
                      </p>
                      <button
                        type="button"
                        onClick={async () => {
                          await provider.inventory.update(inv.id, { quantity: inv.quantity + 10 });
                          await logAudit(`Restocked +10 ${inv.unit} ${inv.name}`, 'inventory');
                          invalidateDomains('inventory');
                          pushToast({ title: `PO Restocked +10 ${inv.unit}`, description: inv.name, tone: 'success' });
                        }}
                        className="text-[var(--mv-accent)] hover:underline"
                      >
                        Restock +10
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
          <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 space-y-3">
            <h3 className="font-semibold text-sm">Staff Shift Schedule</h3>
            {staffLoading ? (
              <p className="text-stone-500">Loading staff roster...</p>
            ) : staff.length === 0 ? (
              <p className="text-stone-500">No staff shifts scheduled for this branch.</p>
            ) : (
              staff.map((st) => (
                <div key={st.id} className="border-t border-stone-100 dark:border-stone-800 pt-2 flex items-center justify-between">
                  <div>
                    <p className="font-medium">{st.fullName} · {st.department}</p>
                    <p className="text-stone-500 font-mono">{st.shift}</p>
                  </div>
                  <span className="capitalize px-2 py-0.5 rounded border border-stone-200 dark:border-stone-700">
                    {st.status.replace('_', ' ')}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
