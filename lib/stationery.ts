// Artwork is painted at export resolution so the preview and shared card match.
export const papers = [
  "Citrus",
  "Boarding pass",
  "Receipt",
  "Daisies",
  "Stardust",
  "Love letter",
  "Classic",
];
export function drawPaper(
  c: CanvasRenderingContext2D,
  paper: number,
  ink: string,
  accent: string,
  night: boolean,
) {
  c.save();
  c.strokeStyle = accent;
  c.fillStyle = accent;
  c.lineWidth = 3;
  function dot(x: number, y: number, r: number, color: string) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  function orange(x: number, y: number, r: number, angle: number) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    for (const flip of [1, -1]) {
      c.save();
      c.scale(flip, 1);
      c.fillStyle = flip > 0 ? "#357057" : "#86a453";
      c.fill(new Path2D("M0 -127 Q-18 -236 145 -255 Q115 -125 0 -127"));
      c.restore();
    }
    dot(0, 0, r, "#f7852f");
    dot(0, 0, r * 0.94, "#fff1c6");
    for (let i = 0; i < 10; i++) {
      c.rotate(Math.PI / 5);
      c.beginPath();
      c.arc(0, 0, r * 0.86, 0.022, 0.606);
      c.lineTo(17, 5);
      c.closePath();
      c.fillStyle = i % 2 ? "#ffab38" : "#ff8c39";
      c.fill();
      c.strokeStyle = "#ffce7d";
      c.lineWidth = 4;
      for (let j = 1; j <= 3; j++) {
        c.beginPath();
        c.moveTo(44, 14);
        c.lineTo(r * 0.74, r * 0.118 * j);
        c.stroke();
      }
    }
    dot(0, 0, 14, "#fff3d1");
    c.restore();
  }
  function daisy(x: number, y: number, r: number) {
    c.save();
    c.translate(x, y);
    c.fillStyle = night ? "#f1cbe1" : "#dd85a3";
    for (let i = 0; i < 10; i++) {
      c.rotate(Math.PI / 5);
      c.beginPath();
      c.ellipse(0, r * 0.55, r * 0.22, r * 0.5, 0, 0, Math.PI * 2);
      c.fill();
    }
    dot(0, 0, r * 0.31, "#ffb332");
    c.restore();
  }
  if (paper === 1 || paper === 2) {
    // Keep the ticket marks in the top corner, clear of the layout's copy.
    c.translate(1100, 80);
    c.scale(0.72, 0.72);
    c.translate(-1100, -80);
    c.fillStyle = ink;
    if (paper === 1) {
      c.font = "80px Georgia";
      c.fillText("✈", 1020, 185);
      c.strokeStyle = accent;
      c.setLineDash([5, 11]);
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(730, 145);
      c.bezierCurveTo(985, 10, 866, 260, 823, 150);
      c.quadraticCurveTo(813, 95, 972, 150);
      c.stroke();
    } else {
      for (let i = 0; i < 47; i++) {
        c.fillRect(800 + i * 6.2, 118, [2, 5, 3, 6, 2][i % 5], 74);
      }
    }
  } else if (paper === 0 || paper === 3) {
    if (paper === 0) {
      c.save();
      c.translate(1200, 0);
      c.scale(0.78, 0.78);
      c.translate(-1200, 0);
      orange(1130, 40, 168, -2.08);
      c.restore();
      c.translate(0, 1500);
      c.scale(0.78, 0.78);
      c.translate(0, -1500);
      orange(74, 1442, 191, 1.06);
    } else {
      daisy(1088, 90, 116);
      daisy(996, 180, 62);
      daisy(105, 1400, 136);
      daisy(235, 1338, 58);
    }
  } else if (paper === 4) {
    for (const [x, y, r] of [
      [122, 94, 18],
      [192, 89, 12],
      [1075, 1270, 25],
      [1000, 1330, 13],
      [975, 130, 28],
      [1080, 200, 12],
      [114, 1303, 20],
    ]) {
      c.save();
      c.translate(x, y);
      c.scale(r, r);
      c.fill(
        new Path2D(
          "M0 -1.6 Q.1 -.08 1.2 0 Q.1 .08 0 1.6 Q-.1 .08 -1.2 0 Q-.1 -.08 0 -1.6",
        ),
      );
      c.restore();
    }
  } else if (paper === 5) {
    c.translate(1020, 160);
    c.rotate(0.18);
    c.strokeRect(-74, -55, 148, 110);
    c.stroke(new Path2D("M-74 -55 L0 4 L74 -55 M-74 55 L-20 -8 M74 55 L20 -8"));
    c.fillStyle = night ? "#f9b9bd" : "#a32844";
    c.fill(new Path2D("M0 29 C-59 -10 -12 -32 0 -8 C12 -32 59 -10 0 29"));
  }
  c.restore();
}
