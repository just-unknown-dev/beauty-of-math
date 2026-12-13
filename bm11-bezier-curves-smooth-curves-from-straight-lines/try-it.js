{
  const cv = document.body.appendChild(document.createElement('canvas'));
  cv.width = 600; cv.height = 600;
  const g = cv.getContext('2d');
  function lerp(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
  function bezier(pts, t) {
    while (pts.length !== 1) {
      const next = [];
      for (let i = 0; i + 1 !== pts.length; i++) next.push(lerp(pts[i], pts[i + 1], t));
      pts = next;
    }
    return pts[0];
  }
  const P = [[60, 520], [160, 60], [520, 100], [560, 540]];
  g.beginPath();
  for (let i = 0; i !== 101; i++) g.lineTo(...bezier(P, i / 100));
  g.stroke();
}
