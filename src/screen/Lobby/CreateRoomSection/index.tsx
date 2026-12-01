import { useState } from "react";
import clsx from "clsx";
import { Sparkles, User, Users } from "lucide-react";
import Button from "@/component/Button";
import Card from "@/component/Card";
import { GameMode, MAX_SOLO_PLAYERS, MIN_SOLO_PLAYERS } from "@/server/game/gameMode";

type CreateRoomSectionProps = {
  onCreateRoom: (mode: GameMode) => void;
};

const MODE_OPTIONS: { mode: GameMode; title: string; description: string; icon: React.ReactNode }[] = [
  {
    mode: "team",
    title: "เล่นเป็นทีม",
    description: "แบ่ง 2 ทีม ทีมที่ได้ตาช่วยกันหมุนเข็มเดียว อีกทีมแทงว่าเป้าอยู่ซ้ายหรือขวา",
    icon: <Users size={20} aria-hidden="true" />,
  },
  {
    mode: "solo",
    title: "เล่นเดี่ยว",
    description: `ทุกคนแข่งกันเอง ${MIN_SOLO_PLAYERS}-${MAX_SOLO_PLAYERS} คน ต่างคนต่างวางเข็ม ได้สีประจำตัว เปิดดูพร้อมกัน (2 คน = ช่วยกันทาย 6 รอบ)`,
    icon: <User size={20} aria-hidden="true" />,
  },
];

// สร้างห้องใหม่: เลือกโหมดเล่น (เปลี่ยนภายหลังไม่ได้) ไม่ต้องตั้งชื่อห้อง server จะสุ่มรหัส 4 ตัวให้
const CreateRoomSection = ({ onCreateRoom }: CreateRoomSectionProps) => {
  const [mode, setMode] = useState<GameMode>("team");
  const selectedOption = MODE_OPTIONS.find((option) => option.mode === mode);

  return (
    <Card
      title="สร้างห้องใหม่"
      description="ระบบจะสุ่มรหัสห้อง 4 ตัวให้ แล้วชวนเพื่อนเข้ามาด้วยรหัสหรือลิงก์ห้อง"
      icon={<Sparkles size={22} />}
    >
      <div role="radiogroup" aria-label="โหมดการเล่น" className="mb-3 grid grid-cols-2 gap-3">
        {MODE_OPTIONS.map((option) => {
          const isSelected = option.mode === mode;
          return (
            <button
              key={option.mode}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => setMode(option.mode)}
              className={clsx(
                "flex min-h-[56px] cursor-pointer items-center justify-center gap-2 rounded-2xl border-[3px] px-3 py-2 font-display text-base transition-colors duration-150",
                "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mediumYellow/60",
                isSelected
                  ? "border-mediumYellow bg-mediumYellow/15 text-lightBrown"
                  : "border-clayEdge bg-surfaceDeep text-muted hover:bg-[#4a3529]"
              )}
            >
              {option.icon}
              {option.title}
            </button>
          );
        })}
      </div>
      <p className="mb-4 min-h-[2.5rem] text-sm text-muted">{selectedOption?.description}</p>

      <Button size="lg" fullWidth onClick={() => onCreateRoom(mode)}>
        สร้างห้อง{mode === "solo" ? " (เล่นเดี่ยว)" : ""}
      </Button>
    </Card>
  );
};

export default CreateRoomSection;
