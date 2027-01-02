interface PublicCheckboxProps {
  /** id ของช่องนี้ คำอธิบายใช้ `<id>-hint` */
  id: string;
  label: string;
  /** ชื่อเต็มสำหรับโปรแกรมอ่านจอ ใช้เมื่อ label สั้นกว่าความหมายจริง */
  ariaLabel?: string;
  hint: string;
  defaultChecked?: boolean;
}

/** ช่องเลือกว่าข้อความจะขึ้นหน้าติดตามเรื่องของประชาชนหรือไม่ พร้อมคำเตือนใต้ช่อง */
export function PublicCheckbox({ id, label, ariaLabel, hint, defaultChecked }: PublicCheckboxProps) {
  return (
    <>
      <label htmlFor={id} className="flex items-center gap-2 text-sm">
        <input
          id={id}
          type="checkbox"
          name="isPublic"
          value="true"
          defaultChecked={defaultChecked}
          aria-label={ariaLabel ?? label}
          aria-describedby={`${id}-hint`}
          className="h-4 w-4 rounded border-border-strong accent-accent-strong"
        />
        <span>{label}</span>
      </label>
      <p id={`${id}-hint`} className="-mt-1 text-xs text-muted">
        {hint}
      </p>
    </>
  );
}
