import { CSSProperties, useEffect, useRef, useState } from "react";
import { findZoneIndexUnderNeedle, SCORE_ZONES, ScoreZone } from "@/server/constant/scoreZones";

// ระบบพิกัดของ SVG: viewBox 200 x 100 = ครึ่งวงกลมด้านบน
// จุดศูนย์กลางหน้าปัดอยู่ที่ (100, 100) รัศมี 100 ส่วนครึ่งล่างอยู่นอก viewBox จึงถูกซ่อนอัตโนมัติ
const CENTER_X = 100;
const CENTER_Y = 100;
const RADIUS = 100;

const COLORS = {
  // สีเดียวกับพื้นการ์ด (surface) ให้มุมหน้าปัดกลืนไปกับกล่อง ไม่เป็นกรอบสี่เหลี่ยม
  frame: "#5c4334",
  markerBackground: "#e3e3e3",
  zoneScore2: "#e3a072",
  zoneScore3: "#f0c415",
  zoneScore4: "#3bbbbf",
  zoneLabel: "#ffffff",
  screenOuter: "#4c3328",
  screenInner: "#5b3d2f",
  screenTick: "#ae9c88",
  needle: "#ff5b3a",
  // ขอบเข้มรอบเข็มผู้เล่น (โหมด solo) ให้เห็นชัดบนทุกสีของโซนคะแนน
  needleOutline: "#2e1f18",
  needleLabelText: "#2b1d16",
  soloHub: "#e3e3e3",
};

// โซนคะแนนใช้ตารางเดียวกับ server ที่คิดคะแนน (ตำแหน่งที่วาดจะตรงกับคะแนนที่ได้จริงเสมอ)
const ZONE_COLOR_BY_SCORE: Record<ScoreZone["score"], string> = {
  2: COLORS.zoneScore2,
  3: COLORS.zoneScore3,
  4: COLORS.zoneScore4,
};

const MARKER_RADIUS = 99;
const ZONE_LABEL_RADIUS = 91;
const SCREEN_INNER_RADIUS = 76.6;
const TICK_INNER_RADIUS = 80;
const TICK_OUTER_RADIUS = 92;
const TICK_COUNT = 21;
const TICK_SPACING_DEG = 8.2;

// ใช้ easing เดียวกับ class transition-transform ของ Tailwind ให้ animation เหมือนเวอร์ชัน PNG
const TAILWIND_DEFAULT_EASING = "cubic-bezier(0.4, 0, 0.2, 1)";

// แปลงมุม (0 = ชี้ขึ้น, บวก = ตามเข็มนาฬิกา) และรัศมี เป็นพิกัด x, y
const pointOnCircle = (angleDeg: number, radius: number) => {
  const angleRad = (angleDeg * Math.PI) / 180;
  return {
    x: CENTER_X + radius * Math.sin(angleRad),
    y: CENTER_Y - radius * Math.cos(angleRad),
  };
};

const wedgePath = (fromDeg: number, toDeg: number, radius: number) => {
  const start = pointOnCircle(fromDeg, radius);
  const end = pointOnCircle(toDeg, radius);
  return `M ${CENTER_X} ${CENTER_Y} L ${start.x} ${start.y} A ${radius} ${radius} 0 0 1 ${end.x} ${end.y} Z`;
};

// หมุน <g> รอบจุดศูนย์กลางหน้าปัดด้วย CSS เพื่อให้ใช้ transition ได้เหมือนเวอร์ชัน PNG
const rotateAroundCenter = (angleDeg: number, transition?: string): CSSProperties => ({
  transform: `rotate(${angleDeg}deg)`,
  transformOrigin: `${CENTER_X}px ${CENTER_Y}px`,
  transformBox: "view-box",
  transition,
});

