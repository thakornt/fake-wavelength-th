import clsx from "clsx";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown, ChevronUp, RotateCcw, Target, Trophy } from "lucide-react";
import Button from "@/component/Button";
import { emitRoomAction } from "@/lib/roomActions";
import { GameState } from "../..";
import { formatSoloScore, getPlayerColorHex } from "../../../playerColors";

type SoloRoundResultPanelProps = {
  gameState: GameState;
  isHost: boolean;
  // ระบบนำทางไฮไลต์ปุ่มเริ่มรอบถัดไป / เกมใหม่ ให้ host
  isNextRoundHighlighted: boolean;
};

// ความสูงของ popup ผลรอบ ใช้เว้นที่ด้านบนของหน้า (ค่าเดียวกับ RoundResultPanel ของโหมดทีม ดู globals.css)
const SHEET_HEIGHT_CSS_VARIABLE = "--result-sheet-height";

const getBullseyeLabel = (points: number) => (points === 4 ? "เข้าเป้า!" : points === 0 ? "ไม่โดนโซน" : "");

// สรุปผลรอบโหมด solo: ใครวางเข็มตรงไหนได้กี่คะแนน + คะแนนของคนให้คำใบ้ (ค่าเฉลี่ย) / จบเกมแสดงผู้ชนะ
// popup ลอยชิดขอบบนจอเหมือนโหมดทีม คนที่ไม่ใช่ host พับขึ้น/เปิดดูได้ ส่วน host มีปุ่มเริ่มรอบถัดไป / เกมใหม่
const SoloRoundResultPanel = ({ gameState, isHost, isNextRoundHighlighted }: SoloRoundResultPanelProps) => {
  const { soloRoundResult: result, soloWinnerIds, users } = gameState;
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const detailsId = useId();
  const [isCollapsed, setIsCollapsed] = useState(false);

  // เปิดหน้าปัดแล้วแต่รอบนี้ไม่มีการคิดคะแนน (ยังไม่ได้เริ่มเกม หรือยังไม่ได้หมุนโซนคะแนน)
  const isRevealWithoutScoring =
    gameState.isRoundLocked && !result && !(gameState.isSoloGameStarted && gameState.isTargetSet);
  const isShown = !!result || isRevealWithoutScoring;
  const canCollapse = !isHost;
  const isDetailsVisible = !canCollapse || !isCollapsed;

  useEffect(() => {
    setIsCollapsed(false);
  }, [gameState.roundNumber]);

  useLayoutEffect(() => {
    const sheetElement = sheetRef.current;
    if (!isShown || !sheetElement) return;

    const rootStyle = document.documentElement.style;
    const observer = new ResizeObserver(([entry]) => {
      rootStyle.setProperty(SHEET_HEIGHT_CSS_VARIABLE, `${Math.ceil(entry.borderBoxSize[0].blockSize)}px`);
    });
    observer.observe(sheetElement);

    return () => {
      observer.disconnect();
      rootStyle.removeProperty(SHEET_HEIGHT_CSS_VARIABLE);
    };
  }, [isShown]);

  if (!isShown) return null;

  const findUser = (userId: string) => users.find((user) => user.userId === userId);
  const getPlayerName = (userId: string) => findUser(userId)?.name ?? "ผู้เล่น";
  const getPlayerColor = (userId: string) => getPlayerColorHex(findUser(userId)?.colorIndex);

  const handleStartNextRound = () => emitRoomAction("startNextRound", { roomId: gameState.roomId });
  const handleStartNewGame = () => emitRoomAction("startNewGame", { roomId: gameState.roomId });

  // ทุกคนคะแนนเท่ากัน (เล่น 2 คนเป็นแบบนี้เสมอ) ไม่มีผู้ชนะ
  const isEveryoneTied = !!soloWinnerIds && soloWinnerIds.length === users.length;
  const winnerNames = (soloWinnerIds ?? []).map(getPlayerName).join(", ");
  const collapsedSummary = soloWinnerIds
    ? isEveryoneTied ? "เสมอกันทุกคน" : `ผู้ชนะ ${winnerNames}`
    : result
      ? `คนให้คำใบ้ ${getPlayerName(result.clueGiverId)} +${formatSoloScore(result.clueGiverPoints)}`
      : "รอบนี้ไม่คิดคะแนน";

  return (
    <div ref={sheetRef} className="result-sheet-in pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3">
      <section
        aria-label="ผลรอบ"
        className="pointer-events-auto w-full max-w-[460px] rounded-clay border-[3px] border-mediumYellow bg-surfaceDeep text-lightBrown shadow-clay"
      >
        {isDetailsVisible && (
          <div id={detailsId} role="status" aria-live="polite" className="flex flex-col gap-2 p-4 text-center">
            {soloWinnerIds && isEveryoneTied && (
              <>
                <p className="flex items-center justify-center gap-2 font-display text-2xl font-semibold text-mediumYellow">
                  <Trophy size={26} aria-hidden="true" />
                  เสมอกันทุกคน!
                </p>
                {users.length === 2 && (
                  <p className="text-sm text-muted">เล่น 2 คนคะแนนของทั้งคู่เท่ากันทุกรอบ เป็นโหมดช่วยกันทาย ดูว่าคะแนนรวมได้เท่าไร</p>
                )}
              </>
            )}
            {soloWinnerIds && !isEveryoneTied && (
              <p className="flex flex-wrap items-center justify-center gap-2 font-display text-2xl font-semibold text-mediumYellow">
                <Trophy size={26} aria-hidden="true" />
                {soloWinnerIds.length > 1 ? "ชนะร่วม: " : "ผู้ชนะ: "}
                {soloWinnerIds.map((winnerId, index) => (
                  <span key={winnerId} style={{ color: getPlayerColor(winnerId) }}>
                    {getPlayerName(winnerId)}
                    {index < soloWinnerIds.length - 1 && ","}
                  </span>
                ))}
              </p>
            )}

            {result ? (
              <>
                {result.guesses.length > 0 ? (
                  <ul className="flex flex-col gap-1.5 text-left">
                    {result.guesses.map((guess) => (
                      <li key={guess.userId} className="flex items-center gap-2.5 rounded-xl bg-white/5 px-3 py-1.5">
                        <span aria-hidden="true" className="h-3.5 w-3.5 shrink-0 rounded-full border-2 border-clayEdge" style={{ backgroundColor: getPlayerColor(guess.userId) }} />
                        <span className="min-w-0 truncate font-display text-base">{getPlayerName(guess.userId)}</span>
                        {guess.points === 4 && <Target size={16} aria-hidden="true" className="shrink-0 text-mediumYellow" />}
                        <span className="ml-auto shrink-0 text-sm text-muted">{getBullseyeLabel(guess.points)}</span>
                        <span className="shrink-0 font-sans text-xl font-bold tabular-nums text-mediumYellow">+{guess.points}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted">รอบนี้ไม่มีใครวางเข็ม</p>
                )}

                <p className="text-[15px]">
                  คนให้คำใบ้{" "}
                  <span className="font-bold" style={{ color: getPlayerColor(result.clueGiverId) }}>
                    {getPlayerName(result.clueGiverId)}
                  </span>{" "}
                  ได้ค่าเฉลี่ย{" "}
                  <span className="font-sans text-lg font-bold tabular-nums text-mediumYellow">+{formatSoloScore(result.clueGiverPoints)}</span>
                </p>
              </>
            ) : (
              <p className="text-sm text-muted">รอบนี้ไม่คิดคะแนน (ยังไม่ได้เริ่มเกม หรือยังไม่ได้หมุนโซนคะแนน)</p>
            )}

            {isHost ? (
              <Button
                className={clsx("mt-2 self-center", isNextRoundHighlighted && "guide-highlight")}
                onClick={soloWinnerIds ? handleStartNewGame : handleStartNextRound}
              >
                {soloWinnerIds ? <RotateCcw size={18} aria-hidden="true" /> : <ArrowRight size={18} aria-hidden="true" />}
                {soloWinnerIds ? "เริ่มเกมใหม่" : "เริ่มรอบถัดไป"}
              </Button>
            ) : (
              <button
                type="button"
                aria-expanded={true}
                aria-controls={detailsId}
                onClick={() => setIsCollapsed(true)}
                className="ml-auto flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-2 text-sm text-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mediumYellow/60"
              >
                พับขึ้น
                <ChevronUp size={18} aria-hidden="true" />
              </button>
            )}
          </div>
        )}

        {canCollapse && isCollapsed && (
          <button
            type="button"
            aria-expanded={false}
            aria-controls={detailsId}
            onClick={() => setIsCollapsed(false)}
            className="flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-3 rounded-clay px-4 py-2 text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mediumYellow/60"
          >
            <span className="min-w-0 truncate font-display text-base">ผลรอบ: {collapsedSummary}</span>
            <span className="flex shrink-0 items-center gap-1 text-sm text-muted">
              ดูผลรอบ
              <ChevronDown size={18} aria-hidden="true" />
            </span>
          </button>
        )}
      </section>
    </div>
  );
};

export default SoloRoundResultPanel;
