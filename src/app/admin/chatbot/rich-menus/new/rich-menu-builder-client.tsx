'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { adminApi } from '@/app/admin/_lib/admin-api';
import { PageHeader } from '@/components/admin/page-header';
import { Button } from '@/components/ui/button';
import { pushMenuToLine } from '../push-menu-to-line';
import { draftPayload, newDraft, validateDraft, type RichMenuDraft } from '../rich-menu-draft';
import { RichMenuForm, type RichMenuBusy } from '../rich-menu-form';
import { RICH_MENU_TEMPLATES, templateByKey } from '../rich-menu-templates';
import { TemplatePicker } from '../template-picker';

const LIST_HREF = '/admin/chatbot/rich-menus';
const DEFAULT_TEMPLATE = RICH_MENU_TEMPLATES[0]!;

export function RichMenuBuilderClient() {
  const router = useRouter();
  const [templateKey, setTemplateKey] = useState(DEFAULT_TEMPLATE.key);
  const [draft, setDraft] = useState<RichMenuDraft>(() => newDraft(DEFAULT_TEMPLATE.areas));
  const [image, setImage] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<RichMenuBusy>(null);
  // § สร้างแล้วแต่ขั้นถัดไปพลาด → ให้ไปทำต่อที่หน้าแก้ไข กดบันทึกซ้ำที่นี่จะได้เมนูซ้ำอีกอัน
  const [createdId, setCreatedId] = useState<string | null>(null);

  const template = templateByKey(templateKey);

  function change(patch: Partial<RichMenuDraft>) {
    setDraft((prev) => ({ ...prev, ...patch }));
  }

  function pickTemplate(key: string) {
    setTemplateKey(key);
    change({ areas: templateByKey(key).areas });
    setError(null);
  }

  async function createMenu(andSync: boolean): Promise<string | null> {
    const { areas, ...labels } = draftPayload(draft);
    const { displayMode, displayStartAt, displayEndAt } = draft;
    const created = await adminApi.createRichMenu({
      ...labels,
      displayMode,
      ...(displayMode === 'SCHEDULED' && displayStartAt && displayEndAt ? { displayStartAt, displayEndAt } : {}),
      config: { ...labels, size: template.size, selected: displayMode === 'ALWAYS', areas },
    });
    if (!created.ok) return created.error;
    const { id } = created.data;
    if (!id) return 'สร้างเมนูแล้วแต่ระบบไม่ส่งรหัสกลับมา ตรวจสอบที่หน้ารายการ';
    if (!andSync) return null;

    const problem = await pushMenuToLine(id, { image, publish: displayMode === 'ALWAYS' });
    if (!problem) return null;
    setCreatedId(id);
    return `สร้างเมนูแล้ว แต่${problem}`;
  }

  async function handleSave(andSync: boolean) {
    const invalid = validateDraft(draft) ?? (andSync && !image ? 'กรุณาเลือกรูปเมนูก่อนบันทึกและซิงค์' : null);
    if (invalid) {
      setError(invalid);
      return;
    }
    setBusy(andSync ? 'sync' : 'draft');
    setError(null);
    const problem = await createMenu(andSync);
    setBusy(null);
    setError(problem);
    if (!problem) router.push(LIST_HREF);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        subtitle="เลือกแบบ ใส่รูป และกำหนดการทำงานของแต่ละปุ่ม"
        back={{ href: LIST_HREF, label: 'กลับไปหน้าริชเมนู' }}
      />
      <RichMenuForm
        draft={draft}
        onChange={change}
        size={template.size}
        image={image}
        savedImageUrl={null}
        onImageSelect={setImage}
        templatePicker={<TemplatePicker template={template} onPick={pickTemplate} />}
        error={error}
        busy={busy}
        onSave={handleSave}
        replaceActions={
          createdId && (
            <Button asChild size="sm" className="w-full">
              <Link href={`${LIST_HREF}/${createdId}/edit`}>ไปแก้ไขเมนูที่สร้างไว้</Link>
            </Button>
          )
        }
      />
    </div>
  );
}
