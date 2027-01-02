'use client';

import Link from 'next/link';
import { Input, Label } from '@/components/ui/field';
import { SelectField } from '@/components/ui/select';
import { areaPosition, type RichMenuArea, type RichMenuAreaAction, type RichMenuTemplate } from './rich-menu-templates';

const ACTION_TYPE_OPTIONS: { value: RichMenuAreaAction['type']; label: string }[] = [
  { value: 'uri', label: 'เปิดลิงก์' },
  { value: 'message', label: 'ส่งข้อความ' },
  { value: 'richmenuswitch', label: 'สลับเมนู' },
];

/** ปลายทางที่มีในระบบ ให้เลือกแทนการพิมพ์เอง */
export interface AreaTargets {
  aliases: { aliasId: string }[];
  intents: { name: string }[];
  replyObjects: { objectId: string; name: string | null }[];
}

interface AreaEditorProps {
  index: number;
  area: RichMenuArea;
  size: RichMenuTemplate['size'];
  targets: AreaTargets;
  onChange: (action: RichMenuAreaAction) => void;
}

/** กำหนดว่าแตะพื้นที่หนึ่งบนเมนูแล้วเกิดอะไร */
export function AreaEditor({ index, area, size, targets, onChange }: AreaEditorProps) {
  const { action } = area;
  const number = index + 1;

  return (
    <div className="space-y-3 rounded-lg border border-border bg-surface-sunken/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
          <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-accent-sunken text-xs font-bold text-accent-strong">
            {number}
          </span>
          {areaPosition(area.bounds, size)}
        </h3>
        <SelectField
          ariaLabel={`ประเภทการทำงานพื้นที่ ${number}`}
          value={action.type}
          onValueChange={(next) =>
            onChange({ type: next as RichMenuAreaAction['type'], uri: '', text: '', richMenuAliasId: '' })
          }
          options={ACTION_TYPE_OPTIONS}
          className="w-36 flex-none"
        />
      </div>

      {action.type === 'uri' && (
        <div>
          <Label htmlFor={`area-uri-${index}`}>ลิงก์เว็บไซต์</Label>
          <Input
            id={`area-uri-${index}`}
            value={action.uri ?? ''}
            onChange={(event) => onChange({ ...action, uri: event.target.value })}
            placeholder="https://"
          />
        </div>
      )}
      {action.type === 'message' && (
        <MessageFields index={index} action={action} targets={targets} onChange={onChange} />
      )}
      {action.type === 'richmenuswitch' && (
        <SwitchFields index={index} action={action} aliases={targets.aliases} onChange={onChange} />
      )}
    </div>
  );
}

interface ActionFieldsProps {
  index: number;
  action: RichMenuAreaAction;
  onChange: (action: RichMenuAreaAction) => void;
}

function MessageFields({ index, action, targets, onChange }: ActionFieldsProps & { targets: AreaTargets }) {
  return (
    <>
      <div>
        <Label htmlFor={`area-text-${index}`}>ข้อความที่จะส่ง</Label>
        <Input
          id={`area-text-${index}`}
          value={action.text ?? ''}
          onChange={(event) => onChange({ ...action, text: event.target.value })}
        />
      </div>
      <div>
        <Label htmlFor={`area-reply-${index}`}>หรือเลือกคำตอบที่มีอยู่</Label>
        {/* § value เป็นข้อความที่จะส่งตรง ๆ เลือกแล้วช่องด้านบนเปลี่ยนตาม ตัวเลือกนี้จึงว่างเสมอ */}
        <SelectField
          id={`area-reply-${index}`}
          ariaLabel={`เลือกคำตอบที่มีอยู่ พื้นที่ ${index + 1}`}
          value=""
          onValueChange={(text) => text && onChange({ ...action, text })}
          options={[{ value: '', label: '-- เลือกคำตอบ --' }]}
          groups={[
            {
              label: 'คำตอบอัตโนมัติ',
              options: targets.intents.map(({ name }) => ({ value: name, label: name })),
            },
            {
              label: 'รูปแบบคำตอบ',
              options: targets.replyObjects.map(({ objectId, name }) => ({
                value: `get_obj:${objectId}`,
                label: name ?? objectId,
              })),
            },
          ]}
        />
      </div>
    </>
  );
}

function SwitchFields({ index, action, aliases, onChange }: ActionFieldsProps & { aliases: AreaTargets['aliases'] }) {
  return (
    <div>
      <Label htmlFor={`area-alias-${index}`}>สลับไปที่เมนู (นามแฝง)</Label>
      {aliases.length === 0 ? (
        <p className="text-xs text-warning-ink">
          ยังไม่มีนามแฝง{' '}
          <Link href="/admin/chatbot/rich-menus/aliases" className="font-bold underline">
            สร้างนามแฝงก่อน
          </Link>
        </p>
      ) : (
        <SelectField
          id={`area-alias-${index}`}
          ariaLabel={`นามแฝงปลายทางพื้นที่ ${index + 1}`}
          value={action.richMenuAliasId ?? ''}
          onValueChange={(richMenuAliasId) => onChange({ ...action, richMenuAliasId })}
          options={[
            { value: '', label: '-- เลือกนามแฝง --' },
            ...aliases.map(({ aliasId }) => ({ value: aliasId, label: aliasId })),
          ]}
        />
      )}
    </div>
  );
}
