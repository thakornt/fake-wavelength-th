import clsx from "clsx";
import { Lock, Play, Target, Trophy } from "lucide-react";
import Button from "@/component/Button";
import { emitRoomAction } from "@/lib/roomActions";
import { getSoloLapCount, MAX_SOLO_PLAYERS, MIN_SOLO_PLAYERS } from "@/server/game/gameMode";
import { GameState } from "..";
import { formatSoloScore, getPlayerColorHex } from "../../playerColors";

type SoloScoreboardProps = {
  gameState: GameState;
  isHost: boolean;
  // ระบบนำทางไฮไลต์ปุ่ม "เริ่มเกม" ให้ host
  isStartHighlighted: boolean;
};

// กระดานคะแนนโหมด solo: อันดับผู้เล่น (สีประจำตัว / คะแนน / บทบาทในรอบนี้) + ปุ่มเริ่มเกมของ host
const SoloScoreboard = ({ gameState, isHost, isStartHighlighted }: SoloScoreboardProps) => {
  const { users, soloScores, soloLockedUserIds, soloWinnerIds, soloClueGiverCounts, clueGiver, isSoloGameStarted } = gameState;

  // คะแนนมากไปน้อย (เท่ากันคงลำดับการเข้าห้อง เพราะ sort ของ JS คงลำดับเดิม)
  const rankedUsers = [...users].sort((a, b) => (soloScores[b.userId] ?? 0) - (soloScores[a.userId] ?? 0));
  // ความคืบหน้าของเกม: จำนวนครั้งที่ได้เป็นคนให้คำใบ้ทั้งหมด / ที่ต้องเป็นให้ครบ (2 คนคนละ 3 ครั้ง)
  const lapCount = getSoloLapCount(users.length);
  const doneClueCount = users.reduce((total, user) => total + Math.min(soloClueGiverCounts[user.userId] ?? 0, lapCount), 0);
  const hasEnoughPlayers = users.length >= MIN_SOLO_PLAYERS;
  const isRoundInProgress = isSoloGameStarted && !gameState.isRoundLocked;
  // ทุกคนคะแนนเท่ากันไม่ต้องติดถ้วยให้ทุกคน (เล่น 2 คนเป็นแบบนี้เสมอ)
  const isEveryoneTied = !!soloWinnerIds && soloWinnerIds.length === users.length;

  const handleStartGame = () => {
    emitRoomAction("startNewGame", { roomId: gameState.roomId });
  };

  return (
    <section aria-label="กระดานคะแนน" className="flex flex-col gap-3 rounded-[1.75rem] border-[3px] border-clayEdge bg-surface p-3 shadow-clay sm:p-4">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 className="text-lg font-semibold text-lightBrown">กระดานคะแนน</h2>
        {isSoloGameStarted && (
          <p className="ml-auto text-sm text-muted">
            ได้เป็นคนให้คำใบ้แล้ว{" "}
            <span className="font-sans tabular-nums">
              {doneClueCount}/{users.length * lapCount}
            </span>
          </p>
        )}
      </header>

      <ol className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {rankedUsers.map((user) => {
          const isClueGiver = user.userId === clueGiver && isSoloGameStarted;
          const isLocked = isRoundInProgress && !isClueGiver && soloLockedUserIds.includes(user.userId);
          const isWinner = !isEveryoneTied && !!soloWinnerIds?.includes(user.userId);
          const colorHex = getPlayerColorHex(user.colorIndex);
          return (
            <li
              key={user.userId}
              className="flex min-h-[48px] items-center gap-2.5 rounded-2xl border-2 bg-surfaceDeep px-3 py-1.5"
              style={{ borderColor: isClueGiver ? colorHex : undefined }}
            >
              <span aria-hidden="true" className="h-3.5 w-3.5 shrink-0 rounded-full border-2 border-clayEdge" style={{ backgroundColor: colorHex }} />
              <span className="min-w-0 truncate text-lightBrown">{user.name}</span>
              {isClueGiver && (
                <span title="คนให้คำใบ้" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-mediumYellow text-darkBrown">
                  <Target size={14} aria-hidden="true" />
                  <span className="sr-only">คนให้คำใบ้</span>
                </span>
              )}
              {isLocked && (
                <span title="ล็อกคำตอบแล้ว" className="flex shrink-0 items-center gap-1 text-xs text-muted">
                  <Lock size={13} aria-hidden="true" />
                  ล็อกแล้ว
                </span>
              )}
              {isWinner && <Trophy size={18} aria-label="ผู้ชนะ" className="shrink-0 text-mediumYellow" />}
              <span className="ml-auto shrink-0 font-sans text-xl font-bold tabular-nums text-lightBrown">
                {formatSoloScore(soloScores[user.userId] ?? 0)}
              </span>
            </li>
          );
        })}
      </ol>

      {!isSoloGameStarted && (
        <div className="flex flex-col items-center gap-2 border-t-2 border-clayEdge/60 pt-3 text-center">
          {isHost ? (
            <Button disabled={!hasEnoughPlayers} onClick={handleStartGame} className={clsx(isStartHighlighted && "guide-highlight")}>
              <Play size={18} aria-hidden="true" />
              เริ่มเกม
            </Button>
          ) : (
            <p className="text-sm text-muted">รอ host เริ่มเกม</p>
          )}
          <p className="text-sm text-muted">
            ต้องมีผู้เล่น {MIN_SOLO_PLAYERS}-{MAX_SOLO_PLAYERS} คน (ตอนนี้{" "}
            <span className="font-sans tabular-nums">{users.length}</span> คน)
            {!hasEnoughPlayers && " ชวนเพื่อนเข้าห้องเพิ่ม"}
          </p>
          {users.length === 2 && (
            <p className="text-sm text-muted">เล่น 2 คนจะช่วยกันทาย: คนละ 3 รอบ (รวม 6 รอบ) คะแนนของทั้งคู่เท่ากันทุกรอบ แข่งกันจริงจังเริ่มที่ 3 คน</p>
          )}
        </div>
      )}
    </section>
  );
};

export default SoloScoreboard;
