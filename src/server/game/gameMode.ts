// โหมดการเล่นของห้อง (เลือกตอนสร้างห้อง เปลี่ยนไม่ได้ภายหลัง)
// team = แข่งเป็นทีม (เข็มเดียวร่วมกัน) / solo = ทุกคนแข่งกันเอง (เข็มคนละอัน)
export type GameMode = "team" | "solo";

export const DEFAULT_GAME_MODE: GameMode = "team";

export const isGameMode = (value: unknown): value is GameMode => value === "team" || value === "solo";

// โหมด solo: ต้องมีคนให้คำใบ้ 1 คน + คนทายอย่างน้อย 1 คน
// เล่น 2 คนได้ แต่คนให้คำใบ้ได้ค่าเฉลี่ยของคนทาย (= คะแนนของคนทายคนเดียว) คะแนนของทั้งคู่จึงเท่ากันทุกรอบและเสมอทุกเกม
// กลายเป็นโหมดช่วยกันทาย (ดู soloScoring.ts) ส่วนแข่งกันจริงจังเริ่มที่ 3 คนขึ้นไป
export const MIN_SOLO_PLAYERS = 2;
// จำนวนรอบที่แต่ละคนได้เป็นคนให้คำใบ้ก่อนจบเกม: 2 คนเล่น 3 รอบต่อคน (รวม 6 รอบ) เพราะ 2 รอบสั้นเกินไป
// 3 คนขึ้นไปเล่นรอบเดียวเหมือนเดิม กติกาคิดคะแนนไม่เปลี่ยน
export const SOLO_LAPS_FOR_TWO_PLAYERS = 3;
export const getSoloLapCount = (playerCount: number) => (playerCount <= 2 ? SOLO_LAPS_FOR_TWO_PLAYERS : 1);
// จำกัดตามจำนวนสีที่ยังแยกกันชัด (ดู playerColors.ts)
export const MAX_SOLO_PLAYERS = 8;
