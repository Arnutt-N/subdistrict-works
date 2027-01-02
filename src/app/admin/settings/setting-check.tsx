interface SettingCheckProps {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** ตัวเลือกเปิด/ปิดหนึ่งข้อในหน้าตั้งค่า พร้อมคำอธิบายผลของมัน */
export function SettingCheck({ label, hint, checked, onChange }: SettingCheckProps) {
  return (
    <label className="flex min-h-touch items-center gap-3">
      <input
        type="checkbox"
        aria-label={label}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-5 w-5 flex-none rounded border-border accent-accent"
      />
      <span className="text-sm">
        <span className="font-medium text-ink">{label}</span>
        {hint && <span className="block text-muted">{hint}</span>}
      </span>
    </label>
  );
}
