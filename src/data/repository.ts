/**
 * GAVALTER / JARVIS — Unified Data Access Layer
 *
 * All application state, types, sample seed records, formatting helpers, and
 * CRUD operations live in this single file so it can be swapped directly to
 * Supabase later without changing UI components.
 *
 * SUPABASE MIGRATION MAP:
 * - approvals       -> supabase.from('approvals')
 * - messages        -> supabase.from('enquiries')
 * - followUps       -> supabase.from('follow_ups')
 * - orders          -> supabase.from('orders')
 * - chatMessages    -> supabase.from('jarvis_notes')
 *
 * IMPORTANT: Runs on made-up sample data saved locally in your browser when
 * Supabase environment variables are not set. Once VITE_SUPABASE_URL and
 * VITE_SUPABASE_ANON_KEY are configured (for example after pushing to GitHub
 * and adding them to your deployment environment), all reads and writes sync
 * with Supabase while keeping a localStorage cache for offline startup.
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const IS_SAMPLE_DATA = true;
const STORAGE_KEY = 'gavalter_jarvis_sample_state_v1';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

export type ScreenId = 'today' | 'messages' | 'followups' | 'orders' | 'ask';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';
export type ApprovalKind = 'Quote Reply' | 'Payment Reminder' | 'Dispatch Update' | 'Price Approval';

export interface ApprovalItem {
  id: string;
  kind: ApprovalKind;
  company: string;
  contactName: string;
  location: string;
  subject: string;
  channel: 'WhatsApp draft' | 'Email draft' | 'Internal note';
  draftBody: string;
  estimatedValueUGX: number;
  createdAt: string;
  status: ApprovalStatus;
  decidedAt?: string;
}

export type MessageChannel = 'WhatsApp' | 'Email' | 'Phone note';
export type MessageStatus = 'new' | 'draft_ready' | 'approved' | 'archived';

export interface MessageEnquiry {
  id: string;
  company: string;
  contactName: string;
  location: string;
  phone: string;
  channel: MessageChannel;
  equipmentCategory: 'Coding' | 'Sealing' | 'Filling' | 'Packaging';
  subject: string;
  incomingText: string;
  draftReply: string;
  receivedAt: string;
  isToday: boolean;
  status: MessageStatus;
  estimatedValueUGX: number;
}

export type FollowUpStatus = 'due_today' | 'overdue' | 'upcoming' | 'done';

export interface FollowUpItem {
  id: string;
  contactName: string;
  company: string;
  location: string;
  phone: string;
  nextAction: string;
  dueDate: string; // YYYY-MM-DD
  dueLabel: string;
  equipmentRef: string;
  status: FollowUpStatus;
  notes: string;
}

export type OrderStatus = 'Quoted' | 'Deposit Paid' | 'In Transit' | 'Delivered' | 'Paid';

export interface OrderItem {
  id: string;
  orderNumber: string;
  company: string;
  contactName: string;
  location: string;
  equipment: string;
  category: 'Coding' | 'Sealing' | 'Filling' | 'Packaging';
  status: OrderStatus;
  totalPriceUGX: number;
  amountPaidUGX: number;
  equipmentCostUGX: number;
  freightClearingUGX: number;
  localDeliveryUGX: number;
  orderDate: string; // YYYY-MM-DD
  receivedTodayUGX: number;
  notes: string;
}

export interface JarvisChatMessage {
  id: string;
  sender: 'user' | 'jarvis';
  text: string;
  timestamp: string;
  isSimulated: boolean;
}

export interface JarvisAppState {
  referenceDate: string;
  approvals: ApprovalItem[];
  messages: MessageEnquiry[];
  followUps: FollowUpItem[];
  orders: OrderItem[];
  chatMessages: JarvisChatMessage[];
  lastUpdatedAt: string;
}

export interface TodaySummary {
  newMessagesCount: number;
  followUpsDueCount: number;
  overdueFollowUpsCount: number;
  activeOrdersCount: number;
  moneyReceivedTodayUGX: number;
  totalRevenueUGX: number;
  totalCollectedUGX: number;
  totalProfitUGX: number;
  pendingApprovalsCount: number;
}

// ============================================================================
// Formatting & Calculation Helpers
// ============================================================================

export function formatUGX(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `UGX ${safe.toLocaleString('en-UG')}`;
}

export function formatUGXCompact(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    return `${sign}UGX ${(abs / 1_000_000_000).toFixed(2)}B`;
  }
  if (abs >= 1_000_000) {
    const millions = abs / 1_000_000;
    return `${sign}UGX ${millions >= 10 ? millions.toFixed(1) : millions.toFixed(2)}M`;
  }
  if (abs >= 1_000) {
    return `${sign}UGX ${Math.round(abs / 1_000)}K`;
  }
  return `${sign}UGX ${Math.round(abs)}`;
}

export function getOrderCosts(order: OrderItem): number {
  return order.equipmentCostUGX + order.freightClearingUGX + order.localDeliveryUGX;
}

export function getOrderProfit(order: OrderItem): number {
  return order.totalPriceUGX - getOrderCosts(order);
}

export function getOrderBalance(order: OrderItem): number {
  return Math.max(0, order.totalPriceUGX - order.amountPaidUGX);
}

export function getOrderMarginPct(order: OrderItem): number {
  if (order.totalPriceUGX <= 0) return 0;
  return Math.round((getOrderProfit(order) / order.totalPriceUGX) * 100);
}

export function computeTodaySummary(state: JarvisAppState): TodaySummary {
  const newMessagesCount = state.messages.filter(
    (m) => m.isToday && m.status !== 'archived'
  ).length;
  const followUpsDueCount = state.followUps.filter(
    (f) => f.status === 'due_today' || f.status === 'overdue'
  ).length;
  const overdueFollowUpsCount = state.followUps.filter((f) => f.status === 'overdue').length;
  const activeOrdersCount = state.orders.filter((o) => o.status !== 'Quoted').length;
  const moneyReceivedTodayUGX = state.orders.reduce(
    (sum, o) => sum + (o.receivedTodayUGX || 0),
    0
  );
  const totalRevenueUGX = state.orders.reduce((sum, o) => sum + o.totalPriceUGX, 0);
  const totalCollectedUGX = state.orders.reduce((sum, o) => sum + o.amountPaidUGX, 0);
  const totalProfitUGX = state.orders.reduce((sum, o) => sum + getOrderProfit(o), 0);
  const pendingApprovalsCount = state.approvals.filter((a) => a.status === 'pending').length;

  return {
    newMessagesCount,
    followUpsDueCount,
    overdueFollowUpsCount,
    activeOrdersCount,
    moneyReceivedTodayUGX,
    totalRevenueUGX,
    totalCollectedUGX,
    totalProfitUGX,
    pendingApprovalsCount,
  };
}

function getTimeLabel(): string {
  const now = new Date();
  return now.toLocaleTimeString('en-UG', { hour: '2-digit', minute: '2-digit' });
}

function getTodayISO(): string {
  const now = new Date();
  return now.toISOString().slice(0, 10);
}

// ============================================================================
// Made-Up Sample Seed Data (GAVALTER — Uganda B2B Packaging Supplier)
// ============================================================================

export function createSampleSeedState(): JarvisAppState {
  const today = getTodayISO();

  return {
    referenceDate: today,
    lastUpdatedAt: new Date().toISOString(),
    approvals: [
      {
        id: 'apr-01',
        kind: 'Quote Reply',
        company: 'Rwenzori Fresh Dairies',
        contactName: 'Grace Tumusiime',
        location: 'Mbarara',
        subject: 'CIJ Date Coder + MEK ink starter kit',
        channel: 'WhatsApp draft',
        draftBody:
          'Hello Grace, thank you for reaching out to GAVALTER. For 500ml yoghurt bottles on a moving conveyor, we recommend our industrial CIJ Date Coder at UGX 13,500,000 plus a starter kit (1L black ink + 1L solvent) at UGX 1,300,000. Total: UGX 14,800,000 with installation and operator training in Mbarara. Would you like a formal proforma invoice?',
        estimatedValueUGX: 14800000,
        createdAt: '09:15',
        status: 'pending',
      },
      {
        id: 'apr-02',
        kind: 'Payment Reminder',
        company: 'Pearl Aqua Pure',
        contactName: 'David Okello',
        location: 'Namanve',
        subject: 'Balance due on Induction Foil Sealer (GV-2604)',
        channel: 'Email draft',
        draftBody:
          'Dear David, hope bottling production at Namanve is running smoothly. This is a polite reminder regarding the remaining balance of UGX 3,200,000 on Order GV-2604 (Continuous Induction Foil Sealer). Please share your EFT or Mobile Money reference once cleared so we can close out the invoice and schedule your 90-day check-in.',
        estimatedValueUGX: 3200000,
        createdAt: '10:02',
        status: 'pending',
      },
      {
        id: 'apr-03',
        kind: 'Price Approval',
        company: 'Buganda Spice Co.',
        contactName: 'Samuel Kato',
        location: 'Ntinda, Kampala',
        subject: '5% bundle discount on 2× Piston Fillers',
        channel: 'Internal note',
        draftBody:
          'Approve 5% bundle discount for Buganda Spice Co. on 2× Semi-Auto Paste Piston Fillers (100–1000ml). List total UGX 11,600,000 → discounted total UGX 11,020,000. Estimated net profit after clearing and delivery remains UGX 2,940,000 (26.7% margin).',
        estimatedValueUGX: 11020000,
        createdAt: '10:48',
        status: 'pending',
      },
      {
        id: 'apr-04',
        kind: 'Dispatch Update',
        company: 'Nile Harvest Foods',
        contactName: 'Miriam Nabirye',
        location: 'Jinja',
        subject: 'Vertical Band Sealer delivery confirmation',
        channel: 'WhatsApp draft',
        draftBody:
          'Hi Miriam, our technician is scheduled to dispatch your FR-900 Vertical Band Sealer with solid-ink date wheel to Jinja tomorrow at 08:30. Expected arrival around 10:45. Please confirm a single-phase 240V socket is ready at the packing line.',
        estimatedValueUGX: 2850000,
        createdAt: '11:20',
        status: 'pending',
      },
    ],
    messages: [
      {
        id: 'msg-01',
        company: 'Rwenzori Fresh Dairies',
        contactName: 'Grace Tumusiime',
        location: 'Mbarara',
        phone: '+256 700 000 101',
        channel: 'WhatsApp',
        equipmentCategory: 'Coding',
        subject: 'Batch & expiry printer for yoghurt bottles',
        incomingText:
          'Good morning Gavalter team. We bottle 500ml yoghurt and need a date coder that prints clearly on wet HDPE surfaces. Can you quote price, ink consumables, and installation in Mbarara?',
        draftReply:
          'Hello Grace, our industrial CIJ Date Coder with fast-dry ketone ink is built for cold, damp HDPE dairy bottles. Machine price is UGX 13,500,000 and the ink + solvent starter pack is UGX 1,300,000. Installation and staff training in Mbarara are included. Shall I send the proforma invoice?',
        receivedAt: '09:12',
        isToday: true,
        status: 'draft_ready',
        estimatedValueUGX: 14800000,
      },
      {
        id: 'msg-02',
        company: 'Kivumbi Bottlers Ltd',
        contactName: 'Joseph Ssemwogerere',
        location: 'Mukono',
        phone: '+256 700 000 102',
        channel: 'Email',
        equipmentCategory: 'Filling',
        subject: 'Semi-auto liquid filler for 1L juice',
        incomingText:
          'We are expanding our passion juice line in Mukono and need a dual-nozzle stainless steel liquid filler for 500ml and 1L PET bottles. What is your lead time from Kampala stock?',
        draftReply:
          'Hello Joseph, we have a dual-nozzle pneumatic liquid filler (100–1000ml, 304 stainless) available locally. Price is UGX 6,900,000 excluding compressor. Delivery and commissioning in Mukono take 2 working days after deposit. Let us know if you would like to test it with your bottles.',
        receivedAt: '08:40',
        isToday: true,
        status: 'new',
        estimatedValueUGX: 6900000,
      },
      {
        id: 'msg-03',
        company: 'Karamoja Honey Collective',
        contactName: 'Agnes Akello',
        location: 'Mbale',
        phone: '+256 700 000 103',
        channel: 'WhatsApp',
        equipmentCategory: 'Sealing',
        subject: 'Tamper-evident foil sealer for jars',
        incomingText:
          'Hello, we pack organic honey in 250g and 500g glass jars with plastic caps. Do you supply induction sealers for tamper-proof foil liners and spare liners too?',
        draftReply:
          'Hello Agnes, yes — our handheld Induction Foil Sealer (20–100mm) handles both 250g and 500g jar caps at UGX 1,450,000. We also stock food-grade pressure-sensitive and induction foil liners starting from UGX 85,000 per pack of 1,000. Happy to send a sample video.',
        receivedAt: '10:18',
        isToday: true,
        status: 'draft_ready',
        estimatedValueUGX: 1620000,
      },
      {
        id: 'msg-04',
        company: 'Lakeview Beverages',
        contactName: 'Brian Mugisha',
        location: 'Wakiso',
        phone: '+256 700 000 104',
        channel: 'Phone note',
        equipmentCategory: 'Packaging',
        subject: 'Shrink wrap tunnel power specs',
        incomingText:
          'Called asking whether the 4525 shrink wrap tunnel for 12-pack water bundles runs on single-phase or three-phase power, and whether spares for heating elements are kept in Kampala.',
        draftReply:
          'Hi Brian, the 4525 shrink tunnel requires 3-phase 380V power for steady heat recovery on 12-pack water bundles. Heating elements, conveyor rollers, and Teflon belts are stocked in Kampala. Quote is UGX 7,400,000 including commissioning.',
        receivedAt: '11:05',
        isToday: true,
        status: 'new',
        estimatedValueUGX: 7400000,
      },
      {
        id: 'msg-05',
        company: 'Savannah Agro Mills',
        contactName: 'Patrick Ochieng',
        location: 'Lira',
        phone: '+256 700 000 105',
        channel: 'WhatsApp',
        equipmentCategory: 'Coding',
        subject: 'TTO ribbon reorder (33mm × 500m)',
        incomingText:
          'Hi Gavalter, we need 20 rolls of 33mm × 500m black wax-resin ribbon for our maize flour pouch printer. Same price as last quarter?',
        draftReply:
          'Hello Patrick, yes — 20 rolls of 33mm × 500m wax-resin ribbon are UGX 68,000 per roll (UGX 1,360,000 total). We can dispatch to Lira via courier tomorrow once payment clears.',
        receivedAt: 'Yesterday',
        isToday: false,
        status: 'approved',
        estimatedValueUGX: 1360000,
      },
      {
        id: 'msg-06',
        company: 'Buganda Spice Co.',
        contactName: 'Samuel Kato',
        location: 'Ntinda, Kampala',
        phone: '+256 700 000 106',
        channel: 'Email',
        equipmentCategory: 'Filling',
        subject: 'Discount request for 2× paste fillers',
        incomingText:
          'Thank you for the earlier quotation. If we take two Semi-Auto Paste Piston Fillers together this week, can GAVALTER offer a 5% bundle discount and include nozzle cleaning kits?',
        draftReply:
          'Hello Samuel, we can review a 5% bundle discount bringing both units from UGX 11,600,000 to UGX 11,020,000, including two spare O-ring and nozzle cleaning kits. I will confirm final approval shortly.',
        receivedAt: 'Yesterday',
        isToday: false,
        status: 'draft_ready',
        estimatedValueUGX: 11020000,
      },
    ],
    followUps: [
      {
        id: 'fu-01',
        contactName: 'David Okello',
        company: 'Pearl Aqua Pure',
        location: 'Namanve',
        phone: '+256 700 000 201',
        nextAction: 'Collect final balance UGX 3,200,000 for Induction Sealer',
        dueDate: '2026-12-24',
        dueLabel: '2 days overdue',
        equipmentRef: 'Order GV-2604',
        status: 'overdue',
        notes: 'Accounts promised settlement after Friday distributor run.',
      },
      {
        id: 'fu-02',
        contactName: 'Grace Tumusiime',
        company: 'Rwenzori Fresh Dairies',
        location: 'Mbarara',
        phone: '+256 700 000 101',
        nextAction: 'Send CIJ proforma invoice & confirm wet-bottle demo video',
        dueDate: today,
        dueLabel: 'Today · 14:00',
        equipmentRef: 'CIJ Date Coder',
        status: 'due_today',
        notes: 'Decision maker is plant manager; wants 1-year warranty summary.',
      },
      {
        id: 'fu-03',
        contactName: 'Samuel Kato',
        company: 'Buganda Spice Co.',
        location: 'Ntinda, Kampala',
        phone: '+256 700 000 106',
        nextAction: 'Confirm 5% bundle approval & book factory floor visit',
        dueDate: today,
        dueLabel: 'Today · 16:30',
        equipmentRef: '2× Piston Fillers',
        status: 'due_today',
        notes: 'Filling thick chili and garlic paste into 200g jars.',
      },
      {
        id: 'fu-04',
        contactName: 'Miriam Nabirye',
        company: 'Nile Harvest Foods',
        location: 'Jinja',
        phone: '+256 700 000 204',
        nextAction: 'Verify 240V outlet readiness before morning dispatch',
        dueDate: today,
        dueLabel: 'Today · 17:00',
        equipmentRef: 'Order GV-2602',
        status: 'due_today',
        notes: 'Technician route departs Ntinda store at 08:30.',
      },
      {
        id: 'fu-05',
        contactName: 'Beatrice Namusoke',
        company: 'Highland Tea Packers',
        location: 'Fort Portal',
        phone: '+256 700 000 205',
        nextAction: 'Check pouch sample width for Horizontal Band Sealer quote',
        dueDate: '2026-12-28',
        dueLabel: 'In 2 days',
        equipmentRef: 'FR-900H Sealer',
        status: 'upcoming',
        notes: 'Asked about stainless steel housing for humid packing room.',
      },
      {
        id: 'fu-06',
        contactName: 'Francis Odongo',
        company: 'Acholi Grain Co-op',
        location: 'Gulu',
        phone: '+256 700 000 206',
        nextAction: 'Follow up on vacuum chamber sealer quotation',
        dueDate: '2026-12-30',
        dueLabel: 'In 4 days',
        equipmentRef: 'DZ-400 Vacuum Sealer',
        status: 'upcoming',
        notes: 'Pending board sign-off on packaging grant budget.',
      },
      {
        id: 'fu-07',
        contactName: 'Patrick Ochieng',
        company: 'Savannah Agro Mills',
        location: 'Lira',
        phone: '+256 700 000 105',
        nextAction: 'Confirm courier waybill after ribbon reorder dispatch',
        dueDate: '2026-12-25',
        dueLabel: 'Completed',
        equipmentRef: 'TTO Ribbon × 20',
        status: 'done',
        notes: 'Customer confirmed receipt of previous batch.',
      },
    ],
    orders: [
      {
        id: 'ord-01',
        orderNumber: 'GV-2601',
        company: 'Victoria Cosmetics Ltd',
        contactName: 'Esther Kiggundu',
        location: 'Bweyogerere',
        equipment: 'Dual-Nozzle Lotion Piston Filler + Conveyor',
        category: 'Filling',
        status: 'Paid',
        totalPriceUGX: 16400000,
        amountPaidUGX: 16400000,
        equipmentCostUGX: 10200000,
        freightClearingUGX: 1850000,
        localDeliveryUGX: 350000,
        orderDate: '2026-12-10',
        receivedTodayUGX: 4900000,
        notes: 'Commissioned and signed off. Final balance received today.',
      },
      {
        id: 'ord-02',
        orderNumber: 'GV-2602',
        company: 'Nile Harvest Foods',
        contactName: 'Miriam Nabirye',
        location: 'Jinja',
        equipment: 'FR-900 Vertical Band Sealer (SS304)',
        category: 'Sealing',
        status: 'Deposit Paid',
        totalPriceUGX: 2850000,
        amountPaidUGX: 1700000,
        equipmentCostUGX: 1450000,
        freightClearingUGX: 310000,
        localDeliveryUGX: 140000,
        orderDate: '2026-12-22',
        receivedTodayUGX: 1700000,
        notes: 'Deposit cleared today. Dispatching to Jinja tomorrow morning.',
      },
      {
        id: 'ord-03',
        orderNumber: 'GV-2603',
        company: 'Elgon Coffee Roasters',
        contactName: 'Peter Wanyama',
        location: 'Mbale',
        equipment: 'Continuous Inkjet (CIJ) Date Coder',
        category: 'Coding',
        status: 'In Transit',
        totalPriceUGX: 14200000,
        amountPaidUGX: 9940000,
        equipmentCostUGX: 8600000,
        freightClearingUGX: 1600000,
        localDeliveryUGX: 280000,
        orderDate: '2026-12-16',
        receivedTodayUGX: 0,
        notes: '70% deposit paid. Unit clearing at Entebbe cargo terminal.',
      },
      {
        id: 'ord-04',
        orderNumber: 'GV-2604',
        company: 'Pearl Aqua Pure',
        contactName: 'David Okello',
        location: 'Namanve',
        equipment: 'Continuous Induction Foil Sealer',
        category: 'Sealing',
        status: 'Delivered',
        totalPriceUGX: 7800000,
        amountPaidUGX: 4600000,
        equipmentCostUGX: 4300000,
        freightClearingUGX: 920000,
        localDeliveryUGX: 180000,
        orderDate: '2026-12-08',
        receivedTodayUGX: 0,
        notes: 'Installed on line 2. Balance of UGX 3,200,000 overdue.',
      },
      {
        id: 'ord-05',
        orderNumber: 'GV-2605',
        company: 'Kigezi Fresh Packs',
        contactName: 'Isaac Ruhweza',
        location: 'Kabale',
        equipment: 'Semi-Auto Carton Strapping Machine',
        category: 'Packaging',
        status: 'Paid',
        totalPriceUGX: 3900000,
        amountPaidUGX: 3900000,
        equipmentCostUGX: 2150000,
        freightClearingUGX: 460000,
        localDeliveryUGX: 240000,
        orderDate: '2026-12-05',
        receivedTodayUGX: 0,
        notes: 'Delivered via Kabale freight partner with 2 rolls PP strap.',
      },
      {
        id: 'ord-06',
        orderNumber: 'GV-2606',
        company: 'Rwenzori Fresh Dairies',
        contactName: 'Grace Tumusiime',
        location: 'Mbarara',
        equipment: 'CIJ Date Coder + Ink & Solvent Kit',
        category: 'Coding',
        status: 'Quoted',
        totalPriceUGX: 14800000,
        amountPaidUGX: 0,
        equipmentCostUGX: 8900000,
        freightClearingUGX: 1550000,
        localDeliveryUGX: 350000,
        orderDate: today,
        receivedTodayUGX: 0,
        notes: 'Pending approval of WhatsApp draft quote.',
      },
    ],
    chatMessages: [
      {
        id: 'chat-01',
        sender: 'jarvis',
        text: 'Welcome to Neon, your assistant for GAVALTER’s JARVIS workspace. I am running on local sample data only — no live AI, database, or sending is connected. Ask about today’s approvals, cash received, overdue follow-ups, or order margins.',
        timestamp: '08:00',
        isSimulated: true,
      },
    ],
  };
}

// ============================================================================
// Local Storage Persistence (isolated here for easy Supabase swap)
// ============================================================================

function loadState(): JarvisAppState {
  if (typeof window === 'undefined') {
    return createSampleSeedState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSampleSeedState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as JarvisAppState;
    if (!parsed || !Array.isArray(parsed.approvals) || !Array.isArray(parsed.orders)) {
      const seed = createSampleSeedState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    if (Array.isArray(parsed.chatMessages)) {
      parsed.chatMessages = parsed.chatMessages.map((msg) =>
        msg.id === 'chat-01' && msg.text.startsWith('Welcome to JARVIS for GAVALTER.')
          ? {
              ...msg,
              text: 'Welcome to Neon, your assistant for GAVALTER’s JARVIS workspace. I am running on local sample data only — no live AI, database, or sending is connected. Ask about today’s approvals, cash received, overdue follow-ups, or order margins.',
            }
          : msg
      );
    }
    return parsed;
  } catch {
    return createSampleSeedState();
  }
}

function saveState(state: JarvisAppState): JarvisAppState {
  const next: JarvisAppState = {
    ...state,
    lastUpdatedAt: new Date().toISOString(),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }
  return next;
}

// ============================================================================
// Simulated Ask JARVIS Reply Generator (Placeholder only — NO AI calls)
// ============================================================================

function buildPlaceholderReply(prompt: string, state: JarvisAppState): string {
  const q = prompt.toLowerCase();
  const summary = computeTodaySummary(state);

  if (q.includes('approv') || q.includes('queue') || q.includes('draft')) {
    const pending = state.approvals.filter((a) => a.status === 'pending');
    if (pending.length === 0) {
      return '[Placeholder reply] Your approval queue is clear — 0 drafts waiting right now. (Sample data only.)';
    }
    const list = pending
      .slice(0, 3)
      .map((a) => `• ${a.company} (${a.kind}, ${formatUGXCompact(a.estimatedValueUGX)})`)
      .join('\n');
    return `[Placeholder reply] ${pending.length} item(s) need approval:\n${list}\nOpen the Today tab to Approve, Edit, or Reject.`;
  }

  if (q.includes('money') || q.includes('cash') || q.includes('paid') || q.includes('received') || q.includes('revenue')) {
    const outstanding = Math.max(0, summary.totalRevenueUGX - summary.totalCollectedUGX);
    return `[Placeholder reply] Today’s sample money received is ${formatUGX(summary.moneyReceivedTodayUGX)}. Across all sample orders, ${formatUGXCompact(summary.totalCollectedUGX)} has been collected out of ${formatUGXCompact(summary.totalRevenueUGX)}, leaving ${formatUGXCompact(outstanding)} open. Total projected profit: ${formatUGXCompact(summary.totalProfitUGX)}.`;
  }

  if (q.includes('follow') || q.includes('overdue') || q.includes('due')) {
    const overdue = state.followUps.filter((f) => f.status === 'overdue');
    const dueToday = state.followUps.filter((f) => f.status === 'due_today');
    const top = [...overdue, ...dueToday]
      .slice(0, 3)
      .map((f) => `• ${f.contactName} (${f.company}): ${f.nextAction}`)
      .join('\n');
    return `[Placeholder reply] You have ${overdue.length} overdue and ${dueToday.length} due today.\n${top || 'No urgent follow-ups left.'}`;
  }

  if (q.includes('profit') || q.includes('margin') || q.includes('cost') || q.includes('order')) {
    const sorted = [...state.orders].sort((a, b) => getOrderProfit(b) - getOrderProfit(a));
    const best = sorted[0];
    if (!best) {
      return '[Placeholder reply] No orders found in sample data.';
    }
    return `[Placeholder reply] Top profit sample order is ${best.orderNumber} (${best.company} — ${best.equipment}) with ${formatUGX(getOrderProfit(best))} profit (${getOrderMarginPct(best)}% margin). Total profit across ${state.orders.length} sample orders is ${formatUGX(summary.totalProfitUGX)}.`;
  }

  if (q.includes('message') || q.includes('enquir') || q.includes('cij') || q.includes('coder') || q.includes('sealer') || q.includes('filler')) {
    const matches = state.messages.filter(
      (m) =>
        m.subject.toLowerCase().includes(q.includes('cij') ? 'date' : q.includes('sealer') ? 'seal' : q.includes('filler') ? 'fill' : '') ||
        m.equipmentCategory.toLowerCase().includes(q.includes('cij') ? 'coding' : '')
    );
    return `[Placeholder reply] There are ${summary.newMessagesCount} new sample enquiries today (${state.messages.length} total threads, ${matches.length} matching). Check Messages to review and tweak draft replies. Nothing is sent externally.`;
  }

  if (q.includes('supabase') || q.includes('offline') || q.includes('data')) {
    return '[Placeholder reply] All reads and writes go through src/data/repository.ts using browser localStorage so JARVIS works offline. To connect Supabase later, replace only the methods inside that single file.';
  }

  return `[Placeholder reply] Snapshot from local sample data: ${summary.newMessagesCount} new messages today, ${summary.followUpsDueCount} follow-ups due, ${summary.pendingApprovalsCount} pending approvals, and ${formatUGXCompact(summary.moneyReceivedTodayUGX)} received today. (Simulated response — no AI call made.)`;
}

// ============================================================================
// Supabase Row Mappers (matching supabase/schema.sql)
// ============================================================================

interface ApprovalRow {
  id: string;
  kind: ApprovalKind;
  company: string;
  contact_name: string;
  location: string;
  subject: string;
  channel: ApprovalItem['channel'];
  draft_body: string;
  estimated_value_ugx: number;
  created_at_label: string;
  status: ApprovalStatus;
  decided_at: string | null;
}

interface EnquiryRow {
  id: string;
  company: string;
  contact_name: string;
  location: string;
  phone: string;
  channel: MessageChannel;
  equipment_category: MessageEnquiry['equipmentCategory'];
  subject: string;
  incoming_text: string;
  draft_reply: string;
  received_at: string;
  is_today: boolean;
  status: MessageStatus;
  estimated_value_ugx: number;
}

interface FollowUpRow {
  id: string;
  contact_name: string;
  company: string;
  location: string;
  phone: string;
  next_action: string;
  due_date: string;
  due_label: string;
  equipment_ref: string;
  status: FollowUpStatus;
  notes: string;
}

interface OrderRow {
  id: string;
  order_number: string;
  company: string;
  contact_name: string;
  location: string;
  equipment: string;
  category: OrderItem['category'];
  status: OrderStatus;
  total_price_ugx: number;
  amount_paid_ugx: number;
  equipment_cost_ugx: number;
  freight_clearing_ugx: number;
  local_delivery_ugx: number;
  order_date: string;
  received_today_ugx: number;
  notes: string;
}

interface JarvisNoteRow {
  id: string;
  sender: 'user' | 'jarvis';
  text: string;
  timestamp_label: string;
  is_simulated: boolean;
}

const mapApprovalFromRow = (row: ApprovalRow): ApprovalItem => ({
  id: row.id,
  kind: row.kind,
  company: row.company,
  contactName: row.contact_name,
  location: row.location,
  subject: row.subject,
  channel: row.channel,
  draftBody: row.draft_body,
  estimatedValueUGX: Number(row.estimated_value_ugx) || 0,
  createdAt: row.created_at_label,
  status: row.status,
  decidedAt: row.decided_at ?? undefined,
});

const mapEnquiryFromRow = (row: EnquiryRow): MessageEnquiry => ({
  id: row.id,
  company: row.company,
  contactName: row.contact_name,
  location: row.location,
  phone: row.phone,
  channel: row.channel,
  equipmentCategory: row.equipment_category,
  subject: row.subject,
  incomingText: row.incoming_text,
  draftReply: row.draft_reply,
  receivedAt: row.received_at,
  isToday: Boolean(row.is_today),
  status: row.status,
  estimatedValueUGX: Number(row.estimated_value_ugx) || 0,
});

const mapFollowUpFromRow = (row: FollowUpRow): FollowUpItem => ({
  id: row.id,
  contactName: row.contact_name,
  company: row.company,
  location: row.location,
  phone: row.phone,
  nextAction: row.next_action,
  dueDate: row.due_date,
  dueLabel: row.due_label,
  equipmentRef: row.equipment_ref,
  status: row.status,
  notes: row.notes,
});

const mapOrderFromRow = (row: OrderRow): OrderItem => ({
  id: row.id,
  orderNumber: row.order_number,
  company: row.company,
  contactName: row.contact_name,
  location: row.location,
  equipment: row.equipment,
  category: row.category,
  status: row.status,
  totalPriceUGX: Number(row.total_price_ugx) || 0,
  amountPaidUGX: Number(row.amount_paid_ugx) || 0,
  equipmentCostUGX: Number(row.equipment_cost_ugx) || 0,
  freightClearingUGX: Number(row.freight_clearing_ugx) || 0,
  localDeliveryUGX: Number(row.local_delivery_ugx) || 0,
  orderDate: row.order_date,
  receivedTodayUGX: Number(row.received_today_ugx) || 0,
  notes: row.notes,
});

const mapNoteFromRow = (row: JarvisNoteRow): JarvisChatMessage => ({
  id: row.id,
  sender: row.sender,
  text: row.text,
  timestamp: row.timestamp_label,
  isSimulated: Boolean(row.is_simulated),
});

async function syncToSupabase(
  task: (client: SupabaseClient) => PromiseLike<{ error: unknown }>
): Promise<void> {
  if (!supabase || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return;
  }
  try {
    await task(supabase);
  } catch {
    // Keep offline localStorage copy intact if remote sync is unavailable
  }
}

// ============================================================================
// Public Repository API (Supabase-connected when env vars are set, offline-safe)
// ============================================================================

export const jarvisRepository = {
  async getState(): Promise<JarvisAppState> {
    if (supabase && (typeof navigator === 'undefined' || navigator.onLine)) {
      try {
        const [approvalsRes, enquiriesRes, followUpsRes, ordersRes, notesRes] =
          await Promise.all([
            supabase.from('approvals').select('*').order('created_at_label', { ascending: true }),
            supabase.from('enquiries').select('*').order('updated_at', { ascending: false }),
            supabase.from('follow_ups').select('*').order('due_date', { ascending: true }),
            supabase.from('orders').select('*').order('order_date', { ascending: false }),
            supabase.from('jarvis_notes').select('*').order('created_at', { ascending: true }),
          ]);

        const hasError =
          approvalsRes.error ||
          enquiriesRes.error ||
          followUpsRes.error ||
          ordersRes.error ||
          notesRes.error;

        if (!hasError) {
          const remoteCount =
            (approvalsRes.data?.length ?? 0) +
            (enquiriesRes.data?.length ?? 0) +
            (followUpsRes.data?.length ?? 0) +
            (ordersRes.data?.length ?? 0);

          if (remoteCount > 0) {
            const seed = createSampleSeedState();
            const remoteState: JarvisAppState = {
              referenceDate: getTodayISO(),
              lastUpdatedAt: new Date().toISOString(),
              approvals: ((approvalsRes.data ?? []) as ApprovalRow[]).map(mapApprovalFromRow),
              messages: ((enquiriesRes.data ?? []) as EnquiryRow[]).map(mapEnquiryFromRow),
              followUps: ((followUpsRes.data ?? []) as FollowUpRow[]).map(mapFollowUpFromRow),
              orders: ((ordersRes.data ?? []) as OrderRow[]).map(mapOrderFromRow),
              chatMessages:
                (notesRes.data?.length ?? 0) > 0
                  ? ((notesRes.data ?? []) as JarvisNoteRow[]).map(mapNoteFromRow)
                  : seed.chatMessages,
            };
            return saveState(remoteState);
          }
        }
      } catch {
        // Fall through to cached localStorage state when offline or unreachable
      }
    }
    return loadState();
  },

  async resetSampleData(): Promise<JarvisAppState> {
    const fresh = createSampleSeedState();
    return saveState(fresh);
  },

  // --- Approvals ---
  async updateApprovalStatus(
    id: string,
    status: ApprovalStatus
  ): Promise<JarvisAppState> {
    const state = loadState();
    const decidedAt = status === 'pending' ? undefined : getTimeLabel();
    const approvals = state.approvals.map((item) =>
      item.id === id ? { ...item, status, decidedAt } : item
    );
    await syncToSupabase((client) =>
      client
        .from('approvals')
        .update({ status, decided_at: decidedAt ?? null, updated_at: new Date().toISOString() })
        .eq('id', id)
    );
    return saveState({ ...state, approvals });
  },

  async updateApprovalDraft(
    id: string,
    draftBody: string,
    approveImmediately = false
  ): Promise<JarvisAppState> {
    const state = loadState();
    let updatedItem: ApprovalItem | undefined;
    const approvals = state.approvals.map((item) => {
      if (item.id !== id) return item;
      updatedItem = {
        ...item,
        draftBody: draftBody.trim() || item.draftBody,
        status: approveImmediately ? ('approved' as const) : item.status,
        decidedAt: approveImmediately ? getTimeLabel() : item.decidedAt,
      };
      return updatedItem;
    });
    if (updatedItem) {
      const row = updatedItem;
      await syncToSupabase((client) =>
        client
          .from('approvals')
          .update({
            draft_body: row.draftBody,
            status: row.status,
            decided_at: row.decidedAt ?? null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', id)
      );
    }
    return saveState({ ...state, approvals });
  },

  // --- Messages ---
  async saveMessageDraft(id: string, draftReply: string): Promise<JarvisAppState> {
    const state = loadState();
    const clean = draftReply.trim();
    const messages = state.messages.map((msg) =>
      msg.id === id ? { ...msg, draftReply: clean, status: 'draft_ready' as const } : msg
    );
    await syncToSupabase((client) =>
      client
        .from('enquiries')
        .update({
          draft_reply: clean,
          status: 'draft_ready',
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
    );
    return saveState({ ...state, messages });
  },

  async updateMessageStatus(id: string, status: MessageStatus): Promise<JarvisAppState> {
    const state = loadState();
    const messages = state.messages.map((msg) =>
      msg.id === id ? { ...msg, status } : msg
    );
    await syncToSupabase((client) =>
      client
        .from('enquiries')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', id)
    );
    return saveState({ ...state, messages });
  },

  // --- Follow-ups ---
  async toggleFollowUpDone(id: string): Promise<JarvisAppState> {
    const state = loadState();
    const today = getTodayISO();
    let updatedItem: FollowUpItem | undefined;
    const followUps = state.followUps.map((fu) => {
      if (fu.id !== id) return fu;
      if (fu.status === 'done') {
        const nextStatus: FollowUpStatus =
          fu.dueDate < today ? 'overdue' : fu.dueDate === today ? 'due_today' : 'upcoming';
        updatedItem = {
          ...fu,
          status: nextStatus,
          dueLabel:
            nextStatus === 'overdue'
              ? 'Overdue'
              : nextStatus === 'due_today'
              ? 'Today'
              : fu.dueDate,
        };
        return updatedItem;
      }
      updatedItem = { ...fu, status: 'done' as const, dueLabel: 'Completed' };
      return updatedItem;
    });
    if (updatedItem) {
      const row = updatedItem;
      await syncToSupabase((client) =>
        client
          .from('follow_ups')
          .update({
            status: row.status,
            due_label: row.dueLabel,
            updated_at: new Date().toISOString(),
          })
          .eq('id', id)
      );
    }
    return saveState({ ...state, followUps });
  },

  async addFollowUp(input: {
    contactName: string;
    company: string;
    location: string;
    phone: string;
    nextAction: string;
    dueDate: string;
    equipmentRef: string;
    notes: string;
  }): Promise<JarvisAppState> {
    const state = loadState();
    const today = getTodayISO();
    const status: FollowUpStatus =
      input.dueDate < today ? 'overdue' : input.dueDate === today ? 'due_today' : 'upcoming';
    const nextItem: FollowUpItem = {
      id: `fu-${Date.now()}`,
      contactName: input.contactName.trim(),
      company: input.company.trim(),
      location: input.location.trim() || 'Kampala',
      phone: input.phone.trim() || '+256 700 000 000',
      nextAction: input.nextAction.trim(),
      dueDate: input.dueDate,
      dueLabel:
        status === 'due_today'
          ? 'Today'
          : status === 'overdue'
          ? 'Overdue'
          : input.dueDate,
      equipmentRef: input.equipmentRef.trim() || 'General Enquiry',
      status,
      notes: input.notes.trim(),
    };
    await syncToSupabase((client) =>
      client.from('follow_ups').insert({
        id: nextItem.id,
        contact_name: nextItem.contactName,
        company: nextItem.company,
        location: nextItem.location,
        phone: nextItem.phone,
        next_action: nextItem.nextAction,
        due_date: nextItem.dueDate,
        due_label: nextItem.dueLabel,
        equipment_ref: nextItem.equipmentRef,
        status: nextItem.status,
        notes: nextItem.notes,
      })
    );
    return saveState({ ...state, followUps: [nextItem, ...state.followUps] });
  },

  // --- Orders ---
  async updateOrderStatus(id: string, status: OrderStatus): Promise<JarvisAppState> {
    const state = loadState();
    const orders = state.orders.map((order) =>
      order.id === id ? { ...order, status } : order
    );
    await syncToSupabase((client) =>
      client
        .from('orders')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', id)
    );
    return saveState({ ...state, orders });
  },

  async recordOrderPayment(id: string, amountUGX: number): Promise<JarvisAppState> {
    const state = loadState();
    const add = Math.max(0, Math.round(amountUGX));
    if (add === 0) return state;
    let updatedOrder: OrderItem | undefined;
    const orders = state.orders.map((order) => {
      if (order.id !== id) return order;
      const nextPaid = Math.min(order.totalPriceUGX, order.amountPaidUGX + add);
      const nextStatus: OrderStatus =
        nextPaid >= order.totalPriceUGX
          ? 'Paid'
          : order.status === 'Quoted'
          ? 'Deposit Paid'
          : order.status;
      updatedOrder = {
        ...order,
        amountPaidUGX: nextPaid,
        receivedTodayUGX: order.receivedTodayUGX + (nextPaid - order.amountPaidUGX),
        status: nextStatus,
      };
      return updatedOrder;
    });
    if (updatedOrder) {
      const row = updatedOrder;
      await syncToSupabase((client) =>
        client
          .from('orders')
          .update({
            amount_paid_ugx: row.amountPaidUGX,
            received_today_ugx: row.receivedTodayUGX,
            status: row.status,
            updated_at: new Date().toISOString(),
          })
          .eq('id', id)
      );
    }
    return saveState({ ...state, orders });
  },

  async addOrder(input: {
    company: string;
    contactName: string;
    location: string;
    equipment: string;
    category: OrderItem['category'];
    totalPriceUGX: number;
    amountPaidUGX: number;
    equipmentCostUGX: number;
    freightClearingUGX: number;
    localDeliveryUGX: number;
    notes: string;
  }): Promise<JarvisAppState> {
    const state = loadState();
    const num = 2600 + state.orders.length + 1;
    const total = Math.max(0, Math.round(input.totalPriceUGX));
    const paid = Math.min(total, Math.max(0, Math.round(input.amountPaidUGX)));
    const status: OrderStatus =
      paid >= total && total > 0 ? 'Paid' : paid > 0 ? 'Deposit Paid' : 'Quoted';
    const order: OrderItem = {
      id: `ord-${Date.now()}`,
      orderNumber: `GV-${num}`,
      company: input.company.trim(),
      contactName: input.contactName.trim() || 'Procurement',
      location: input.location.trim() || 'Kampala',
      equipment: input.equipment.trim(),
      category: input.category,
      status,
      totalPriceUGX: total,
      amountPaidUGX: paid,
      equipmentCostUGX: Math.max(0, Math.round(input.equipmentCostUGX)),
      freightClearingUGX: Math.max(0, Math.round(input.freightClearingUGX)),
      localDeliveryUGX: Math.max(0, Math.round(input.localDeliveryUGX)),
      orderDate: getTodayISO(),
      receivedTodayUGX: paid,
      notes: input.notes.trim(),
    };
    await syncToSupabase((client) =>
      client.from('orders').insert({
        id: order.id,
        order_number: order.orderNumber,
        company: order.company,
        contact_name: order.contactName,
        location: order.location,
        equipment: order.equipment,
        category: order.category,
        status: order.status,
        total_price_ugx: order.totalPriceUGX,
        amount_paid_ugx: order.amountPaidUGX,
        equipment_cost_ugx: order.equipmentCostUGX,
        freight_clearing_ugx: order.freightClearingUGX,
        local_delivery_ugx: order.localDeliveryUGX,
        order_date: order.orderDate,
        received_today_ugx: order.receivedTodayUGX,
        notes: order.notes,
      })
    );
    return saveState({ ...state, orders: [order, ...state.orders] });
  },

  // --- Ask Neon (placeholder replies only) ---
  async sendAskPrompt(text: string): Promise<JarvisAppState> {
    const clean = text.trim();
    if (!clean) return loadState();
    const state = loadState();
    const userMsg: JarvisChatMessage = {
      id: `chat-u-${Date.now()}`,
      sender: 'user',
      text: clean,
      timestamp: getTimeLabel(),
      isSimulated: false,
    };
    const botMsg: JarvisChatMessage = {
      id: `chat-j-${Date.now() + 1}`,
      sender: 'jarvis',
      text: buildPlaceholderReply(clean, state),
      timestamp: getTimeLabel(),
      isSimulated: true,
    };
    await syncToSupabase((client) =>
      client.from('jarvis_notes').insert([
        {
          id: userMsg.id,
          sender: userMsg.sender,
          text: userMsg.text,
          timestamp_label: userMsg.timestamp,
          is_simulated: userMsg.isSimulated,
        },
        {
          id: botMsg.id,
          sender: botMsg.sender,
          text: botMsg.text,
          timestamp_label: botMsg.timestamp,
          is_simulated: botMsg.isSimulated,
        },
      ])
    );
    return saveState({
      ...state,
      chatMessages: [...state.chatMessages, userMsg, botMsg],
    });
  },

  async clearChatHistory(): Promise<JarvisAppState> {
    const state = loadState();
    const seed = createSampleSeedState();
    await syncToSupabase((client) =>
      client.from('jarvis_notes').delete().neq('id', '')
    );
    return saveState({ ...state, chatMessages: seed.chatMessages });
  },
};
