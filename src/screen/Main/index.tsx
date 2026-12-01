"use client";

import { useUserProfile } from "@/hooks/useUserProfile";
import { socket } from "@/lib/socket";
import { setRoomJoined } from "@/lib/roomActions";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Modal, { ModalOptions } from "@/component/Modal";
import FullScreenLoading from "@/component/FullScreenLoading";
import GameContent, { GameState } from "./GameContent";
import PlayersPanel from "./GameContent/PlayersPanel";
import RoomHeader from "./RoomHeader";
import ClueSection from "./ClueSection";
import ChatPanel from "./ChatPanel";
import GuideBanner from "./GuideBanner";
import ConnectionStatusBanner from "./ConnectionStatusBanner";
import { getGameGuide } from "./gameGuideLogic";
import { useVibrateOnNewClue } from "./useVibrateOnNewClue";

// ระบุเป้าของรอบนี้ (คนให้คำใบ้ได้ค่า markerRotation จริงจาก server)
const getTargetKey = (gameState: GameState) =>
  `${gameState.roundNumber}:${gameState.clueGiver}:${gameState.markerRotation}`;

export default function MainScreen() {
  const { profile, profileReady, updateProfile } = useUserProfile();
  const router = useRouter();
  const searchParams = useSearchParams();
  const error = searchParams.get("error");
  const roomId = searchParams.get("room");
  const [gameState, setGameState] = useState<GameState | null>(null);

  const [isHost, setIsHost] = useState(false);
  const [modalOptions, setModalOptions] = useState<ModalOptions>({
    open: false,
    message: "",
  });
  const [isClueGiver, setIsClueGiver] = useState(false);
  // เป้าที่คนให้คำใบ้แง้มดูไปแล้ว (ใช้บอกขั้นตอนถัดไปในแถบนำทาง)
  // เก็บเป็น key ของเป้า: เริ่มรอบใหม่ / เปลี่ยนคนให้คำใบ้ / หมุนโซนใหม่ key จะไม่ตรง ถือว่ายังไม่ได้แง้มเป้าใหม่
  const [peekedTargetKey, setPeekedTargetKey] = useState<string | null>(null);

  useVibrateOnNewClue(gameState?.clue, !!profile.userId && gameState?.clueGiver === profile.userId);

  // ✅ ฟังก์ชันสำหรับรับ host ใหม่
  const handleNewHost = ({ userId }: { userId: string }) => {
    setIsHost(userId === profile?.userId);
  };
  const handleLeftRoom = () => {
    // ใช้ replace ไป lobby ตรง ๆ แทน router.back() ที่อาจย้อนไปหน้าอื่นที่ไม่ใช่ lobby
    router.replace("/lobby?error=คุณถูกเชิญออกจากห้อง");
  };
  const handleGameStateUpdate = (state: GameState) => {
    setIsClueGiver(state.clueGiver === profile.userId);
  };

  const handleCloseModal = () => {
    setModalOptions((prev) => ({ ...prev, open: false }));
  };

  // กลับไป lobby = ออกจากห้อง (เข้าใหม่ได้จากรายชื่อห้อง แต่ต้องเลือกทีมใหม่ และไม่ได้ host คืน)
  const handleLeaveRoomToLobby = () => {
    socket.emit("leaveRoom", {
      roomId: profile.roomId,
    });
    router.push("/lobby");
  };

  useEffect(() => {
    if (!profile?.userId) return;

    const handleGameStateUpdate = (state: GameState) => {
      setGameState(state);
    };

    socket.on("gameStateUpdate", handleGameStateUpdate);

    return () => {
      socket.off("gameStateUpdate", handleGameStateUpdate);
    };
  }, [profile?.userId]);

  useEffect(() => {
    if (!profile.userName) {
      // ส่งเลขห้องกลับไปด้วย คนที่เปิดลิงก์ห้องครั้งแรกจะได้ไม่ต้องพิมพ์เลขห้องเอง
      const roomQuery = roomId ? `&room=${encodeURIComponent(roomId)}` : "";
      router.replace(`/lobby?error=กรุณาตั้งชื่อ${roomQuery}`);
      return;
    }

    if (!profileReady) return;

    // ยังไม่มี secret (ผู้ใช้เก่า/ล้างข้อมูล): ให้ lobby สร้างให้ก่อน แล้วเข้าห้องจากรายการห้องหรือลิงก์เดิม
    if (!profile.playerSecret) {
      const roomQuery = roomId ? `?room=${encodeURIComponent(roomId)}` : "";
      router.replace(`/lobby${roomQuery}`);
      return;
    }

    // ให้ห้องใน URL เป็นหลัก (เช่นเปิดจากลิงก์ที่เพื่อนแชร์) แล้วอัปเดต profile ให้ตรงกัน
    // component อื่นใช้ profile.roomId อยู่ พอ profile เปลี่ยน effect นี้จะทำงานใหม่แล้วค่อย join
    if (roomId && roomId !== profile.roomId) {
      updateProfile({ roomId });
      return;
    }

    const joinCurrentRoom = () => {
      socket.emit(
        "joinRoom",
        {
          roomId: profile.roomId,
          playerSecret: profile.playerSecret,
          name: profile.userName,
        },
        (response: { success: boolean; currentHostId?: string; userId?: string }) => {
          if (response.success) {
            // id ที่ server คำนวณให้เป็นตัวจริง: ถ้าไม่ตรงกับที่เก็บไว้ ให้อัปเดต (effect นี้จะ join ใหม่อีกรอบด้วย id ที่ถูก)
            if (response.userId && response.userId !== profile.userId) {
              updateProfile({ userId: response.userId });
              return;
            }
            setIsHost(response.currentHostId === profile.userId);
            // เข้าห้องเสร็จแล้ว: ส่งคำสั่งที่กดค้างไว้ระหว่างเชื่อมต่อใหม่ (ดู lib/roomActions)
            setRoomJoined(true);
          } else {
            router.replace("/lobby?error=ไม่พบห้อง");
          }
        },
      );
    };

    // ✅ Emit joinRoom หลัง profile พร้อม
    // ถ้ายังไม่ connect ให้รอ event "connect" ด้านล่างแทน (กัน join ซ้ำ 2 ครั้ง)
    if (socket.connected) {
      joinCurrentRoom();
    }
    // เน็ตหลุดแล้ว reconnect จะได้ socket ใหม่ที่ยังไม่อยู่ในห้อง ต้อง join ใหม่ทุกครั้งที่ connect
    socket.on("connect", joinCurrentRoom);

    // ✅ ตั้ง listener
    socket.on("newHost", handleNewHost);
    socket.on("forceLeftRoom", handleLeftRoom);
    socket.on("gameStateUpdate", handleGameStateUpdate);

    // ✅ Leave room ตอนปิดหน้า
    const leaveRoomOnUnload = () => {
      socket.emit("leaveRoom", {
        roomId: profile.roomId,
      });
    };

    window.addEventListener("beforeunload", leaveRoomOnUnload);

    return () => {
      // ถอด listener ชุดเดียวกับที่ลงทะเบียนในรอบนี้ ไม่งั้น listener จะสะสมทุกครั้งที่ profile เปลี่ยน
      socket.off("connect", joinCurrentRoom);
      socket.off("newHost", handleNewHost);
      socket.off("forceLeftRoom", handleLeftRoom);
      socket.off("gameStateUpdate", handleGameStateUpdate);
      window.removeEventListener("beforeunload", leaveRoomOnUnload);
    };
    //eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileReady, profile]);

  // ออกจากหน้าห้อง: ไม่ได้อยู่ในห้องแล้ว ล้างคำสั่งที่ค้างไว้
  useEffect(() => {
    return () => setRoomJoined(false);
  }, []);

  useEffect(() => {
    const handleConnect = () => {
      console.log("Connected to server");
    };

    const handleConnectError = () => {
      router.replace("/lobby?error=การเชื่อมต่อกับ server ล้มเหลว");
    };

    socket.on("connect", handleConnect);
    socket.on("connect_error", handleConnectError);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("connect_error", handleConnectError);
      socket.off("newHost", handleNewHost);
      socket.off("forceLeftRoom", handleLeftRoom);
      socket.off("gameStateUpdate", handleGameStateUpdate);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!profileReady || !profile || !gameState) return <FullScreenLoading />;

  const myUserId = profile.userId ?? "";
  const currentTargetKey = getTargetKey(gameState);
  const guide = getGameGuide(gameState, {
    myUserId,
    isHost: gameState.hostId === myUserId,
    hasPeekedTarget: gameState.isTargetSet && peekedTargetKey === currentTargetKey,
  });

  return (
    <main className="min-h-screen px-4 pb-12 pt-4 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-[1280px]">
        {error === "missingProfile" && (
          <p
            role="alert"
            className="mb-4 rounded-2xl border-2 border-teamB bg-teamB/15 px-4 py-2 font-medium text-teamBText"
          >
            โปรดระบุชื่อก่อนเข้าห้อง
          </p>
        )}

        {/* desktop: คอลัมน์ซ้าย = หัวห้อง + เกม / คอลัมน์ขวา (สูงเท่าจอ เริ่มจากบนสุด) = รายชื่อผู้เล่น + แชท
            มือถือ: หัวห้อง → รายชื่อผู้เล่น → เกม → แชท
            (ใช้ display: contents ให้ 2 กล่องในคอลัมน์ขวาไปเรียงลำดับกับส่วนอื่นบนมือถือได้) */}
        <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-6">
          <div className="order-none lg:col-start-1 lg:row-start-1">
            <RoomHeader
              roomId={roomId ?? gameState.roomId}
              playerName={profile.userName}
              isHost={isHost}
              isSolo={gameState.mode === "solo"}
              onLeaveRoom={handleLeaveRoomToLobby}
            />
          </div>

          <div className="contents lg:sticky lg:top-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:flex lg:h-[calc(100dvh-2rem)] lg:flex-col lg:gap-5">
            <div className="order-1 lg:flex lg:max-h-[50%] lg:min-h-0 lg:flex-col">
              <PlayersPanel
                users={gameState.users}
                hostId={gameState.hostId}
                isHost={isHost}
                clueGiver={gameState.clueGiver}
                clueGiverSkipRequested={gameState.clueGiverSkipRequested}
                mode={gameState.mode}
                isSoloGameStarted={gameState.isSoloGameStarted}
              />
            </div>
            <ChatPanel
              gameState={gameState}
              myUserId={profile.userId ?? ""}
              isClueGiver={isClueGiver}
              className="order-3 h-[480px] lg:h-auto lg:min-h-0 lg:flex-1"
            />
          </div>

          <div className="order-2 flex min-w-0 flex-col gap-5 lg:col-start-1 lg:row-start-2">
            <GuideBanner guide={guide} />
            <ClueSection gameState={gameState} isClueGiver={isClueGiver} guideTarget={guide.target} />
            <GameContent
              gameState={gameState}
              guideTarget={guide.target}
              onPeekTarget={() => setPeekedTargetKey(currentTargetKey)}
            />
          </div>
        </div>
      </div>

      <ConnectionStatusBanner />
      <Modal options={{ ...modalOptions, onClose: handleCloseModal }} />
    </main>
  );
}
