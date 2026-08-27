// 5각형(오각형) 레이더 차트 — 외부 차트 라이브러리 없이 순수 SVG로 구현 (2026-08-26)
// 2026-08-27: 마운트 시 중심에서 확대되며 나타나는 애니메이션 + 각 축에 실제 점수 표시 추가
// 2026-08-27(2차): "거미줄처럼 퍼지는" 느낌으로 애니메이션 보강
//   — 배경 그리드(원)가 중심에서부터 링 단위로 순차적으로 퍼져나가고,
//     축 선은 중심에서 바깥으로 그려지듯 나타난 뒤, 마지막에 실제 점수 폴리곤이 확장되며 등장
import { useEffect, useState } from "react";
import type { EvaluationScores } from "../simulation/type";

interface RadarChartProps {
  scores: EvaluationScores;
  labels: { key: keyof EvaluationScores; label: string }[];
  size?: number;
}

const toPoint = (
  center: number,
  radius: number,
  index: number,
  total: number,
) => {
  // 12시 방향을 시작점으로, 시계방향으로 균등 배치
  const angle = (Math.PI * 2 * index) / total - Math.PI / 2;
  return {
    x: center + radius * Math.cos(angle),
    y: center + radius * Math.sin(angle),
  };
};

const toPolygonPoints = (center: number, radius: number, total: number) => {
  return Array.from({ length: total }, (_, i) =>
    toPoint(center, radius, i, total),
  );
};

export const RadarChart = ({ scores, labels, size = 260 }: RadarChartProps) => {
  const center = size / 2;
  const maxRadius = size / 2 - 50; // 라벨 + 수치 두 줄이 들어갈 여백 확보
  const total = labels.length;
  const ringRatios = [0.25, 0.5, 0.75, 1];

  // 마운트되는 순간(혹은 점수가 바뀌는 순간) 중심에서 거미줄처럼 퍼져나가는 연출
  const [animated, setAnimated] = useState(false);
  useEffect(() => {
    setAnimated(false);
    const timer = window.setTimeout(() => setAnimated(true), 150);
    return () => window.clearTimeout(timer);
  }, [scores]);

  const valuePoints = labels.map((item, i) => {
    const ratio = Math.max(0, Math.min(100, scores[item.key])) / 100;
    const point = toPoint(center, maxRadius * ratio, i, total);
    return `${point.x},${point.y}`;
  });

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      width="100%"
      height="100%"
      role="img"
      aria-label="영역별 평가 점수 레이더 차트"
    >
      {/* 배경 그리드(25/50/75/100%) — 중심에서부터 링 단위로 순차적으로 퍼져나가며 등장 */}
      {ringRatios.map((ratio, i) => (
        <polygon
          key={ratio}
          points={toPolygonPoints(center, maxRadius * ratio, total)
            .map((p) => `${p.x},${p.y}`)
            .join(" ")}
          fill="none"
          stroke="#d7e3f4"
          strokeWidth={1}
          style={{
            transformOrigin: `${center}px ${center}px`,
            transform: animated ? "scale(1)" : "scale(0.35)",
            opacity: animated ? 1 : 0,
            transition: `transform 550ms cubic-bezier(0.22,1,0.36,1) ${i * 80}ms, opacity 450ms ease-out ${i * 80}ms`,
          }}
        />
      ))}

      {/* 중심에서 각 축으로 뻗는 선 — 중심에서 바깥으로 그려지듯(선 긋기) 등장 */}
      {labels.map((_, i) => {
        const point = toPoint(center, maxRadius, i, total);
        return (
          <line
            key={i}
            x1={center}
            y1={center}
            x2={point.x}
            y2={point.y}
            stroke="#d7e3f4"
            strokeWidth={1}
            strokeDasharray={maxRadius}
            style={{
              strokeDashoffset: animated ? 0 : maxRadius,
              transition: `stroke-dashoffset 550ms ease-out ${i * 70}ms`,
            }}
          />
        );
      })}

      {/* 실제 점수 폴리곤 — 그리드가 다 퍼진 뒤, 중심에서 확대되며 나타남 */}
      <polygon
        points={valuePoints.join(" ")}
        fill="rgba(8,104,245,0.18)"
        stroke="#0868f5"
        strokeWidth={2}
        strokeLinejoin="round"
        style={{
          transformOrigin: `${center}px ${center}px`,
          transform: animated ? "scale(1)" : "scale(0)",
          opacity: animated ? 1 : 0,
          transition:
            "transform 700ms cubic-bezier(0.34,1.56,0.64,1) 420ms, opacity 500ms ease-out 420ms",
        }}
      />
      {labels.map((item, i) => {
        const ratio = Math.max(0, Math.min(100, scores[item.key])) / 100;
        const point = toPoint(center, maxRadius * ratio, i, total);
        return (
          <circle
            key={item.key}
            cx={point.x}
            cy={point.y}
            r={3.5}
            fill="#0868f5"
            style={{
              transformOrigin: `${point.x}px ${point.y}px`,
              transform: animated ? "scale(1)" : "scale(0)",
              opacity: animated ? 1 : 0,
              transition: `transform 350ms cubic-bezier(0.34,1.56,0.64,1) ${480 + i * 70}ms, opacity 300ms ease-out ${480 + i * 70}ms`,
            }}
          />
        );
      })}

      {/* 축 라벨 + 실제 수치 (2줄: 라벨 / 점수) */}
      {labels.map((item, i) => {
        const point = toPoint(center, maxRadius + 26, i, total);
        return (
          <text
            key={item.key}
            x={point.x}
            y={point.y}
            textAnchor="middle"
            dominantBaseline="middle"
            style={{
              opacity: animated ? 1 : 0,
              transition: `opacity 400ms ease-out ${480 + i * 70}ms`,
            }}
          >
            <tspan fontSize={11} fontWeight={700} fill="#526174">
              {item.label}
            </tspan>
            <tspan
              x={point.x}
              dy="14"
              fontSize={13}
              fontWeight={800}
              fill="#0868f5"
            >
              {scores[item.key]}
            </tspan>
          </text>
        );
      })}
    </svg>
  );
};
