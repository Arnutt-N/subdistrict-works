'use client';

import { useState } from 'react';
import { Bot, Save } from 'lucide-react';
import { adminApi, type SettingsData } from '@/app/admin/_lib/admin-api';
import type { UseResourceResult } from '@/app/admin/_lib/use-resource';
import { AdminCard, AdminCardTitle } from '@/components/admin/admin-card';
import { FeedbackNotice } from '@/components/admin/notice';
import { Button } from '@/components/ui/button';
import { Input, Label, Textarea } from '@/components/ui/field';
import { cn } from '@/lib/cn';
import { BUSINESS_DAY_LABELS } from '@/lib/line/business-hours';
import { SettingCheck } from './setting-check';

type BusinessHours = SettingsData['business_hours'];

interface BotSettingsCardProps {
  settings: UseResourceResult<SettingsData>;
  data: SettingsData;
}

function parseKeywords(text: string): string[] {
  return text.split(',').map((keyword) => keyword.trim()).filter(Boolean);
}

/** พฤติกรรมบอทกับเวลาทำการ — อยู่การ์ดเดียวกันเพราะบันทึกด้วยปุ่มเดียวกัน */
export function BotSettingsCard({ settings, data }: BotSettingsCardProps) {
  const [saving, setSaving] = useState(false);
  // § keywordsText = null แปลว่ายังไม่เคยพิมพ์ → derive ค่าจาก server แทนที่จะ
  //   useEffect setState (rule set-state-in-effect จับการ setState ใน effect)
  const [keywordsText, setKeywordsText] = useState<string | null>(null);
  const keywords = keywordsText ?? data.handoff_keywords.join(', ');

  function change(patch: Partial<SettingsData>) {
    settings.setData((prev) => (prev ? { ...prev, ...patch } : prev));
  }

  async function handleSave() {
    setSaving(true);
    settings.clearFeedback();
    const { line: _line, ...input } = data;
    await settings.mutate(
      () => adminApi.saveSettings({ ...input, handoff_keywords: parseKeywords(keywords) }),
      'บันทึกตั้งค่าบอทแล้ว',
      { reload: false }, // คงค่าที่ผู้ใช้แก้ค้างไว้ในหน้า — ไม่ดึงทับจาก server
    );
    setSaving(false);
  }

  return (
    <AdminCard className="min-w-0">
      <AdminCardTitle icon={<Bot className="h-4 w-4" aria-hidden="true" />}>บอทตอบแชท</AdminCardTitle>
      <div className="space-y-5">
        <div className="space-y-2">
          <SettingCheck
            label="เปิดใช้งานบอทตอบอัตโนมัติ"
            hint="ปิดไว้ ทุกข้อความจะเข้าคิวเจ้าหน้าที่"
            checked={data.bot_enabled}
            onChange={(bot_enabled) => change({ bot_enabled })}
          />
          <SettingCheck
            label="ให้บอทตอบตามหมวดเจตนา"
            hint="ใช้คำตอบที่ตั้งไว้ในหน้าตอบอัตโนมัติ"
            checked={data.bot_engine_v2}
            onChange={(bot_engine_v2) => change({ bot_engine_v2 })}
          />
          <SettingCheck
            label="แจ้งเตือนทาง LINE"
            hint="ส่งข้อความหาประชาชนอัตโนมัติเมื่อเรื่องหรือคิวมีความคืบหน้า"
            checked={data.line_notify_enabled}
            onChange={(line_notify_enabled) => change({ line_notify_enabled })}
          />
        </div>

        <div>
          <Label htmlFor="welcome-msg">ข้อความต้อนรับเมื่อเพิ่มเพื่อน</Label>
          <Textarea
            id="welcome-msg"
            rows={5}
            value={data.welcome_message}
            onChange={(event) => change({ welcome_message: event.target.value })}
          />
        </div>

        <div>
          <Label htmlFor="handoff-kw">คำที่ส่งต่อให้เจ้าหน้าที่ (คั่นด้วยจุลภาค ,)</Label>
          <Input
            id="handoff-kw"
            value={keywords}
            onChange={(event) => setKeywordsText(event.target.value)}
            placeholder="ติดต่อเจ้าหน้าที่, เจ้าหน้าที่, คุยกับคน"
          />
        </div>

        <BusinessHoursFields
          hours={data.business_hours}
          onChange={(business_hours) => change({ business_hours })}
        />

        <FeedbackNotice feedback={settings.feedback} />
        <div className="flex justify-end">
          <Button onClick={handleSave} disabled={saving} size="sm" className="gap-2">
            <Save className="h-4 w-4" aria-hidden="true" />
            {saving ? 'กำลังบันทึก…' : 'บันทึกตั้งค่าบอท'}
          </Button>
        </div>
      </div>
    </AdminCard>
  );
}

interface BusinessHoursFieldsProps {
  hours: BusinessHours;
  onChange: (hours: BusinessHours) => void;
}

function BusinessHoursFields({ hours, onChange }: BusinessHoursFieldsProps) {
  function toggleDay(day: number) {
    const days = hours.days.includes(day)
      ? hours.days.filter((d) => d !== day)
      : [...hours.days, day].sort();
    onChange({ ...hours, days });
  }

  return (
    <fieldset className="min-w-0 border-t border-border pt-5">
      <legend className="float-left w-full text-sm font-bold text-ink">เวลาทำการ</legend>
      <p className="clear-both text-sm text-muted">
        นอกเวลาทำการบอทยังตอบคำถามและติดตามเรื่องได้ แต่ไม่ส่งต่อให้เจ้าหน้าที่
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {BUSINESS_DAY_LABELS.map((label, day) => {
          const open = hours.days.includes(day);
          return (
            <button
              key={label}
              type="button"
              onClick={() => toggleDay(day)}
              aria-pressed={open}
              className={cn(
                'min-h-touch min-w-touch rounded-lg border px-3 text-sm font-medium transition-colors',
                open
                  ? 'border-accent bg-accent/10 text-accent-strong'
                  : 'border-border text-muted hover:border-accent/50',
              )}
            >
              {label}
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <div className="min-w-36 max-w-40 flex-1">
          <Label htmlFor="hours-start">เปิด</Label>
          <Input
            id="hours-start"
            type="time"
            value={hours.start}
            onChange={(event) => onChange({ ...hours, start: event.target.value })}
          />
        </div>
        <div className="min-w-36 max-w-40 flex-1">
          <Label htmlFor="hours-end">ปิด</Label>
          <Input
            id="hours-end"
            type="time"
            value={hours.end}
            onChange={(event) => onChange({ ...hours, end: event.target.value })}
          />
        </div>
      </div>
    </fieldset>
  );
}
