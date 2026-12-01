import clsx from "clsx";
import { Crown, Lightbulb, Target } from "lucide-react";
import type { ChatMessage } from "@/server/game/chat";
import { TEAM_TEXT_CLASS, isTeamKey } from "../../teamStyles";

type ChatMessageItemProps = {
  message: ChatMessage;
  isMine: boolean;
  // ข้อมูลล่าสุดของคนส่ง (ทีม / host / คนให้คำใบ้) ถ้ายังอยู่ในห้อง
  senderTeam?: string;
  // สีประจำตัวของคนส่ง (โหมด solo) ใช้แทนสีทีม
  senderColorHex?: string;
  isSenderHost: boolean;
  isSenderClueGiver: boolean;
};

const formatTime = (sentAt: number) =>
  new Date(sentAt).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" });

// ข้อความ 1 รายการ: ข้อความระบบอยู่กลาง ตัวเล็กสีจาง / ข้อความของเราชิดขวา / ของคนอื่นชิดซ้าย
const ChatMessageItem = ({ message, isMine, senderTeam, senderColorHex, isSenderHost, isSenderClueGiver }: ChatMessageItemProps) => {
  // คำใบ้ใหม่: การ์ดกลางแชท ตัวใหญ่ ขอบเหลือง ให้เห็นชัดกว่าข้อความระบบอื่น
  if (message.type === "clue") {
    return (
      <li className="flex justify-center px-1 py-1">
        <div className="flex max-w-full flex-col items-center gap-0.5 rounded-2xl border-2 border-mediumYellow bg-mediumYellow/10 px-4 py-2 text-center">
          <span className="flex items-center gap-1 text-xs text-muted">
            <Lightbulb size={14} aria-hidden="true" className="text-mediumYellow" />
            คำใบ้ใหม่จาก{" "}
            <span
              className={clsx("font-semibold", !senderColorHex && (isTeamKey(senderTeam) ? TEAM_TEXT_CLASS[senderTeam] : "text-lightBrown"))}
              style={senderColorHex ? { color: senderColorHex } : undefined}
            >
              {message.name}
            </span>
          </span>
          <span className="break-words font-display text-lg text-lightBrown">{message.clue}</span>
        </div>
      </li>
    );
  }

  if (message.type === "system") {
    return (
      <li className="px-2 py-0.5 text-center text-xs text-muted">
        {message.text}
      </li>
    );
  }

  return (
    <li className={clsx("flex flex-col gap-0.5", isMine ? "items-end" : "items-start")}>
      <div className="flex items-center gap-1 px-1 text-xs">
        <span
          className={clsx(
            "max-w-[160px] truncate font-display font-medium",
            !senderColorHex && (isTeamKey(senderTeam) ? TEAM_TEXT_CLASS[senderTeam] : "text-lightBrown")
          )}
          style={senderColorHex ? { color: senderColorHex } : undefined}
        >
          {isMine ? "คุณ" : message.name}
        </span>
        {isSenderHost && (
          <>
            <Crown size={12} aria-hidden="true" className="text-mediumBrown" />
            <span className="sr-only">(Host)</span>
          </>
        )}
        {isSenderClueGiver && (
          <>
            <Target size={12} aria-hidden="true" className="text-mediumYellow" />
            <span className="sr-only">(คนให้คำใบ้)</span>
          </>
        )}
        <time dateTime={new Date(message.sentAt).toISOString()} className="font-sans text-muted tabular-nums">
          {formatTime(message.sentAt)}
        </time>
      </div>
      <p
        className={clsx(
          "max-w-[85%] whitespace-pre-wrap break-words rounded-2xl border-2 px-3 py-1.5 text-sm",
          isMine
            ? "rounded-tr-md border-clayEdge bg-mediumYellow text-darkBrown"
            : "rounded-tl-md border-clayEdge bg-surfaceDeep text-lightBrown"
        )}
      >
        {message.text}
      </p>
    </li>
  );
};

export default ChatMessageItem;
