'use client';

import type { ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { adminApi } from '@/app/admin/_lib/admin-api';
import { useResource } from '@/app/admin/_lib/use-resource';
import { AdminCard, AdminCardTitle } from '@/components/admin/admin-card';
import { Notice } from '@/components/admin/notice';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/field';
import { AreaEditor } from './area-editor';
import { DisplayModeField } from './display-mode-field';
import { MenuImageField } from './menu-image-field';
import type { RichMenuDraft } from './rich-menu-draft';
import type { RichMenuAreaAction, RichMenuTemplate } from './rich-menu-templates';

export type RichMenuBusy = 'draft' | 'sync' | 'action' | null;

interface RichMenuFormProps {
  draft: RichMenuDraft;
  onChange: (patch: Partial<RichMenuDraft>) => void;
  size: RichMenuTemplate['size'];
  image: File | null;
  savedImageUrl: string | null;
  onImageSelect: (file: File) => void;
  /** ตัวเลือกแบบเมนู มีเฉพาะหน้าสร้าง — เมนูที่สร้างแล้วเปลี่ยนแบบไม่ได้ */
  templatePicker?: ReactNode;
  error: string | null;
  busy: RichMenuBusy;
  onSave: (andSync: boolean) => void;
  /** แทนปุ่มบันทึกทั้งสอง เมื่อหน้านั้นบันทึกซ้ำไม่ได้แล้ว */
  replaceActions?: ReactNode;
}

/** ฟอร์มริชเมนูชุดเดียวของหน้าสร้างและหน้าแก้ไข — หน้าเป็นเจ้าของข้อมูลและลำดับการบันทึก */
export function RichMenuForm({
  draft,
  onChange,
  size,
  image,
  savedImageUrl,
  onImageSelect,
  templatePicker,
  error,
  busy,
  onSave,
  replaceActions,
}: RichMenuFormProps) {
  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="min-w-0 space-y-6">
        <BasicsCard draft={draft} onChange={onChange} />
        <AreasCard draft={draft} onChange={onChange} size={size} templatePicker={templatePicker} />
      </div>

      <AdminCard className="min-w-0">
        <AdminCardTitle icon="3">รูปและการแสดงผล</AdminCardTitle>
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-1">
          <MenuImageField
            file={image}
            savedUrl={savedImageUrl}
            areas={draft.areas}
            size={size}
            onSelect={onImageSelect}
          />
          <DisplayModeField draft={draft} onChange={onChange} />
        </div>
        <div className="mt-5 space-y-3">
          {error && <Notice tone="danger">{error}</Notice>}
          {replaceActions ?? <SaveButtons busy={busy} onSave={onSave} />}
        </div>
      </AdminCard>
    </div>
  );
}

type DraftCardProps = Pick<RichMenuFormProps, 'draft' | 'onChange'>;

function BasicsCard({ draft, onChange }: DraftCardProps) {
  return (
    <AdminCard>
      <AdminCardTitle icon="1">ข้อมูลพื้นฐาน</AdminCardTitle>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <Label htmlFor="menu-name">ชื่อเมนู</Label>
          <Input
            id="menu-name"
            value={draft.name}
            onChange={(event) => onChange({ name: event.target.value })}
            placeholder="เช่น เมนูหลัก 2569"
          />
        </div>
        <div>
          <Label htmlFor="menu-bar">ข้อความแถบแชท</Label>
          <Input
            id="menu-bar"
            value={draft.chatBarText}
            onChange={(event) => onChange({ chatBarText: event.target.value })}
            placeholder="เมนูหลัก"
          />
        </div>
      </div>
    </AdminCard>
  );
}

function AreasCard({
  draft,
  onChange,
  size,
  templatePicker,
}: DraftCardProps & Pick<RichMenuFormProps, 'size' | 'templatePicker'>) {
  // § ตัวเลือกใน dropdown อย่างเดียว โหลดไม่สำเร็จก็ยังพิมพ์เองได้ จึงไม่ขึ้นข้อความผิดพลาด
  const aliases = useResource({ load: adminApi.listMenuAliases });
  const intents = useResource({ load: adminApi.listIntents });
  const replyObjects = useResource({ load: adminApi.listReplyObjects });
  const targets = {
    aliases: aliases.data?.items ?? [],
    intents: intents.data?.items ?? [],
    replyObjects: replyObjects.data?.items ?? [],
  };

  function changeAction(index: number, action: RichMenuAreaAction) {
    onChange({ areas: draft.areas.map((area, i) => (i === index ? { ...area, action } : area)) });
  }

  return (
    <AdminCard>
      <AdminCardTitle icon="2">การทำงานของปุ่ม</AdminCardTitle>
      <div className="space-y-4">
        {templatePicker}
        {draft.areas.length === 0 && <p className="text-sm text-muted">เมนูนี้ไม่มีพื้นที่ให้กด</p>}
        <div className="grid gap-4 lg:grid-cols-2">
          {draft.areas.map((area, i) => (
            <AreaEditor
              key={i}
              index={i}
              area={area}
              size={size}
              targets={targets}
              onChange={(action) => changeAction(i, action)}
            />
          ))}
        </div>
      </div>
    </AdminCard>
  );
}

function SaveButtons({ busy, onSave }: Pick<RichMenuFormProps, 'busy' | 'onSave'>) {
  return (
    <div className="flex flex-wrap justify-end gap-3">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onSave(false)}
        disabled={busy !== null}
        className="flex-1 whitespace-nowrap"
      >
        {busy === 'draft' ? 'กำลังบันทึก…' : 'บันทึกฉบับร่าง'}
      </Button>
      <Button
        type="button"
        size="sm"
        onClick={() => onSave(true)}
        disabled={busy !== null}
        className="flex-1 gap-2 whitespace-nowrap"
      >
        {busy === 'sync' && <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />}
        {busy === 'sync' ? 'กำลังซิงค์…' : 'บันทึกและซิงค์'}
      </Button>
    </div>
  );
}