const UPPER_HALF_CIRCLE = `M 0 ${CENTER_Y} A ${RADIUS} ${RADIUS} 0 0 1 ${CENTER_X * 2} ${CENTER_Y} Z`;
const INNER_HALF_CIRCLE = `M ${CENTER_X - SCREEN_INNER_RADIUS} ${CENTER_Y} A ${SCREEN_INNER_RADIUS} ${SCREEN_INNER_RADIUS} 0 0 1 ${CENTER_X + SCREEN_INNER_RADIUS} ${CENTER_Y} Z`;
// พื้นที่สี่เหลี่ยมทั้งหมด ลบด้วยครึ่งวงกลม = กรอบสีน้ำตาลที่มุมซ้ายบน/ขวาบน
const FRAME_PATH = `M 0 0 H ${CENTER_X * 2} V ${CENTER_Y} A ${RADIUS} ${RADIUS} 0 0 0 0 ${CENTER_Y} Z`;

// เวลาหมุนฉากบังตอนเปิดคะแนน (ใช้ร่วมกับ delay ของ animation โซนที่เข็มชี้)
const SCREEN_REVEAL_DURATION_MS = 3000;
const MARKER_SPIN_DURATION_MS = 2500;
// ตอนแง้ม ฉากบังจางลงแต่ยังเห็นอยู่ จะได้ไม่สับสนกับตอนเปิดหน้าปัดจริง (ฉากหมุนหายไป)
const PEEK_SCREEN_OPACITY = 0.3;
// หมุนกี่รอบก่อนหยุดที่ตำแหน่งเป้าใหม่ (ให้รู้สึกเหมือนวงล้อหมุนจริง)
const MARKER_SPIN_EXTRA_TURNS = 2;
const DIAL_MIN_DEG = -90;
const DIAL_MAX_DEG = 90;

// ตำแหน่งบนหน้าปัดในพิกัดของ viewBox (x: 0-200, y: 0-100) ใช้ได้ตรงกันทุกขนาดจอ
export type DialPointerPosition = {
  x: number;
  y: number;
};

// เข็ม 1 อัน: โหมดทีมมีอันเดียว (สีส้มแดง) / โหมด solo มีหนึ่งอันต่อคนทาย สีประจำตัว + ตัวอักษรชื่อที่ปลายเข็ม
export type DialNeedle = {
  id: string;
  angle: number;
  // ไม่ส่ง = เข็มโหมดทีมแบบเดิม
  color?: string;
  // อักษรแรกของชื่อ แสดงที่ปลายเข็ม (ไม่พึ่งสีอย่างเดียว เผื่อตาบอดสี)
  label?: string;
  // ยังไม่ได้วางเข็ม (แสดงจางที่ตำแหน่งกลางให้รู้ว่าต้องวาง)
  isPlaced?: boolean;
  isMine?: boolean;
};

type WheelSvgProps = {
  needles: DialNeedle[];
  markerRotation: number | null;
  screenOpen: boolean;
  showScoreZones: boolean;
  peekScreen: boolean;
  isDraggingDial?: boolean;
  // ถ้าส่ง callback มา จะลากหมุนเข็มบนหน้าปัดได้
  onDialDragStart?: () => void;
  onDialDrag?: (rotation: number) => void;
  onDialDragEnd?: (rotation: number) => void;
  // ตำแหน่งนิ้ว/cursor ระหว่างกดค้างบนหน้าปัด (null = ปล่อยแล้ว) ใช้แสดงวงกลมของผู้เล่นให้คนอื่นเห็น
  onDialPointer?: (position: DialPointerPosition | null) => void;
};

const LABEL_BASE_RADIUS = 90;
const LABEL_RADIUS_STEPS = 3;
const LABEL_RADIUS_GAP = 9;
const LABEL_BUBBLE_RADIUS = 4.8;

type DialNeedleShapeProps = {
  needle: DialNeedle;
  labelRadius: number;
  transition: string | undefined;
};

