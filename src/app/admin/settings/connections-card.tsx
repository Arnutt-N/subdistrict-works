'use client';

import { useState, type ReactNode } from 'react';
import { Cable, RefreshCw } from 'lucide-react';
import {
  adminApi,
  type ApiConnectionItem,
  type LineQuotaData,
  type ListOf,
} from '@/app/admin/_lib/admin-api';
import type { UseResourceResult } from '@/app/admin/_lib/use-resource';
import { AdminCard, AdminCardTitle } from '@/components/admin/admin-card';
import { FeedbackNotice } from '@/components/admin/notice';
import { StatusPill, type PillTone } from '@/components/admin/status-pill';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { cn } from '@/lib/cn';
import { describeLineQuota } from '@/lib/line/quota';
import { formatThaiDateTimeShort } from '@/lib/thai-date';

const SERVICES = [
  { provider: 'line', name: 'LINE Official Account' },
  { provider: 's3', name: 'ที่เก็บไฟล์แนบ' },
  { provider: 'smtp', name: 'เซิร์ฟเวอร์อีเมล' },
  { provider: 'telegram', name: 'Telegram' },
] as const;

const STATUS: Record<string, { tone: PillTone; label: string }> = {
  connected: { tone: 'success', label: 'เชื่อมต่อได้' },
  degraded: { tone: 'warning', label: 'ใช้ได้บางส่วน' },
  down: { tone: 'danger', label: 'เชื่อมต่อไม่ได้' },
};
const STATUS_UNKNOWN = { tone: 'neutral' as PillTone, label: 'ไม่ทราบสถานะ' };
const STATUS_UNCHECKED = { tone: 'neutral' as PillTone, label: 'ยังไม่เคยตรวจ' };

interface ConnectionsCardProps {
  connections: UseResourceResult<ListOf<ApiConnectionItem>>;
  quota: UseResourceResult<LineQuotaData>;
  lineConfigured: boolean;
}

/** บริการภายนอกที่ระบบใช้ — ดูและสั่งตรวจอย่างเดียว ไม่มีอะไรให้บันทึก */
export function ConnectionsCard({ connections, quota, lineConfigured }: ConnectionsCardProps) {
  const [checking, setChecking] = useState<string | null>(null);

  async function handleCheck(provider: string) {
    if (checking) return;
    setChecking(provider);
    try {
      await connections.mutate(() => adminApi.refreshApiConnection(provider), 'ตรวจสถานะแล้ว');
    } finally {
      setChecking(null);
    }
  }

  return (
    <AdminCard>
      <AdminCardTitle icon={<Cable className="h-4 w-4" aria-hidden="true" />}>บริการที่เชื่อมต่อ</AdminCardTitle>
      {connections.feedback && (
        <div className="mb-3">
          <FeedbackNotice feedback={connections.feedback} />
        </div>
      )}
      {connections.data ? (
        <ul className="divide-y divide-border">
          {SERVICES.map(({ provider, name }) => (
            <ServiceRow
              key={provider}
              name={name}
              connection={connections.data?.items.find((item) => item.provider === provider)}
              checking={checking === provider}
              disabled={checking !== null}
              onCheck={() => handleCheck(provider)}
            >
              {provider === 'line' && <LineDetail configured={lineConfigured} quota={quota} />}
            </ServiceRow>
          ))}
        </ul>
      ) : (
        connections.loading && <p className="py-4 text-center text-sm text-muted">กำลังโหลด…</p>
      )}
    </AdminCard>
  );
}

interface ServiceRowProps {
  name: string;
  connection: ApiConnectionItem | undefined;
  checking: boolean;
  disabled: boolean;
  onCheck: () => void;
  children?: ReactNode;
}

function ServiceRow({ name, connection, checking, disabled, onCheck, children }: ServiceRowProps) {
  const status = connection ? (STATUS[connection.status] ?? STATUS_UNKNOWN) : STATUS_UNCHECKED;
  const action = connection ? 'ตรวจใหม่' : 'ตรวจ';
  return (
    <li className="py-3 first:pt-0 last:pb-0">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-medium text-ink">{name}</p>
          <StatusPill tone={status.tone}>{status.label}</StatusPill>
          {connection?.lastCheckedAt && (
            <p className="text-xs text-muted">
              ตรวจล่าสุด {formatThaiDateTimeShort(new Date(connection.lastCheckedAt))}
            </p>
          )}
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={onCheck}
          disabled={disabled}
          aria-label={`${action}: ${name}`}
          aria-busy={checking}
          className="flex-none"
        >
          {checking ? 'กำลังตรวจ…' : action}
        </Button>
      </div>
      {children}
    </li>
  );
}

interface LineDetailProps {
  configured: boolean;
  quota: UseResourceResult<LineQuotaData>;
}

function LineDetail({ configured, quota }: LineDetailProps) {
  const [refreshing, setRefreshing] = useState(false);

  async function handleRefresh() {
    setRefreshing(true);
    quota.clearFeedback();
    const res = await adminApi.refreshLineQuota();
    if (res.ok) {
      quota.setData(() => res.data);
    } else {
      quota.setData(() => null);
      quota.notify('error', res.error);
    }
    setRefreshing(false);
  }

  if (!configured) {
    return (
      <p className="mt-2 text-sm text-danger-ink">
        ยังไม่ได้ใส่กุญแจของ LINE ในเซิร์ฟเวอร์ ให้ผู้ดูแลระบบเพิ่มก่อนใช้งาน
      </p>
    );
  }

  const quotaError = quota.feedback?.type === 'error' ? quota.feedback.msg : null;
  const isLoading = !quota.data && (quota.loading || refreshing);
  return (
    <div className="mt-3 flex items-center justify-between gap-3 rounded-lg bg-surface-sunken/60 px-3 py-2">
      <div className="text-sm">
        <p className={quotaError ? 'text-danger-ink' : 'font-medium text-ink'}>
          {quotaError ?? (isLoading ? 'กำลังโหลดโควต้า…' : describeLineQuota(quota.data))}
        </p>
        <p className="text-xs text-muted">ยอดจาก LINE อาจช้ากว่าจริงประมาณ 5 นาที</p>
      </div>
      <IconButton onClick={handleRefresh} disabled={refreshing || quota.loading} aria-label="รีเฟรชโควต้า LINE">
        <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin motion-reduce:animate-none')} aria-hidden="true" />
      </IconButton>
    </div>
  );
}
