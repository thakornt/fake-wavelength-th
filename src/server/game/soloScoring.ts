import { getZoneScore } from "../constant/scoreZones";
import { getSoloLapCount } from "./gameMode";

// กฎโหมด solo (ทุกคนแข่งกันเอง)
// 1. รอบหนึ่งมีคนให้คำใบ้ 1 คน ที่เหลือเป็นคนทาย แต่ละคนวางเข็มของตัวเอง (คนอื่นไม่เห็นจนกว่าจะเปิดหน้าปัด)
// 2. คนทายได้คะแนนตามโซนที่เข็มตกเหมือนโหมดทีม (4 / 3 / 2 / 0) ไม่มีการแทงซ้าย/ขวา และไม่มี catch-up
// 3. คนให้คำใบ้ได้ค่าเฉลี่ยของคะแนนคนทาย (ไม่งั้นไม่มีใครอยากเป็นคนให้คำใบ้)
// 4. คนให้คำใบ้หมุนเวียนจนทุกคนได้เป็นครบจำนวนรอบ (3 คนขึ้นไป 1 ครั้ง / 2 คน 3 ครั้ง ดู gameMode.ts) แล้วจบเกม คนที่คะแนนรวมสูงสุดชนะ (เสมอ = ชนะร่วม)

export type SoloGuess = {
  userId: string;
  dialRotation: number;
};

export type SoloGuessResult = SoloGuess & {
  points: number;
};

export type SoloScores = Record<string, number>;

export type SoloRoundResult = {
  clueGiverId: string;
  markerRotation: number;
  // เรียงคะแนนมากไปน้อย (คะแนนเท่ากันเรียงตามลำดับเดิม)
  guesses: SoloGuessResult[];
  clueGiverPoints: number;
  scoresAfterRound: SoloScores;
  isGameOver: boolean;
  // null = ยังไม่จบเกม
  winnerIds: string[] | null;
};

// ปัดทศนิยม 1 ตำแหน่ง (ค่าเฉลี่ย 4+3 = 3.5, 4+3+3 = 3.3) กันเลขยาว ๆ จาก floating point
const roundToOneDecimal = (value: number) => Math.round(value * 10) / 10;

export const averagePoints = (pointsList: number[]) =>
  pointsList.length === 0 ? 0 : roundToOneDecimal(pointsList.reduce((sum, points) => sum + points, 0) / pointsList.length);

// จำนวนครั้งที่แต่ละคนได้เป็นคนให้คำใบ้ในเกมนี้ (userId -> ครั้ง)
export type SoloClueGiverCounts = Record<string, number>;

// ทุกคนที่ยังอยู่ในห้องได้เป็นคนให้คำใบ้ครบจำนวนรอบแล้วหรือยัง (= จบเกม)
export const haveAllPlayersGivenClue = (playerIds: string[], clueGiverCounts: SoloClueGiverCounts) => {
  const requiredCount = getSoloLapCount(playerIds.length);
  return playerIds.length > 0 && playerIds.every((playerId) => (clueGiverCounts[playerId] ?? 0) >= requiredCount);
};

// ผู้ชนะ = คนที่คะแนนรวมสูงสุดในกลุ่มผู้เล่นที่ยังอยู่ (เสมอ = ชนะร่วมหลายคน)
export const findSoloWinnerIds = (playerIds: string[], scores: SoloScores): string[] => {
  if (playerIds.length === 0) return [];
  const highestScore = Math.max(...playerIds.map((playerId) => scores[playerId] ?? 0));
  return playerIds.filter((playerId) => (scores[playerId] ?? 0) === highestScore);
};

type CalculateSoloRoundResultInput = {
  clueGiverId: string;
  markerRotation: number;
  guesses: SoloGuess[];
  scoresBeforeRound: SoloScores;
  // ผู้เล่นที่ยังอยู่ในห้องตอนคิดคะแนน (รวมคนให้คำใบ้) ใช้หาผู้ชนะ
  playerIds: string[];
  // จำนวนครั้งที่แต่ละคนเคยเป็นคนให้คำใบ้ในเกมนี้ "ก่อนรอบนี้"
  clueGiverCountsBeforeRound: SoloClueGiverCounts;
};

export const calculateSoloRoundResult = ({
  clueGiverId,
  markerRotation,
  guesses,
  scoresBeforeRound,
  playerIds,
  clueGiverCountsBeforeRound,
}: CalculateSoloRoundResultInput): SoloRoundResult => {
  const guessResults: SoloGuessResult[] = guesses
    .map((guess) => ({ ...guess, points: getZoneScore(guess.dialRotation, markerRotation) }))
    .sort((a, b) => b.points - a.points);

  const clueGiverPoints = averagePoints(guessResults.map((guess) => guess.points));

  const scoresAfterRound: SoloScores = { ...scoresBeforeRound };
  for (const guess of guessResults) {
    scoresAfterRound[guess.userId] = roundToOneDecimal((scoresAfterRound[guess.userId] ?? 0) + guess.points);
  }
  scoresAfterRound[clueGiverId] = roundToOneDecimal((scoresAfterRound[clueGiverId] ?? 0) + clueGiverPoints);

  const clueGiverCounts: SoloClueGiverCounts = {
    ...clueGiverCountsBeforeRound,
    [clueGiverId]: (clueGiverCountsBeforeRound[clueGiverId] ?? 0) + 1,
  };
  const isGameOver = haveAllPlayersGivenClue(playerIds, clueGiverCounts);

  return {
    clueGiverId,
    markerRotation,
    guesses: guessResults,
    clueGiverPoints,
    scoresAfterRound,
    isGameOver,
    winnerIds: isGameOver ? findSoloWinnerIds(playerIds, scoresAfterRound) : null,
  };
};
