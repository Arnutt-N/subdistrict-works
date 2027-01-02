'use client';

import { useState } from 'react';
import { adminApi, type RichMenuItemDetail } from '@/app/admin/_lib/admin-api';
import { useResource } from '@/app/admin/_lib/use-resource';
import { AdminErrorState } from '@/components/admin/admin-error-state';
import { PageHeader } from '@/components/admin/page-header';
import { StatusPill } from '@/components/admin/status-pill';
import { Button } from '@/components/ui/button';
import { pushMenuToLine, uploadMenuImage } from '../../push-menu-to-line';
import { draftFromMenu, draftPayload, validateDraft, type RichMenuDraft } from '../../rich-menu-draft';
import { RichMenuForm, type RichMenuBusy } from '../../rich-menu-form';
import { menuStatusPill, needsResync, pillTone, primaryAction } from '../../rich-menu-state';

const DEFAULT_SIZE = { width: 2500, height: 1686 };

export function RichMenuEditClient({ menuId }: { menuId: string }) {
  const menu = useResource({ load: adminApi.getRichMenu, query: menuId, loadingOnReload: false });

  if (menu.data) {
    return <EditForm key={menuId} menu={menu.data} reload={menu.reload} />;
  }
  if (menu.errorStatus === 404) return <div className="py-12 text-center text-muted">ไม่พบเมนูนี้</div>;
  if (menu.error) {
    return <AdminErrorState error={menu.error} errorCode={menu.errorCode} onRetry={() => void menu.reload()} />;
  }
  return <div className="py-12 text-center text-muted">กำลังโหลด…</div>;
}

interface EditFormProps {
  menu: RichMenuItemDetail;
  reload: () => Promise<void>;
}

function EditForm({ menu, reload }: EditFormProps) {
  // § เก็บเฉพาะช่องที่แก้ แล้ววางทับค่าจาก server — โหลดเมนูใหม่หลังบันทึกจึงไม่ล้างสิ่งที่พิมพ์ค้าง
  const [edits, setEdits] = useState<Partial<RichMenuDraft>>({});
  const [image, setImage] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<RichMenuBusy>(null);
  const draft: RichMenuDraft = { ...draftFromMenu(menu), ...edits };

  /** ทำงานหนึ่งอย่างกับ server แล้วโหลดสถานะใหม่เสมอ เพราะพลาดกลางทางสถานะก็เปลี่ยนไปแล้ว */
  async function run(kind: RichMenuBusy, task: () => Promise<string | null>) {
    setBusy(kind);
    setError(null);
    const problem = await task();
    await reload();
    setError(problem);
    setBusy(null);
  }

  async function saveMenu(andSync: boolean): Promise<string | null> {
    const { displayMode, displayStartAt, displayEndAt } = draft;
    const isScheduled = displayMode === 'SCHEDULED';
    const updated = await adminApi.updateRichMenu(menu.id, {
      ...draftPayload(draft),
      displayMode,
      displayStartAt: isScheduled ? displayStartAt : null,
      displayEndAt: isScheduled ? displayEndAt : null,
    });
    if (!updated.ok) return updated.error;
    if (!andSync) return null;

    const problem = await pushMenuToLine(menu.id, { image, publish: displayMode === 'ALWAYS' });
    if (problem) return `บันทึกแล้ว แต่${problem}`;
    setImage(null);
    return null;
  }

  async function syncMenu(): Promise<string | null> {
    const problem = await pushMenuToLine(menu.id, { image, publish: false });
    if (!problem) setImage(null);
    return problem;
  }

  async function publishMenu(): Promise<string | null> {
    // § หากเลือกไฟล์รูปค้างไว้ ต้องอัปโหลดขึ้น LINE ก่อนตั้งเป็นเมนูหลัก ไม่งั้น LINE ปฏิเสธ 400
    const imageProblem = image ? await uploadMenuImage(menu.id, image) : null;
    if (imageProblem) return `อัปรูปไม่สำเร็จ: ${imageProblem}`;
    setImage(null);
    const published = await adminApi.publishRichMenu(menu.id);
    return published.ok ? null : published.error;
  }

  function handleSave(andSync: boolean) {
    const invalid =
      validateDraft(draft) ??
      (image && !menu.lineRichMenuId && !andSync
        ? 'เมนูนี้ยังไม่ซิงค์ ต้อง "บันทึกและซิงค์" ก่อนจึงอัปโหลดรูปได้'
        : null);
    if (invalid) {
      setError(invalid);
      return;
    }
    void run(andSync ? 'sync' : 'draft', () => saveMenu(andSync));
  }

  return (
    <div className="space-y-6">
      <PageHeader title={menu.name} back={{ href: '/admin/chatbot/rich-menus', label: 'กลับไปหน้าริชเมนู' }}>
        <MenuStatus
          menu={menu}
          disabled={busy !== null}
          onSync={() => void run('action', syncMenu)}
          onPublish={() => void run('action', publishMenu)}
        />
      </PageHeader>
      <RichMenuForm
        draft={draft}
        onChange={(patch) => setEdits((prev) => ({ ...prev, ...patch }))}
        size={menu.config?.size ?? DEFAULT_SIZE}
        image={image}
        savedImageUrl={menu.lineRichMenuId ? `/api/line/admin/rich-menus/${menu.id}/image` : null}
        onImageSelect={setImage}
        error={error}
        busy={busy}
        onSave={handleSave}
      />
    </div>
  );
}

interface MenuStatusProps {
  menu: RichMenuItemDetail;
  disabled: boolean;
  onSync: () => void;
  onPublish: () => void;
}

/** สถานะบน LINE ตอนนี้ กับขั้นถัดไปที่ทำได้โดยไม่ต้องแก้ฟอร์ม */
function MenuStatus({ menu, disabled, onSync, onPublish }: MenuStatusProps) {
  const pill = menuStatusPill(menu);
  const action = primaryAction(menu);
  const syncLabel = action === 'sync' ? 'ซิงค์ไป LINE' : needsResync(menu) ? 'ซิงค์การแก้ไข' : 'ซิงค์อีกครั้ง';
  return (
    <>
      <StatusPill tone={pillTone[pill.tone]} title={pill.title}>
        {pill.label}
      </StatusPill>
      {(action === 'sync' || action === 'resync') && (
        <Button type="button" variant="outline" size="sm" onClick={onSync} disabled={disabled}>
          {syncLabel}
        </Button>
      )}
      {action === 'publish' && (
        <Button type="button" variant="outline" size="sm" onClick={onPublish} disabled={disabled}>
          ตั้งเป็นเมนูหลัก
        </Button>
      )}
    </>
  );
}
