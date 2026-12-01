// โหมดการเล่นของห้อง (เลือกตอนสร้างห้อง เปลี่ยนไม่ได้ภายหลัง)
// team = แข่งเป็นทีม (เข็มเดียวร่วมกัน) / solo = ทุกคนแข่งกันเอง (เข็มคนละอัน)
export type GameMode = "team" | "solo";

export const DEFAULT_GAME_MODE: GameMode = "team";

export const isGameMode = (value: unknown): value is GameMode => value === "team" || value === "solo";

// โหมด solo: ต้องมีคนให้คำใบ้ 1 คน + คนทายอย่างน้อย 2 คน
export const MIN_SOLO_PLAYERS = 3;
// จำกัดตามจำนวนสีที่ยังแยกกันชัด (ดู playerColors.ts)
export const MAX_SOLO_PLAYERS = 8;
