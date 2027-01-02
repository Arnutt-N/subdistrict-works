'use client';

import { cn } from '@/lib/cn';
import { RICH_MENU_DISPLAY_MODES, type RichMenuDisplayMode } from '@/lib/contracts';
import type { RichMenuDraft } from './rich-menu-draft';
import { DISPLAY_MODE_LABEL } from './rich-menu-state';
import { ThaiDateTimeField } from './thai-datetime-field';

const DISPLAY_MODE_HINT: Record<RichMenuDisplayMode, string> = {
  ALWAYS: 'บันทึกและซิงค์แล้ว เป็นเมนูหลักทันที',
  SCHEDULED: 'แสดงและซ่อนเองตามช่วงเวลาที่กำหนด',
  MANUAL: 'ซิงค์ไว้แต่ไม่ตั้งเป็นเมนูหลัก ใช้กับนามแฝงหรือผูกรายคน',
};

interface DisplayModeFieldProps {
  draft: RichMenuDraft;
  onChange: (patch: Partial<RichMenuDraft>) => void;
}

export function DisplayModeField({ draft, onChange }: DisplayModeFieldProps) {
  return (
    <fieldset className="min-w-0 space-y-2">
      <legend className="mb-2 text-sm font-semibold text-ink">การแสดงผล</legend>
      {RICH_MENU_DISPLAY_MODES.map((mode) => (
        <div
          key={mode}
          className={cn(
            'rounded-lg border p-3 transition-colors',
            draft.displayMode === mode
              ? 'border-accent-strong/40 bg-accent-sunken/60'
              : 'border-border hover:border-border-strong',
          )}
        >
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="radio"
              name="display-mode"
              className="mt-1 accent-accent"
              aria-label={DISPLAY_MODE_LABEL[mode]}
              checked={draft.displayMode === mode}
              onChange={() => onChange({ displayMode: mode })}
            />
            <span>
              <span className="block text-sm font-semibold text-ink">{DISPLAY_MODE_LABEL[mode]}</span>
              <span className="block text-xs text-muted">{DISPLAY_MODE_HINT[mode]}</span>
            </span>
          </label>
          {/* § อยู่นอก <label> ไม่งั้นแตะช่องวันเวลาเท่ากับแตะตัวเลือก */}
          {mode === 'SCHEDULED' && draft.displayMode === 'SCHEDULED' && (
            <div className="mt-3 space-y-3">
              <ThaiDateTimeField
                label="เริ่มแสดง"
                value={draft.displayStartAt}
                onChange={(displayStartAt) => onChange({ displayStartAt })}
              />
              <ThaiDateTimeField
                label="ซ่อนเมื่อถึง"
                value={draft.displayEndAt}
                onChange={(displayEndAt) => onChange({ displayEndAt })}
              />
            </div>
          )}
        </div>
      ))}
    </fieldset>
  );
}
