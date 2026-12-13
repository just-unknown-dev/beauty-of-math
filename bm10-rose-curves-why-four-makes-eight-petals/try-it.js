{
  const cv = document.body.appendChild(document.createElement('canvas'));
  cv.width = 600; cv.height = 600;
  const g = cv.getContext('2d');
  const k = 4, turns = 1, steps = 2000 * turns;
  g.beginPath();
  for (let i = 0; i !== steps + 1; i++) {
    const t = i / steps * turns * 2 * Math.PI;
    const r = Math.cos(k * t);
    g.lineTo(300 + 250 * r * Math.cos(t), 300 - 250 * r * Math.sin(t));
  }
  g.stroke();
}
