"use client";

import { useUserProfile } from "@/hooks/useUserProfile";
import WheelDial from "./WheelDial";
import clsx from "clsx";
import TeamManagement, { TeamKey } from "./TeamManagement";
import { TEAM_BORDER_CLASS, TEAM_LABEL, TEAM_TEXT_CLASS } from "../teamStyles";
import type { LeftRightGuess, RoundResult } from "@/server/game/scoring";
import type { GameMode } from "@/server/game/gameMode";
import type { SoloRoundResult } from "@/server/game/soloScoring";
import SoloScoreboard from "./SoloScoreboard";
import { getPlayerColorHex } from "../playerColors";
import type { GuideTarget } from "../gameGuideLogic";

export type PairWord = {
  words: [string, string];
  used: boolean;
};

export type ScoreType = { teamA: number, teamB: number };

// ผู้เล่นในห้อง (โหมดทีมมี team / โหมด solo มี colorIndex = สีประจำตัว ดู server/game/playerColors.ts)
export type GameUser = { userId: string; name: string; team?: string; colorIndex?: number };

export type GameState = {
  roomId: string;
  // team = แข่งเป็นทีม / solo = ทุกคนแข่งกันเอง (กำหนดตอนสร้างห้อง)
  mode: GameMode;
  clueGiver: string | null;
  scores: ScoreType;
  turn: TeamKey | null,
  clue: string;
  pairWords: PairWord | null;
  teamA: string[];
  teamB: string[];
  users: GameUser[];
  hostId: string;
  dialRotation: number;
  screenOpen: boolean;
  // null = ยังไม่มีสิทธิ์เห็นตำแหน่งเป้า (server ไม่ส่งมา)
  markerRotation: number | null;
  disableRandomMaker: boolean;
  // ---------- รอบการเล่น / การคิดคะแนน (ดูกฎใน src/server/game/scoring.ts) ----------
  leftRightGuess: LeftRightGuess | null;
  isRoundLocked: boolean;
  isTargetSet: boolean;
  // สุ่มคู่คำใหม่แล้วในรอบนี้หรือยัง (คู่คำของรอบก่อนยังค้างบนจอได้)
  isPairWordPickedThisRound: boolean;
  roundNumber: number;
  roundResult: RoundResult | null;
  winner: TeamKey | null;
  // คนให้คำใบ้ยกมือขอข้าม รอ host เลือกคนใหม่
  clueGiverSkipRequested: boolean;
  // ---------- โหมด solo (กฎใน src/server/game/soloScoring.ts) ----------
  isSoloGameStarted: boolean;
  // เข็มที่เราเห็นได้: ก่อนเปิดหน้าปัดมีแค่ของตัวเอง เปิดแล้วมีของทุกคน (userId -> องศา)
  soloDialRotations: Record<string, number>;
  // คนที่ล็อกคำตอบแล้ว
  soloLockedUserIds: string[];
  soloScores: Record<string, number>;
  // จำนวนครั้งที่แต่ละคนได้เป็นคนให้คำใบ้ในเกมนี้ (userId -> ครั้ง)
  soloClueGiverCounts: Record<string, number>;
  soloRoundResult: SoloRoundResult | null;
  // null = ยังไม่จบเกม (เสมอ = ชนะร่วมหลายคน)
  soloWinnerIds: string[] | null;
};

type GameContentProps = {
  gameState: GameState
  // ปุ่ม/ช่องที่ระบบนำทางไฮไลต์อยู่
  guideTarget: GuideTarget | null
  // คนให้คำใบ้กดแง้มดูเป้า
  onPeekTarget: () => void
}

const GameContent = ({ gameState, guideTarget, onPeekTarget }: GameContentProps) => {
  const { profile } = useUserProfile();

  const isHost = profile?.userId === gameState?.hostId;

  if (!gameState) return <p>Loading game...</p>;


  const isSolo = gameState.mode === "solo";
  const turnTeam = isSolo ? null : gameState.turn;
  const soloClueGiver = isSolo ? gameState.users.find((user) => user.userId === gameState.clueGiver) : undefined;

  return (
    <div className="flex w-full flex-col gap-5">
      {isSolo ? (
        <SoloScoreboard gameState={gameState} isHost={isHost} isStartHighlighted={guideTarget === "startTurn"} />
      ) : (
        <TeamManagement gameState={gameState} isHost={isHost} isStartTurnHighlighted={guideTarget === "startTurn"} />
      )}

      {/* กล่องหน้าปัด: ขอบเป็นสีของทีมที่กำลังเล่น (แทนขอบไล่สีเคลื่อนไหวแบบเดิม) */}
      <section
        aria-label="หน้าปัด"
        className={clsx(
          "rounded-[1.75rem] border-[3px] bg-surface px-3 pb-4 pt-3 shadow-clay transition-[border-color] duration-300 sm:px-5 sm:pb-5",
          turnTeam ? TEAM_BORDER_CLASS[turnTeam] : "border-clayEdge"
        )}
      >
        <p className="mb-3 text-center font-display text-base text-muted">
          {isSolo ? (
            gameState.isSoloGameStarted ? (
              <>
                รอบที่ <span className="font-sans tabular-nums">{gameState.roundNumber}</span>
                {soloClueGiver && (
                  <>
                    {" "}· คนให้คำใบ้{" "}
                    <span className="font-semibold" style={{ color: getPlayerColorHex(soloClueGiver.colorIndex) }}>
                      {soloClueGiver.name}
                    </span>
                  </>
                )}
              </>
            ) : (
              "ยังไม่ได้เริ่มเกม"
            )
          ) : turnTeam ? (
            <>
              ตาของ <span className={clsx("font-semibold", TEAM_TEXT_CLASS[turnTeam])}>{TEAM_LABEL[turnTeam]}</span>
            </>
          ) : (
            "ยังไม่ได้เริ่มรอบ"
          )}
        </p>
        <WheelDial gameState={gameState} guideTarget={guideTarget} onPeekTarget={onPeekTarget} />
      </section>
    </div>
  );
};

export default GameContent;
