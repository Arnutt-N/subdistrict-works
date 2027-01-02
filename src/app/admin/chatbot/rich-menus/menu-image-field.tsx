'use client';

import { useEffect, useMemo } from 'react';
import { Upload } from 'lucide-react';
import { areaStyle, type RichMenuArea, type RichMenuTemplate } from './rich-menu-templates';

interface MenuImageFieldProps {
  file: File | null;
  /** รูปที่อยู่บน LINE แล้ว ใช้เมื่อยังไม่ได้เลือกไฟล์ใหม่ */
  savedUrl: string | null;
  areas: RichMenuArea[];
  size: RichMenuTemplate['size'];
  onSelect: (file: File) => void;
}

/** รูปเมนู พร้อมหมายเลขพื้นที่ทับไว้ให้เทียบกับรายการปุ่ม */
export function MenuImageField({ file, savedUrl, areas, size, onSelect }: MenuImageFieldProps) {
  const fileUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(
    () => () => {
      if (fileUrl) URL.revokeObjectURL(fileUrl);
    },
    [fileUrl],
  );
  const imageUrl = fileUrl ?? savedUrl;

  return (
    <div className="space-y-2">
      <label
        className="relative block cursor-pointer overflow-hidden rounded-lg border-2 border-dashed border-border bg-surface-sunken transition-colors focus-within:border-accent-strong hover:border-accent-strong/50"
        style={{ aspectRatio: `${size.width}/${size.height}` }}
      >
        {/* § sr-only ไม่ใช่ hidden — ซ่อนด้วย display:none แล้วกด Tab ไม่ถึง เลือกรูปด้วยคีย์บอร์ดไม่ได้ */}
        <input
          type="file"
          accept="image/png,image/jpeg"
          aria-label="เลือกรูปเมนู"
          className="sr-only"
          onChange={(event) => {
            const selected = event.target.files?.[0];
            if (selected) onSelect(selected);
          }}
        />
        {imageUrl ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageUrl} alt="ตัวอย่างรูปเมนู" className="h-full w-full object-cover" />
            {areas.map((area, i) => (
              <span
                key={i}
                aria-hidden="true"
                className="absolute flex items-center justify-center border border-white/80 bg-black/20 text-2xl font-bold text-white"
                style={areaStyle(area.bounds, size)}
              >
                {i + 1}
              </span>
            ))}
          </>
        ) : (
          <span className="flex h-full flex-col items-center justify-center gap-1 text-muted">
            <Upload className="h-6 w-6 text-accent-strong" aria-hidden="true" />
            <span className="text-sm font-semibold">เลือกรูปเมนู</span>
          </span>
        )}
      </label>
      <p className="text-xs text-muted">
        รูป JPEG หรือ PNG ขนาด {size.width}×{size.height} พิกเซล เกิน 1 MB ระบบย่อให้
      </p>
      {file && (
        <p className="text-xs font-medium text-warning-ink">รูปจะขึ้น LINE เมื่อกด &quot;บันทึกและซิงค์&quot;</p>
      )}
    </div>
  );
}