const DialNeedleShape = ({ needle, labelRadius, transition }: DialNeedleShapeProps) => {
  const color = needle.color ?? COLORS.needle;
  const hasLabel = !!needle.label;
  const labelCenterY = CENTER_Y - labelRadius;

  return (
    <g
      className="wheel-needle-in"
      style={{ ...rotateAroundCenter(needle.angle, transition), opacity: needle.isPlaced === false ? 0.45 : 1 }}
    >
      {hasLabel && (
        <line x1={CENTER_X} y1={CENTER_Y} x2={CENTER_X} y2={CENTER_Y - RADIUS} stroke={COLORS.needleOutline} strokeWidth={2.4} strokeLinecap="round" />
      )}
      <line
        x1={CENTER_X}
        y1={CENTER_Y}
        x2={CENTER_X}
        y2={CENTER_Y - RADIUS}
        stroke={color}
        strokeWidth={hasLabel ? 1.2 : 0.8}
        strokeLinecap={hasLabel ? "round" : undefined}
      />
      {!hasLabel && <circle cx={CENTER_X} cy={CENTER_Y} r={3.6} fill={color} />}
      {hasLabel && (
        // ตัวอักษรหมุนกลับให้ตั้งตรงเสมอ แม้เข็มจะเอียง
        <g transform={`rotate(${-needle.angle} ${CENTER_X} ${labelCenterY})`}>
          <circle cx={CENTER_X} cy={labelCenterY} r={LABEL_BUBBLE_RADIUS} fill={color} stroke={COLORS.needleOutline} strokeWidth={0.9} />
          <text
            x={CENTER_X}
            y={labelCenterY}
            fill={COLORS.needleLabelText}
            fontSize={5.6}
            fontWeight={700}
            fontFamily="Arial, Helvetica, sans-serif"
            textAnchor="middle"
            dominantBaseline="central"
          >
            {needle.label}
          </text>
        </g>
      )}
    </g>
  );
};

