'use client';

import { adminApi } from '@/app/admin/_lib/admin-api';
import { useResource } from '@/app/admin/_lib/use-resource';
import { AdminErrorState } from '@/components/admin/admin-error-state';
import { BotSettingsCard } from './bot-settings-card';
import { ConnectionsCard } from './connections-card';
import { SystemSettingsCard } from './system-settings-card';

/**
 * หน้าตั้งค่า — การ์ดหนึ่งใบต่อหนึ่งปุ่มบันทึก จึงไม่ต้องเดาว่าปุ่มไหนบันทึกอะไร
 * § โหลดทั้งสี่ก้อนพร้อมกันที่นี่ ไม่ให้การ์ดโหลดเองหลังก้อนแรกเสร็จ (จะกลายเป็นต่อคิวกัน)
 */
export function SettingsClient() {
  const settings = useResource({ load: adminApi.getSettings });
  const system = useResource({ load: adminApi.getSystemSettings });
  const connections = useResource({ load: adminApi.listApiConnections, loadingOnReload: false });
  const quota = useResource({ load: adminApi.getLineQuota });

  if (settings.loading) return <div className="py-12 text-center text-muted">กำลังโหลด…</div>;
  // § โหลดครั้งแรกล้มต้องเห็น error ไม่ใช่หน้าว่าง
  if (!settings.data) {
    return (
      <AdminErrorState
        error={settings.error ?? 'โหลดการตั้งค่าไม่สำเร็จ'}
        errorCode={settings.errorCode}
        onRetry={() => void settings.reload()}
      />
    );
  }

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
      <BotSettingsCard settings={settings} data={settings.data} />
      <div className="grid min-w-0 gap-6">
        <ConnectionsCard connections={connections} quota={quota} lineConfigured={settings.data.line.configured} />
        <SystemSettingsCard system={system} />
      </div>
    </div>
  );
}
