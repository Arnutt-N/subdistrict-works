'use client';

import { startTransition, useActionState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import type { CaseActionState } from '@/app/admin/actions/cases';

type CaseAction = (prevState: CaseActionState, formData: FormData) => Promise<CaseActionState>;

interface CaseForm {
  state: CaseActionState;
  pending: boolean;
  handleSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

/**
 * ฟอร์มหนึ่งใบในหน้ารายละเอียดเรื่อง — แต่ละใบมีสถานะของตัวเอง บันทึกใบหนึ่งไม่ล้างร่างของใบอื่น
 *
 * § ส่งผ่าน onSubmit ไม่ใช่ <form action> เพราะ React ล้างช่องกรอกให้เองทุกครั้งที่ action จบ
 * แม้ server จะปฏิเสธ ข้อความที่พิมพ์ไว้ยาว ๆ จึงหายทั้งที่ยังไม่ได้บันทึก
 * ที่นี่ล้างเฉพาะเมื่อสำเร็จ ผ่าน onSaved
 */
export function useCaseForm(action: CaseAction, onSaved: () => void): CaseForm {
  const router = useRouter();
  const [state, dispatch, pending] = useActionState<CaseActionState, FormData>(
    async (prevState, formData) => {
      const result = await action(prevState, formData);
      if (result.success) {
        // § ดึงข้อมูลใหม่โดยไม่ remount — ฟอร์มอื่นคงค่าที่พิมพ์ไว้
        startTransition(() => {
          onSaved();
          router.refresh();
        });
      }
      return result;
    },
    { error: null },
  );

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => dispatch(formData));
  }

  return { state, pending, handleSubmit };
}
