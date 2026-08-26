// 5각형(오각형) 레이더 차트 — 외부 차트 라이브러리 없이 순수 SVG로 구현 (2026-08-26)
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
  const maxRadius = size / 2 - 44; // 라벨 텍스트가 들어갈 여백 확보
  const total = labels.length;
  const ringRatios = [0.25, 0.5, 0.75, 1];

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
      {/* 배경 그리드(25/50/75/100%) */}
      {ringRatios.map((ratio) => (
        <polygon
          key={ratio}
          points={toPolygonPoints(center, maxRadius * ratio, total)
            .map((p) => `${p.x},${p.y}`)
            .join(" ")}
          fill="none"
          stroke="#d7e3f4"
          strokeWidth={1}
        />
      ))}

      {/* 중심에서 각 축으로 뻗는 선 */}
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
          />
        );
      })}

      {/* 실제 점수 폴리곤 */}
      <polygon
        points={valuePoints.join(" ")}
        fill="rgba(8,104,245,0.18)"
        stroke="#0868f5"
        strokeWidth={2}
        strokeLinejoin="round"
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
          />
        );
      })}

      {/* 축 라벨 */}
      {labels.map((item, i) => {
        const point = toPoint(center, maxRadius + 24, i, total);
        return (
          <text
            key={item.key}
            x={point.x}
            y={point.y}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize={11}
            fontWeight={700}
            fill="#526174"
          >
            {item.label}
          </text>
        );
      })}
    </svg>
  );
};
