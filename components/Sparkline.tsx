export default function Sparkline({
  data,
  width = 120,
  height = 34,
}: {
  data: number[];
  width?: number;
  height?: number;
}) {
  if (!data || data.length < 2) {
    return <span className="flat">—</span>;
  }
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const stepX = width / (data.length - 1);
  const points = data
    .map((v, i) => `${(i * stepX).toFixed(1)},${(height - 3 - ((v - min) / range) * (height - 6)).toFixed(1)}`)
    .join(" ");
  const up = data[data.length - 1] >= data[0];
  const stroke = up ? "#14f195" : "#ff5c7a";
  return (
    <svg className="spark" width={width} height={height} style={{ width, height }} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <polyline className="spark-line" pathLength={100} points={points} fill="none" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
