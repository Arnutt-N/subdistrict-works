'use client';

import { useState } from 'react';
import { LayoutGrid } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/cn';
import { MenuLayout } from './menu-layout';
import {
  TEMPLATE_GROUP_LABEL,
  templatesByGroup,
  type RichMenuTemplate,
  type RichMenuTemplateGroup,
} from './rich-menu-templates';

const GROUPS: RichMenuTemplateGroup[] = ['Large', 'Compact'];

interface TemplatePickerProps {
  template: RichMenuTemplate;
  onPick: (key: string) => void;
}

/** แบบที่ใช้อยู่ พร้อมปุ่มเปลี่ยน */
export function TemplatePicker({ template, onPick }: TemplatePickerProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-4 rounded-lg bg-surface-sunken/60 p-4">
      <MenuLayout
        areas={template.areas}
        size={template.size}
        className="w-24 flex-none border-border bg-surface-raised"
      />
      <div className="min-w-0 flex-1">
        <p className="font-bold text-ink">{template.label}</p>
        <p className="text-xs text-muted">
          {TEMPLATE_GROUP_LABEL[template.group]} {template.size.width}×{template.size.height} พิกเซล
        </p>
      </div>
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)} className="gap-2">
        <LayoutGrid className="h-4 w-4" aria-hidden="true" />
        เปลี่ยนเทมเพลต
      </Button>
      {open && (
        <TemplateDialog
          currentKey={template.key}
          onClose={() => setOpen(false)}
          onPick={(key) => {
            onPick(key);
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}

interface TemplateDialogProps {
  currentKey: string;
  onClose: () => void;
  onPick: (key: string) => void;
}

function TemplateDialog({ currentKey, onClose, onPick }: TemplateDialogProps) {
  const [pendingKey, setPendingKey] = useState(currentKey);

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>เลือกเทมเพลต</DialogTitle>
          <DialogDescription>เปลี่ยนแบบแล้ว การทำงานของปุ่มที่กรอกไว้จะเริ่มใหม่</DialogDescription>
        </DialogHeader>
        <div className="space-y-6">
          {GROUPS.map((group) => (
            <section key={group} className="space-y-3">
              <h3 className="text-sm font-bold text-ink">{TEMPLATE_GROUP_LABEL[group]}</h3>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {templatesByGroup(group).map((template) => (
                  <TemplateOption
                    key={template.key}
                    template={template}
                    selected={pendingKey === template.key}
                    onSelect={() => setPendingKey(template.key)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
        <DialogFooter>
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            ยกเลิก
          </Button>
          <Button type="button" size="sm" onClick={() => onPick(pendingKey)}>
            ใช้เทมเพลตนี้
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface TemplateOptionProps {
  template: RichMenuTemplate;
  selected: boolean;
  onSelect: () => void;
}

function TemplateOption({ template, selected, onSelect }: TemplateOptionProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className="space-y-2 rounded-md text-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-strong"
    >
      <MenuLayout
        areas={template.areas}
        size={template.size}
        className={cn(
          'w-full border-2 transition-colors',
          selected
            ? 'border-accent-strong bg-accent-sunken'
            : 'border-border bg-surface-sunken hover:border-border-strong',
        )}
      />
      <span className={cn('block text-xs font-semibold', selected ? 'text-accent-strong' : 'text-muted')}>
        {template.label}
      </span>
    </button>
  );
}
