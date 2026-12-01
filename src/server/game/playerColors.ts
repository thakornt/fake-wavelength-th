// สีประจำตัวผู้เล่น (โหมด solo) ใช้ร่วมกันทั้ง server (แจกสี) และ client (วาดเข็ม/ชื่อ)
//
// เรียงลำดับไว้ล่วงหน้าให้ "คนน้อยยิ่งต้องแยกชัด": 3 คนแรกเป็นแดง/เขียว/น้ำเงิน (ห่างกัน ~120 องศาบนวงสี)
// คนที่ 4-8 ค่อยแทรกสีที่เหลือ ไม่ใช่ส้ม แดง ชมพู ที่แยกยาก
// เข็มทุกอันมีขอบเข้มและตัวอักษรชื่อที่ปลายเข็มด้วย ไม่พึ่งสีอย่างเดียว (ตาบอดสี / สีกลืนกับโซนคะแนน)
export type PlayerColor = {
  name: string;
  hex: string;
};

export const PLAYER_COLORS: PlayerColor[] = [
  { name: "แดง", hex: "#ff5a5f" },
  { name: "เขียว", hex: "#39d98a" },
  { name: "น้ำเงิน", hex: "#4da6ff" },
  { name: "เหลือง", hex: "#ffd23f" },
  { name: "ม่วง", hex: "#b388ff" },
  { name: "ฟ้าเขียว", hex: "#2fd9d9" },
  { name: "ส้ม", hex: "#ff9f43" },
  { name: "ชมพู", hex: "#ff7eb6" },
];

// ช่องสีที่ว่างช่องแรก (คนเข้าก่อนได้สีต้น ๆ คนออกแล้วสีว่างให้คนใหม่) ถ้าสีหมดคืน null
// คนที่อยู่ในห้องแล้วไม่ถูกเปลี่ยนสีเมื่อมีคนเข้า/ออก (แจกครั้งเดียวตอนเข้าห้อง)
export const pickFreeColorIndex = (usedColorIndexes: (number | undefined)[]): number | null => {
  const used = new Set(usedColorIndexes);
  for (let index = 0; index < PLAYER_COLORS.length; index++) {
    if (!used.has(index)) return index;
  }
  return null;
};

export const getPlayerColor = (colorIndex?: number | null): PlayerColor | null =>
  colorIndex === undefined || colorIndex === null ? null : (PLAYER_COLORS[colorIndex] ?? null);
