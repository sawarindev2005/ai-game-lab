// Draws a sprite (rows of letters) as crisp SVG rectangles
export default function PixelSprite({ rows, pal, scale = 4, flip = false, title, className = '', style }) {
  const w = rows[0].length;
  const h = rows.length;
  const rects = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < w) {
      const ch = row[x];
      if (ch === '.' || !pal[ch]) { x++; continue; }
      let end = x;
      while (end < w && row[end] === ch) end++;
      rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={end - x} height={1.02} fill={pal[ch]} />);
      x = end;
    }
  });
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      width={w * scale}
      height={h * scale}
      shapeRendering="crispEdges"
      className={`pixel-sprite ${className}`}
      style={{ transform: flip ? 'scaleX(-1)' : undefined, ...style }}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {rects}
    </svg>
  );
}
