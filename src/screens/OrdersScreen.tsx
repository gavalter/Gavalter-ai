import { type FormEvent, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Plus, X } from 'lucide-react';
import {
  type JarvisAppState,
  type OrderItem,
  type OrderStatus,
  formatUGX,
  formatUGXCompact,
  getOrderBalance,
  getOrderCosts,
  getOrderMarginPct,
  getOrderProfit,
} from '../data/repository';

interface OrdersScreenProps {
  state: JarvisAppState;
  onUpdateStatus: (id: string, status: OrderStatus) => Promise<void>;
  onRecordPayment: (id: string, amountUGX: number) => Promise<void>;
  onAddOrder: (input: {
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
  }) => Promise<void>;
  onNotify: (message: string) => void;
}

const ALL_STATUSES: OrderStatus[] = [
  'Quoted',
  'Deposit Paid',
  'In Transit',
  'Delivered',
  'Paid',
];

export function OrdersScreen({
  state,
  onUpdateStatus,
  onRecordPayment,
  onAddOrder,
  onNotify,
}: OrdersScreenProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [expandedId, setExpandedId] = useState<string | null>(
    state.orders[0]?.id ?? null
  );
  const [paymentInputs, setPaymentInputs] = useState<Record<string, string>>({});
  const [showAdd, setShowAdd] = useState(false);

  // Add order form state
  const [company, setCompany] = useState('');
  const [contactName, setContactName] = useState('');
  const [location, setLocation] = useState('');
  const [equipment, setEquipment] = useState('');
  const [category, setCategory] = useState<OrderItem['category']>('Sealing');
  const [totalPrice, setTotalPrice] = useState('');
  const [amountPaid, setAmountPaid] = useState('');
  const [equipmentCost, setEquipmentCost] = useState('');
  const [freightCost, setFreightCost] = useState('');
  const [localDelivery, setLocalDelivery] = useState('');
  const [notes, setNotes] = useState('');

  const filteredOrders = useMemo(() => {
    if (statusFilter === 'all') return state.orders;
    return state.orders.filter((o) => o.status === statusFilter);
  }, [state.orders, statusFilter]);

  const totals = useMemo(() => {
    return filteredOrders.reduce(
      (acc, order) => {
        const costs = getOrderCosts(order);
        const profit = getOrderProfit(order);
        acc.revenue += order.totalPriceUGX;
        acc.paid += order.amountPaidUGX;
        acc.costs += costs;
        acc.profit += profit;
        return acc;
      },
      { revenue: 0, paid: 0, costs: 0, profit: 0 }
    );
  }, [filteredOrders]);

  const statusTone = (status: OrderStatus) => {
    switch (status) {
      case 'Paid':
        return 'text-emerald-300';
      case 'Delivered':
        return 'text-cyan-300';
      case 'In Transit':
        return 'text-sky-300';
      case 'Deposit Paid':
        return 'text-amber-300';
      default:
        return 'text-slate-300';
    }
  };

  const handlePaymentSubmit = async (order: OrderItem) => {
    const raw = (paymentInputs[order.id] ?? '').replace(/,/g, '').trim();
    const amt = Number(raw);
    if (!Number.isFinite(amt) || amt <= 0) return;
    await onRecordPayment(order.id, amt);
    setPaymentInputs((prev) => ({ ...prev, [order.id]: '' }));
    onNotify(`Recorded sample payment of ${formatUGX(amt)} for ${order.orderNumber}`);
  };

  const handleCreateOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !equipment.trim()) return;
    await onAddOrder({
      company,
      contactName,
      location,
      equipment,
      category,
      totalPriceUGX: Number(totalPrice) || 0,
      amountPaidUGX: Number(amountPaid) || 0,
      equipmentCostUGX: Number(equipmentCost) || 0,
      freightClearingUGX: Number(freightCost) || 0,
      localDeliveryUGX: Number(localDelivery) || 0,
      notes,
    });
    setCompany('');
    setContactName('');
    setLocation('');
    setEquipment('');
    setTotalPrice('');
    setAmountPaid('');
    setEquipmentCost('');
    setFreightCost('');
    setLocalDelivery('');
    setNotes('');
    setShowAdd(false);
    onNotify('Added new sample order locally');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs text-slate-400">
            Status, payments, landed costs &amp; profit · Sample data (UGX)
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-100">
            Orders
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-cyan-400 text-[#080B10] text-sm font-semibold hover:bg-cyan-300 transition-colors self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New order</span>
        </button>
      </div>

      {/* Totals Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-slate-800/80 bg-[#0E131B] p-4">
          <p className="text-xs text-slate-400">Order value</p>
          <p className="mt-2 font-mono text-lg sm:text-xl font-semibold tabular-nums text-slate-100">
            {formatUGXCompact(totals.revenue)}
          </p>
          <p className="mt-0.5 text-[11px] font-mono tabular-nums text-slate-500">
            {filteredOrders.length} orders
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800/80 bg-[#0E131B] p-4">
          <p className="text-xs text-slate-400">Amount paid</p>
          <p className="mt-2 font-mono text-lg sm:text-xl font-semibold tabular-nums text-emerald-300">
            {formatUGXCompact(totals.paid)}
          </p>
          <p className="mt-0.5 text-[11px] font-mono tabular-nums text-slate-500">
            Balance {formatUGXCompact(Math.max(0, totals.revenue - totals.paid))}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800/80 bg-[#0E131B] p-4">
          <p className="text-xs text-slate-400">Total costs</p>
          <p className="mt-2 font-mono text-lg sm:text-xl font-semibold tabular-nums text-slate-200">
            {formatUGXCompact(totals.costs)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Equipment + clearing + delivery
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800/80 bg-[#0E131B] p-4">
          <p className="text-xs text-slate-400">Net profit</p>
          <p
            className={`mt-2 font-mono text-lg sm:text-xl font-semibold tabular-nums ${
              totals.profit >= 0 ? 'text-cyan-300' : 'text-rose-300'
            }`}
          >
            {formatUGXCompact(totals.profit)}
          </p>
          <p className="mt-0.5 text-[11px] font-mono tabular-nums text-slate-500">
            {totals.revenue > 0
              ? `${Math.round((totals.profit / totals.revenue) * 100)}% avg margin`
              : '0% margin'}
          </p>
        </div>
      </div>

      {/* Status Filter */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1">
        {(['all', ...ALL_STATUSES] as const).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setStatusFilter(status)}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              statusFilter === status
                ? 'bg-[#182230] text-cyan-200 border border-cyan-400/30'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            {status === 'all' ? `All (${state.orders.length})` : status}
          </button>
        ))}
      </div>

      {/* Order Cards (Expandable for Cost Breakdown & Actions) */}
      {filteredOrders.length === 0 ? (
        <div className="rounded-2xl border border-slate-800/80 bg-[#0E131B] p-8 text-center">
          <p className="text-sm font-medium text-slate-200">No orders in this status</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            const isExpanded = expandedId === order.id;
            const totalCosts = getOrderCosts(order);
            const profit = getOrderProfit(order);
            const balance = getOrderBalance(order);
            const margin = getOrderMarginPct(order);
            const paidPct =
              order.totalPriceUGX > 0
                ? Math.min(100, Math.round((order.amountPaidUGX / order.totalPriceUGX) * 100))
                : 0;

            return (
              <article
                key={order.id}
                className="rounded-2xl border border-slate-800/80 bg-[#0E131B] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : order.id)}
                  className="w-full text-left p-4 sm:p-5 hover:bg-[#111822] transition-colors cursor-pointer"
                  aria-expanded={isExpanded}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                        <span className="font-mono text-slate-400">{order.orderNumber}</span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className={`font-medium ${statusTone(order.status)}`}>
                          {order.status}
                        </span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="text-slate-500">{order.location}</span>
                      </div>
                      <h2 className="mt-1 font-display text-base font-semibold text-slate-100">
                        {order.company}
                      </h2>
                      <p className="text-xs text-slate-400 truncate mt-0.5">
                        {order.equipment}
                      </p>
                    </div>

                    <div className="flex items-start gap-2 shrink-0">
                      <div className="text-right">
                        <p className="font-mono text-sm font-semibold tabular-nums text-cyan-300">
                          {formatUGXCompact(profit)} profit
                        </p>
                        <p className="font-mono text-[11px] tabular-nums text-slate-500">
                          {margin}% margin
                        </p>
                      </div>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-slate-400 mt-1" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400 mt-1" />
                      )}
                    </div>
                  </div>

                  {/* Compact Financial Line */}
                  <div className="mt-4 grid grid-cols-3 gap-2 text-xs pt-3 border-t border-slate-800/70">
                    <div>
                      <span className="text-slate-500 block">Paid</span>
                      <span className="font-mono tabular-nums text-emerald-300 font-medium">
                        {formatUGXCompact(order.amountPaidUGX)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Costs</span>
                      <span className="font-mono tabular-nums text-slate-200 font-medium">
                        {formatUGXCompact(totalCosts)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-slate-500 block">Balance</span>
                      <span
                        className={`font-mono tabular-nums font-medium ${
                          balance > 0 ? 'text-amber-300' : 'text-slate-400'
                        }`}
                      >
                        {balance > 0 ? formatUGXCompact(balance) : 'Settled'}
                      </span>
                    </div>
                  </div>

                  <div className="mt-2.5 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-400/90 transition-all duration-300"
                      style={{ width: `${paidPct}%` }}
                    />
                  </div>
                </button>

                {/* Expanded Detail Panel */}
                {isExpanded && (
                  <div className="border-t border-slate-800/80 bg-[#0B0F16] p-4 sm:p-5 space-y-5">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {/* Cost & Profit Breakdown */}
                      <div className="space-y-2 text-sm">
                        <p className="text-xs font-medium text-slate-400">
                          Cost &amp; profit breakdown
                        </p>
                        <div className="flex justify-between gap-4">
                          <span className="text-slate-400">Selling price</span>
                          <span className="font-mono tabular-nums text-slate-100">
                            {formatUGX(order.totalPriceUGX)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-slate-400">Equipment cost</span>
                          <span className="font-mono tabular-nums text-slate-300">
                            -{formatUGX(order.equipmentCostUGX)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-slate-400">Freight &amp; clearing</span>
                          <span className="font-mono tabular-nums text-slate-300">
                            -{formatUGX(order.freightClearingUGX)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-slate-400">Local delivery &amp; setup</span>
                          <span className="font-mono tabular-nums text-slate-300">
                            -{formatUGX(order.localDeliveryUGX)}
                          </span>
                        </div>
                        <div className="pt-2 border-t border-slate-800 flex justify-between gap-4 font-semibold">
                          <span className="text-slate-200">Net profit ({margin}%)</span>
                          <span
                            className={`font-mono tabular-nums ${
                              profit >= 0 ? 'text-cyan-300' : 'text-rose-300'
                            }`}
                          >
                            {formatUGX(profit)}
                          </span>
                        </div>
                      </div>

                      {/* Controls: Status Update & Record Payment */}
                      <div className="space-y-4">
                        <label className="block space-y-1.5 text-xs text-slate-400">
                          <span>Update order status</span>
                          <select
                            value={order.status}
                            onChange={(e) => {
                              const next = e.target.value as OrderStatus;
                              void onUpdateStatus(order.id, next);
                              onNotify(`${order.orderNumber} set to ${next}`);
                            }}
                            className="w-full min-h-[44px] rounded-lg border border-slate-700 bg-[#080B10] px-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-400"
                          >
                            {ALL_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </label>

                        {balance > 0 && (
                          <div className="space-y-1.5">
                            <label
                              htmlFor={`pay-${order.id}`}
                              className="block text-xs text-slate-400"
                            >
                              Record sample payment (max {formatUGX(balance)})
                            </label>
                            <div className="flex items-center gap-2">
                              <input
                                id={`pay-${order.id}`}
                                type="number"
                                min={1}
                                max={balance}
                                inputMode="numeric"
                                placeholder="Amount in UGX"
                                value={paymentInputs[order.id] ?? ''}
                                onChange={(e) =>
                                  setPaymentInputs((prev) => ({
                                    ...prev,
                                    [order.id]: e.target.value,
                                  }))
                                }
                                className="flex-1 min-h-[44px] rounded-lg border border-slate-700 bg-[#080B10] px-3 font-mono text-sm text-slate-100 focus:outline-none focus:border-cyan-400"
                              />
                              <button
                                type="button"
                                onClick={() => void handlePaymentSubmit(order)}
                                className="min-h-[44px] px-4 rounded-lg bg-cyan-400 text-[#080B10] text-sm font-semibold hover:bg-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                Add
                              </button>
                            </div>
                          </div>
                        )}

                        {order.notes && (
                          <p className="text-xs text-slate-400 leading-relaxed">
                            Note: {order.notes}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* New Order Modal */}
      {showAdd && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Add sample order"
        >
          <form
            onSubmit={handleCreateOrder}
            className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border border-slate-700/80 bg-[#0E131B] p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-100">
                  New sample order
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Profit is computed automatically from selling price minus costs.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                aria-label="Close modal"
                className="min-h-[40px] min-w-[40px] -mr-2 -mt-2 inline-flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="block space-y-1 text-xs text-slate-300">
                <span>Company *</span>
                <input
                  required
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="e.g. Ankole Fresh Foods"
                  className="w-full min-h-[44px] rounded-lg border border-slate-700 bg-[#080B10] px-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-400"
                />
              </label>
              <label className="block space-y-1 text-xs text-slate-300">
                <span>Location</span>
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Mbarara"
                  className="w-full min-h-[44px] rounded-lg border border-slate-700 bg-[#080B10] px-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-400"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <label className="block space-y-1 text-xs text-slate-300 sm:col-span-2">
                <span>Equipment *</span>
                <input
                  required
                  value={equipment}
                  onChange={(e) => setEquipment(e.target.value)}
                  placeholder="e.g. FR-900 Band Sealer"
                  className="w-full min-h-[44px] rounded-lg border border-slate-700 bg-[#080B10] px-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-400"
                />
              </label>
              <label className="block space-y-1 text-xs text-slate-300">
                <span>Category</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as OrderItem['category'])}
                  className="w-full min-h-[44px] rounded-lg border border-slate-700 bg-[#080B10] px-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-400"
                >
                  <option value="Coding">Coding</option>
                  <option value="Sealing">Sealing</option>
                  <option value="Filling">Filling</option>
                  <option value="Packaging">Packaging</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <label className="block space-y-1 text-xs text-slate-300">
                <span>Selling price (UGX) *</span>
                <input
                  required
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={totalPrice}
                  onChange={(e) => setTotalPrice(e.target.value)}
                  placeholder="5800000"
                  className="w-full min-h-[44px] rounded-lg border border-slate-700 bg-[#080B10] px-3 font-mono text-sm text-slate-100 focus:outline-none focus:border-cyan-400"
                />
              </label>
              <label className="block space-y-1 text-xs text-slate-300">
                <span>Amount paid (UGX)</span>
                <input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(e.target.value)}
                  placeholder="2900000"
                  className="w-full min-h-[44px] rounded-lg border border-slate-700 bg-[#080B10] px-3 font-mono text-sm text-slate-100 focus:outline-none focus:border-cyan-400"
                />
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <label className="block space-y-1 text-xs text-slate-300">
                <span>Equip. cost</span>
                <input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={equipmentCost}
                  onChange={(e) => setEquipmentCost(e.target.value)}
                  placeholder="3200000"
                  className="w-full min-h-[44px] rounded-lg border border-slate-700 bg-[#080B10] px-2.5 font-mono text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
                />
              </label>
              <label className="block space-y-1 text-xs text-slate-300">
                <span>Freight/clear</span>
                <input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={freightCost}
                  onChange={(e) => setFreightCost(e.target.value)}
                  placeholder="650000"
                  className="w-full min-h-[44px] rounded-lg border border-slate-700 bg-[#080B10] px-2.5 font-mono text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
                />
              </label>
              <label className="block space-y-1 text-xs text-slate-300">
                <span>Delivery</span>
                <input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={localDelivery}
                  onChange={(e) => setLocalDelivery(e.target.value)}
                  placeholder="150000"
                  className="w-full min-h-[44px] rounded-lg border border-slate-700 bg-[#080B10] px-2.5 font-mono text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs text-slate-300">
              <span>Contact / Notes</span>
              <input
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Contact person name"
                className="w-full min-h-[44px] rounded-lg border border-slate-700 bg-[#080B10] px-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-400"
              />
            </label>

            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional order note..."
              className="w-full min-h-[44px] rounded-lg border border-slate-700 bg-[#080B10] px-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-400"
            />

            <div className="flex items-center gap-2.5 pt-2">
              <button
                type="submit"
                className="flex-1 min-h-[44px] rounded-lg bg-cyan-400 text-[#080B10] text-sm font-semibold hover:bg-cyan-300 transition-colors cursor-pointer"
              >
                Create order
              </button>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="min-h-[44px] px-4 rounded-lg border border-slate-700 text-slate-300 text-sm font-medium hover:text-white cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