const WheelSvg = ({
  needles,
  markerRotation,
  screenOpen,
  showScoreZones,
  peekScreen,
  isDraggingDial = false,
  onDialDragStart,
  onDialDrag,
  onDialDragEnd,
  onDialPointer,
}: WheelSvgProps) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const lastDragRotationRef = useRef<number | null>(null);

  const tickAngles = Array.from(
    { length: TICK_COUNT },
    (_, index) => (index - (TICK_COUNT - 1) / 2) * TICK_SPACING_DEG
  );

  // ---------- Marker spin ----------
  // CSS transition หมุนตามตัวเลของศา จึงเก็บมุมสะสมไว้ (เช่น 30 -> 30 + 720 + ส่วนต่าง)
  // เพื่อให้หมุนหลายรอบแล้วไปหยุดที่ตำแหน่งใหม่ (มุมสะสม mod 360 = ตำแหน่งเป้าจริงเสมอ)
  const [markerDisplay, setMarkerDisplay] = useState({ angle: markerRotation ?? 0, isSpinning: false });
  const previousMarkerRotationRef = useRef<number | null>(markerRotation);

  useEffect(() => {
    const previousMarkerRotation = previousMarkerRotationRef.current;
    previousMarkerRotationRef.current = markerRotation;

    // หมุนเฉพาะตอนสุ่มเป้าใหม่ (ค่าเปลี่ยนจากตัวเลขเป็นตัวเลข)
    // กรณีเพิ่งได้รับค่า (null -> ตัวเลข เช่นตอนเปิดคะแนน) หรือถูกซ่อน ให้ตั้งค่าทันทีไม่ต้องหมุน
    const isNewRandomTarget =
      previousMarkerRotation !== null && markerRotation !== null && previousMarkerRotation !== markerRotation;

    if (isNewRandomTarget) {
      setMarkerDisplay((current) => ({
        angle: current.angle + MARKER_SPIN_EXTRA_TURNS * 360 + (markerRotation - previousMarkerRotation),
        isSpinning: true,
      }));
    } else {
      setMarkerDisplay({ angle: markerRotation ?? 0, isSpinning: false });
    }
  }, [markerRotation]);

  // ตอนลากเอง ไม่ใส่ transition ให้เข็มตามนิ้วทันที
  const dialTransition = isDraggingDial ? undefined : `transform 300ms ${TAILWIND_DEFAULT_EASING}`;

  // ---------- Highlight zone under needle after reveal ----------
  // (โหมด solo: ไฮไลต์ทุกโซนที่มีเข็มของใครสักคนตกอยู่)
  const hitZoneIndexes = new Set<number>(
    screenOpen && showScoreZones && markerRotation !== null
      ? needles.map((needle) => findZoneIndexUnderNeedle(needle.angle, markerRotation))
      : []
  );

  // ---------- Drag to rotate dial ----------
  const canDragDial = !!onDialDrag;

  const getRotationFromPointer = (event: React.PointerEvent<SVGSVGElement>) => {
    const svgElement = svgRef.current;
    if (!svgElement) return null;

    // จุดหมุนของเข็มอยู่กึ่งกลางขอบล่างของ SVG
    const rect = svgElement.getBoundingClientRect();
    const pivotX = rect.left + rect.width / 2;
    const pivotY = rect.bottom;
    const angleDeg = (Math.atan2(event.clientX - pivotX, pivotY - event.clientY) * 180) / Math.PI;
    return Math.round(Math.min(DIAL_MAX_DEG, Math.max(DIAL_MIN_DEG, angleDeg)));
  };

  // ตำแหน่ง pointer ในพิกัด viewBox (จำกัดไว้ในกรอบหน้าปัด เพราะลากออกนอกกรอบได้ระหว่าง capture)
  const getPositionFromPointer = (event: React.PointerEvent<SVGSVGElement>): DialPointerPosition | null => {
    const svgElement = svgRef.current;
    if (!svgElement) return null;

    const rect = svgElement.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * CENTER_X * 2;
    const y = ((event.clientY - rect.top) / rect.height) * CENTER_Y;
    return {
      x: Math.min(CENTER_X * 2, Math.max(0, x)),
      y: Math.min(CENTER_Y, Math.max(0, y)),
    };
  };

  const handlePointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!canDragDial) return;
    const rotation = getRotationFromPointer(event);
    if (rotation === null) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    lastDragRotationRef.current = rotation;
    onDialDragStart?.();
    onDialDrag?.(rotation);
    onDialPointer?.(getPositionFromPointer(event));
  };

  const handlePointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!isDraggingDial) return;
    // ตำแหน่งเปลี่ยนได้แม้มุมเข็มไม่เปลี่ยน (เช่นลากเข้าหา/ออกจากจุดหมุน) จึงส่งก่อนเช็คมุม
    onDialPointer?.(getPositionFromPointer(event));

    const rotation = getRotationFromPointer(event);
    if (rotation === null || rotation === lastDragRotationRef.current) return;

    lastDragRotationRef.current = rotation;
    onDialDrag?.(rotation);
  };

  const handlePointerUp = () => {
    onDialPointer?.(null);
    if (!isDraggingDial || lastDragRotationRef.current === null) return;
    onDialDragEnd?.(lastDragRotationRef.current);
    lastDragRotationRef.current = null;
  };

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${CENTER_X * 2} ${CENTER_Y}`}
      // ใช้ cursor ปกติ (ไม่ใช่รูปมือ) ผู้เล่นเห็นวงกลมของตัวเองตามเมาส์อยู่แล้ว
      className="block w-full h-auto select-none"
      // กันหน้าเลื่อนตอนลากบนจอสัมผัส
      style={{ touchAction: canDragDial ? "none" : undefined }}
      role="img"
      aria-label="หน้าปัด Wavelength"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {/* Wheel Marker: วงกลมสีเทา + โซนคะแนน (ซ่อนโซนถ้าผู้เล่นยังไม่ควรเห็น) */}
      <g
        style={rotateAroundCenter(
          markerDisplay.angle,
          markerDisplay.isSpinning ? `transform ${MARKER_SPIN_DURATION_MS}ms cubic-bezier(0.15, 0.85, 0.25, 1)` : undefined
        )}
      >
        <circle cx={CENTER_X} cy={CENTER_Y} r={MARKER_RADIUS} fill={COLORS.markerBackground} />
        {showScoreZones &&
          SCORE_ZONES.map((zone, zoneIndex) => {
            const middleDeg = (zone.fromDeg + zone.toDeg) / 2;
            const labelPosition = pointOnCircle(middleDeg, ZONE_LABEL_RADIUS);
            return (
              <g
                key={zone.fromDeg}
                className={hitZoneIndexes.has(zoneIndex) ? "wheel-zone-hit" : undefined}
                style={{ animationDelay: `${SCREEN_REVEAL_DURATION_MS}ms` }}
              >
                <path d={wedgePath(zone.fromDeg, zone.toDeg, MARKER_RADIUS)} fill={ZONE_COLOR_BY_SCORE[zone.score]} />
                <text
                  x={labelPosition.x}
                  y={labelPosition.y}
                  transform={`rotate(${middleDeg} ${labelPosition.x} ${labelPosition.y})`}
                  fill={COLORS.zoneLabel}
                  fontSize={5}
                  fontWeight={700}
                  fontFamily="Arial, Helvetica, sans-serif"
                  textAnchor="middle"
                  dominantBaseline="middle"
                >
                  {zone.score}
                </text>
              </g>
            );
          })}
      </g>

      {/* Wheel Screen: ฉากบัง หมุนลงไปครึ่งล่าง (ที่มองไม่เห็น) ตอนเปิดคะแนน */}
      <g
        style={{
          ...rotateAroundCenter(
            screenOpen ? 180 : 0,
            `transform ${SCREEN_REVEAL_DURATION_MS}ms cubic-bezier(0.65, 0, 0.35, 1), opacity 250ms ease`
          ),
          opacity: peekScreen ? PEEK_SCREEN_OPACITY : 1,
        }}
      >
        <path d={UPPER_HALF_CIRCLE} fill={COLORS.screenOuter} />
        <path d={INNER_HALF_CIRCLE} fill={COLORS.screenInner} />
        {tickAngles.map((angleDeg) => {
          const tickStart = pointOnCircle(angleDeg, TICK_INNER_RADIUS);
          const tickEnd = pointOnCircle(angleDeg, TICK_OUTER_RADIUS);
          return (
            <line
              key={angleDeg}
              x1={tickStart.x}
              y1={tickStart.y}
              x2={tickEnd.x}
              y2={tickEnd.y}
              stroke={COLORS.screenTick}
              strokeWidth={1.9}
            />
          );
        })}
      </g>

      {/* Wheel Dial: เข็มที่ผู้เล่นหมุนเพื่อเดา (โหมด solo วาดเข็มของตัวเองไว้บนสุด) */}
      {needles.map((needle, needleIndex) => (
        <DialNeedleShape
          key={needle.id}
          needle={needle}
          // ป้ายชื่อของเข็มที่อยู่ใกล้กันจะได้ไม่ซ้อนกัน: สลับระยะห่างจากจุดหมุน
          labelRadius={LABEL_BASE_RADIUS - (needleIndex % LABEL_RADIUS_STEPS) * LABEL_RADIUS_GAP}
          transition={dialTransition}
        />
      ))}
      {needles.some((needle) => needle.label) && (
        <circle cx={CENTER_X} cy={CENTER_Y} r={3.6} fill={COLORS.soloHub} stroke={COLORS.needleOutline} strokeWidth={0.9} />
      )}

      {/* Wheel Frame: กรอบสีน้ำตาลรอบครึ่งวงกลม */}
      <path d={FRAME_PATH} fill={COLORS.frame} />
    </svg>
  );
};

export default WheelSvg;
