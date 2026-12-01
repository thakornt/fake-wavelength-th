import { getPlayerColor } from "@/server/game/playerColors";

// สีที่ใช้เมื่อผู้เล่นยังไม่มีสีประจำตัว (เช่นโหมดทีม)
const FALLBACK_PLAYER_COLOR_HEX = "#d9c3a5";

export const getPlayerColorHex = (colorIndex?: number | null) => getPlayerColor(colorIndex)?.hex ?? FALLBACK_PLAYER_COLOR_HEX;

export const getPlayerColorName = (colorIndex?: number | null) => getPlayerColor(colorIndex)?.name ?? "";

// คะแนนโหมด solo: คนให้คำใบ้ได้ค่าเฉลี่ย จึงอาจเป็นทศนิยม (3.5) แสดงทศนิยมเฉพาะที่ไม่ลงตัว
export const formatSoloScore = (score: number) => (Number.isInteger(score) ? String(score) : score.toFixed(1));
