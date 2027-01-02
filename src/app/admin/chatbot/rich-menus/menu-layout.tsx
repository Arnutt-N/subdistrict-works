import { cn } from '@/lib/cn';
import { areaStyle, type RichMenuArea, type RichMenuTemplate } from './rich-menu-templates';

interface MenuLayoutProps {
  areas: RichMenuArea[];
  size: RichMenuTemplate['size'];
  className?: string;
}

/** ผังปุ่มของเมนูแบบย่อ เป็นภาพประกอบ ชื่อแบบอยู่ข้าง ๆ เสมอ */
export function MenuLayout({ areas, size, className }: MenuLayoutProps) {
  return (
    <span
      aria-hidden="true"
      className={cn('relative block overflow-hidden rounded border', className)}
      style={{ aspectRatio: `${size.width}/${size.height}` }}
    >
      {areas.map((area, i) => (
        <span
          key={i}
          className="absolute border border-accent-strong/40"
          style={areaStyle(area.bounds, size)}
        />
      ))}
    </span>
  );
}
