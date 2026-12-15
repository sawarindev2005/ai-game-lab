// A row of stepped "pixel" hills that tiles seamlessly, for scrolling backgrounds
export default function PixelHills({ color, height = 160, base = 50, amp1 = 40, amp2 = 22, f1 = 2, f2 = 5, phase = 0, cols = 100, className = '' }) {
  const cw = 16;
  const W = cols * cw;
  let d = '';
  for (let i = 0; i < cols; i++) {
    const t = (2 * Math.PI * i) / cols;
    let h = base + amp1 * Math.sin(f1 * t + phase) + amp2 * Math.sin(f2 * t + phase * 1.7);
    h = Math.max(8, Math.round(h / 8) * 8);
    d += `M${i * cw} ${height}V${height - h}H${(i + 1) * cw}V${height}Z`;
  }
  return (
    <div className={`hills ${className}`} style={{ height }} aria-hidden="true">
      {[0, 1].map((k) => (
        <svg key={k} viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="none" shapeRendering="crispEdges">
          <path d={d} fill={color} />
        </svg>
      ))}
    </div>
  );
}
