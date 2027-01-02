'use client';

import { useState } from 'react';
import { Save, Settings } from 'lucide-react';
import { adminApi, type SystemSettingsData } from '@/app/admin/_lib/admin-api';
import type { UseResourceResult } from '@/app/admin/_lib/use-resource';
import { AdminCard, AdminCardTitle } from '@/components/admin/admin-card';
import { FeedbackNotice } from '@/components/admin/notice';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/field';
import { SettingCheck } from './setting-check';

const RETENTION_DAYS = { min: 30, max: 3650 };

function isValidRetention(days: number): boolean {
  return Number.isInteger(days) && days >= RETENTION_DAYS.min && days <= RETENTION_DAYS.max;
}

interface SystemSettingsCardProps {
  system: UseResourceResult<SystemSettingsData>;
}

export function SystemSettingsCard({ system }: SystemSettingsCardProps) {
  const [saving, setSaving] = useState(false);
  // § null = ยังไม่เคยแก้ → ใช้ค่าจาก server แทน useEffect setState
  const [maintenance, setMaintenance] = useState<boolean | null>(null);
  const [retentionText, setRetentionText] = useState<string | null>(null);
  const { data } = system;
  const maintenanceValue = maintenance ?? data?.maintenance_mode ?? false;
  const retentionValue = retentionText ?? String(data?.audit_retention_days ?? '');

  async function handleSave() {
    const days = Number(retentionValue);
    if (!isValidRetention(days)) {
      system.notify('error', `จำนวนวันต้องอยู่ระหว่าง ${RETENTION_DAYS.min} ถึง ${RETENTION_DAYS.max}`);
      return;
    }
    setSaving(true);
    system.clearFeedback();
    await system.mutate(
      () => adminApi.saveSystemSettings({ maintenance_mode: maintenanceValue, audit_retention_days: days }),
      'บันทึกตั้งค่าระบบแล้ว',
      { reload: false },
    );
    setSaving(false);
  }

  return (
    <AdminCard>
      <AdminCardTitle icon={<Settings className="h-4 w-4" aria-hidden="true" />}>ระบบ</AdminCardTitle>
      <div className="space-y-5">
        {data ? (
          <>
            <SettingCheck label="โหมดปิดปรับปรุงระบบ" checked={maintenanceValue} onChange={setMaintenance} />
            <div>
              <Label htmlFor="retention-days">
                เก็บประวัติการกระทำไว้กี่วัน ({RETENTION_DAYS.min} ถึง {RETENTION_DAYS.max})
              </Label>
              <div className="w-40">
                <Input
                  id="retention-days"
                  type="number"
                  min={RETENTION_DAYS.min}
                  max={RETENTION_DAYS.max}
                  value={retentionValue}
                  onChange={(event) => setRetentionText(event.target.value)}
                />
              </div>
            </div>
          </>
        ) : (
          system.loading && <p className="py-4 text-center text-sm text-muted">กำลังโหลด…</p>
        )}
        <FeedbackNotice feedback={system.feedback} />
        {data && (
          <div className="flex justify-end">
            <Button onClick={handleSave} disabled={saving} size="sm" className="gap-2">
              <Save className="h-4 w-4" aria-hidden="true" />
              {saving ? 'กำลังบันทึก…' : 'บันทึกตั้งค่าระบบ'}
            </Button>
          </div>
        )}
      </div>
    </AdminCard>
  );
}
