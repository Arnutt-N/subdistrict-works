'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { adminApi } from '@/app/admin/_lib/admin-api';
import { PageHeader } from '@/components/admin/page-header';
import { Notice } from '@/components/admin/notice';
import {
  EMPTY_REPLY_OBJECT_FORM,
  ReplyObjectForm,
  type ReplyObjectFormData,
} from '../_components/reply-object-form';

const LIST_HREF = '/admin/chatbot/reply-objects';

export function NewReplyObjectClient() {
  const router = useRouter();
  const back = () => router.push(LIST_HREF);
  const [serverError, setServerError] = useState<string | null>(null);

  async function handleSave(form: ReplyObjectFormData): Promise<boolean> {
    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(form.payload);
    } catch {
      setServerError('รูปแบบ JSON ไม่ถูกต้อง');
      return false;
    }
    const res = await adminApi.createReplyObject({
      objectId: form.objectId.trim(),
      name: form.name.trim(),
      category: form.category.trim() || undefined,
      objectType: form.objectType,
      payload,
      ...(form.altText ? { altText: form.altText } : {}),
      isActive: true,
    });
    if (!res.ok) {
      setServerError(res.error);
      return false;
    }
    router.push(`/admin/chatbot/reply-objects?created=${encodeURIComponent(form.objectId.trim())}`);
    return true;
  }

  return (
    <div className="space-y-6">
      <PageHeader subtitle="สร้างข้อความเก็บไว้เรียกใช้ซ้ำ" back={{ href: LIST_HREF }} />
      {serverError && <Notice tone="danger">{serverError}</Notice>}
      <div className="rounded-2xl border border-border/50 bg-surface p-6">
        <ReplyObjectForm
          initial={EMPTY_REPLY_OBJECT_FORM}
          lockObjectId={false}
          submitLabel="สร้างรูปแบบคำตอบ"
          onSave={handleSave}
          onCancel={back}
        />
      </div>
    </div>
  );
}
