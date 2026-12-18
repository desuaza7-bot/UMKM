import { CheckCircle2, Clock, PackageCheck, Truck, XCircle, Loader2 } from 'lucide-react';
import { ORDER_STATUS_LABELS, OrderStatus } from '../../services/firestoreService';

const STATUS_STYLES: Record<
  OrderStatus,
  { bg: string; text: string; border: string; icon: typeof Clock }
> = {
  menunggu: {
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
    icon: Clock,
  },
  diproses: {
    bg: 'bg-sky-50',
    text: 'text-sky-800',
    border: 'border-sky-200',
    icon: Loader2,
  },
  siap_antar: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-200',
    icon: PackageCheck,
  },
  dikirim: {
    bg: 'bg-indigo-50',
    text: 'text-indigo-800',
    border: 'border-indigo-200',
    icon: Truck,
  },
  selesai: {
    bg: 'bg-green-50',
    text: 'text-green-800',
    border: 'border-green-200',
    icon: CheckCircle2,
  },
  dibatalkan: {
    bg: 'bg-red-50',
    text: 'text-red-800',
    border: 'border-red-200',
    icon: XCircle,
  },
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const cfg = STATUS_STYLES[status] ?? STATUS_STYLES.menunggu;
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[12px] font-semibold whitespace-nowrap ${cfg.bg} ${cfg.text} ${cfg.border}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{ORDER_STATUS_LABELS[status]}</span>
    </span>
  );
}
