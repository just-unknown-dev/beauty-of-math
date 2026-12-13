{
  const cv = document.body.appendChild(document.createElement('canvas'));
  cv.width = 600; cv.height = 400;
  const g = cv.getContext('2d');
  const n = 100;
  let x = 1, y = 0;
  for (let k = 0; k !== n; k++) {
    const nx = x - y * Math.PI / n;
    y = y + x * Math.PI / n;
    x = nx;
    g.fillRect(400 + x * 150, 300 - y * 150, 4, 4);
  }
  g.beginPath(); g.arc(400, 300, 150, 0, 2 * Math.PI); g.stroke();
}
