"use strict";

// As coordenadas da direção de arte são de um quadro de TV de 1600 × 900.
function criarAbertura(canvas, logo, capa) {
  const ctx = canvas.getContext("2d", { alpha: false });
  const W = 1600, H = 900, PI = Math.PI;
  const ink = "#080516", gold = "#ffdb3e";
  const teams = [
    { title: "TIME MACHISTA", color: "#40c7ff", light: "#d9f8ff", mid: "#0873ec", dark: "#062271" },
    { title: "TIME FEMINISTA", color: "#ff539c", light: "#ffe2f4", mid: "#ed0764", dark: "#840041" },
  ];
  const lemon = { color: gold, light: "#fff592", mid: "#ff9c02", dark: "#923002" };
  const white = { color: "#fff", light: "#fff", mid: "#b8afd4", dark: "#392c67" };
  const cut = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
  const ease = x => 1 - (1 - cut(x)) ** 3;
  const pop = x => 1 + 2.55 * (cut(x) - 1) ** 3 + 1.55 * (cut(x) - 1) ** 2;
  const noise = i => (Math.sin(i * 47.138 + 22.03) * 1592.62 % 1 + 1) % 1;
  const font = '900 200px Cartaz, Impact, "Arial Black", sans-serif';
  const art = { luvas: capa };
  const cache = new Map();
  let c = ctx, b = 0, hit = 0, still = false;

  function layer(x, y, scale, rotate, paint) {
    if (scale <= .001) return;
    c.save();
    c.translate(x, y);
    c.rotate(rotate);
    c.scale(scale, scale);
    paint();
    c.restore();
  }

  function sprite(key, w, h, paint, ratio = 1.25) {
    if (!cache.has(key)) {
      const saved = c;
      const surface = document.createElement("canvas");
      surface.width = Math.ceil(w * ratio);
      surface.height = Math.ceil(h * ratio);
      c = surface.getContext("2d");
      c.scale(surface.width / w, surface.height / h);
      paint();
      cache.set(key, surface);
      c = saved;
    }
    return cache.get(key);
  }

  function fill(color, x = 0, y = 0, w = W, h = H) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }

  function path(d, color, stroke, lineWidth = 0) {
    const p = typeof d === "string" ? new Path2D(d) : d;
    if (stroke) {
      c.lineJoin = "round";
      c.lineWidth = lineWidth;
      c.strokeStyle = stroke;
      c.stroke(p);
    }
    if (color) { c.fillStyle = color; c.fill(p); }
  }

  function gradient(y, h, ...colors) {
    const g = c.createLinearGradient(0, y, 0, y + h);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }

  function star(x, y, r, color = gold, a = 0, n = 5, fraction = .48) {
    const p = new Path2D();
    for (let i = 0; i < 2 * n; i++) {
      const t = i * PI / n + a, size = i % 2 ? r * fraction : r;
      p.lineTo(x + size * Math.sin(t), y - size * Math.cos(t));
    }
    p.closePath();
    path(p, color);
  }

  function text(line, x, y, width, height, color, outline = null, thickness = 0) {
    c.save();
    c.font = font;
    c.textAlign = "center";
    c.lineJoin = "round";
    const m = c.measureText(line);
    c.translate(x, y);
    c.scale(width / m.width, height / (m.actualBoundingBoxAscent || 140));
    if (outline) {
      c.strokeStyle = outline;
      c.lineWidth = thickness;
      c.strokeText(line, 0, 69);
    }
    if (color) { c.fillStyle = color; c.fillText(line, 0, 69); }
    c.restore();
  }

  // Letras em camadas, como no letreiro de um fliperama.
  function title(line, x, y, width, height, team = white, angle = 0) {
    const pad = height * .32, w = width + pad * 2, h = height + pad * 2;
    const surface = sprite(line + team.color + width + ":" + height, w, h, () => {
      c.translate(w / 2, h / 2 - .055 * height);
      c.transform(1, 0, -.165, 1, 0, 0);
      const face = gradient(-height * .5, height, "#ffffff", team.light, team.color);
      const side = gradient(-height * .5, height * 1.1, team.color, team.mid, team.dark);
      const print = (dy, color, border, weight) =>
        text(line, 0, dy * height, width, height, color, border, weight);
      print(.145, ink, ink, 25);
      print(.085, ink, ink, 25);
      print(0, ink, ink, 23);
      print(.105, side, team.mid, 9);
      print(.075, side, team.dark, 9);
      print(.032, side, team.dark, 9);
      print(0, team.mid, ink, 6);
      print(-.02, face, "#ffffff", 2);
    });
    layer(x, y, 1, angle, () => c.drawImage(surface, -w / 2, -h / 2, w, h));
  }

  // Pinceladas desenhadas à mão para o símbolo que costura os confrontos.
  function vs(x, y, size, a = -.09) {
    const shape = new Path2D(`M-119 -71L-108 -65L-112 -78L-74 -68L-62 -55L-59 0
      L-6 -86L20 -102L14 -87L38 -104L6 -50L-34 21L-60 84L-67 77L-68 94
      L-93 74L-99 12Z M122 -58L112 -43Q89 -61 40 -16L93 -2Q130 13 100 49
      Q62 89 -43 94L-31 82L-47 83L-19 61Q56 47 69 30L15 17Q-25 5 7 -36
      Q47 -82 98 -87L125 -72L116 -69Z`);
    layer(x, y, size / 240, a, () => {
      c.translate(0, 9);
      path(shape, ink, ink, 20);
      c.translate(0, -9);
      path(shape, "#ec5804", ink, 16);
      c.translate(-2, -5);
      path(shape, gradient(-96, 185, "#fff789", "#ffdf09", "#ff9c00"));
      path("M-104 -67L-81 -60L-78 -26L-87 -54Z M12 -24Q66 -89 104 -78Q69 -76 12 -24M-27 72L30 53L3 66Z", "#fff8b4");
      path("M-102 81L-113 38L-102 52ZM-34 -75L-5 -107L-14 -89ZM113 46L133 25L126 40Z", gold);
    });
  }

  function wordmark(mobile, entry = 1) {
    const k = pop(entry), side = (1 - ease(entry)) * 800;
    if (mobile) {
      title("MACHISMO", 500, 178, 848, 213, teams[0], -.055);
      title("FEMINISMO", 500, 591, 886, 213, teams[1], -.055);
      vs(500, 388, 217);
    } else {
      title("MACHISMO", 349 - side, 158, 632, 165, teams[0], -.047);
      title("FEMINISMO", 1246 + side, 158, 650, 165, teams[1], -.047);
      vs(797, 158, 213 * k);
    }
  }

  function poster() {
    const mobile = matchMedia("(max-aspect-ratio: 1/1)").matches;
    const w = mobile ? 1000 : 1600, h = mobile ? 780 : 316;
    logo.width = w * 2;
    logo.height = h * 2;
    c = logo.getContext("2d");
    c.scale(2, 2);
    wordmark(mobile);
    c = ctx;
  }

  // Cada contorno acompanha a foto de origem. O mesmo recorte vira retrato
  // de elenco ou cabeça do boneco, preservando os rostos e as proporções.
  const cast = [
    {
      name: "ANDERSON", frame: [320, 313], head: [153, 130, 171],
      cutout: "M94 103 Q86 77 107 58 Q114 47 130 47 Q142 40 152 46 Q170 42 188 60 Q207 70 208 112 Q217 110 216 129 Q215 143 205 147 Q207 170 190 184 Q159 211 122 208 Q109 204 103 175 L99 159 Q93 152 96 138 Q87 134 90 119 L96 112Z",
      lines: ["HOJE EU GANHO", "ATÉ DE OLHOS FECHADOS!"],
    },
    {
      name: "KAUANY", frame: [318, 320], head: [154, 93, 149],
      cutout: "M106 80 Q103 61 119 38 Q134 17 168 21 Q207 24 204 91 Q211 90 207 106 L201 124 L202 138 L198 140 L194 129 Q189 150 164 164 Q153 171 137 161 Q119 149 111 130 L108 137 Q99 131 103 116 Q98 103 98 84 Q98 73 106 80Z",
      lines: ["ENTÃO PODE", "IR DORMINDO!"],
    },
    {
      name: "VICTOR", frame: [318, 320], head: [162, 139, 204],
      cutout: "M100 134 Q102 86 118 66 Q139 32 181 40 Q222 44 227 111 L224 159 Q226 193 209 208 Q196 231 168 240 Q144 238 119 214 Q102 194 102 172 Q92 166 97 140Z",
      lines: ["JÁ RESERVEI LUGAR", "PRA TAÇA!"],
    },
    {
      name: "MARILIA", frame: [312, 320], head: [151, 137, 261],
      cutout: "M37 173 Q45 140 49 113 Q57 83 78 50 Q90 24 132 12 Q156 6 178 19 Q213 23 229 61 L262 116 Q279 145 263 180 Q260 201 246 213 L242 194 Q232 224 209 246 Q182 279 160 255 L132 234 Q132 250 142 267 Q65 263 40 231 Q17 205 37 173Z",
      lines: ["QUE FOFO!", "VOU BUSCAR DEPOIS."],
    },
    {
      name: "IGOR", frame: [320, 319], head: [151, 125, 250],
      cutout: "M61 137 Q52 83 65 42 Q77 13 109 4 Q147 -4 182 7 Q228 14 234 74 L235 124 Q244 121 245 151 Q248 188 227 177 Q218 207 184 232 Q155 254 119 249 Q75 244 66 194 Q57 202 59 179 L60 158 Q55 145 61 137Z",
      lines: ["O IMPORTANTE É", "PARTICIPAR..."],
    },
    {
      name: "FERNANDA", frame: [319, 320], head: [175, 111, 182],
      cutout: "M104 120 Q104 74 122 49 Q145 18 184 29 Q205 34 222 77 L247 118 Q266 145 259 177 Q252 197 233 192 L217 147 Q209 166 190 181 Q170 195 146 172 L133 160 Q126 196 86 198 Q104 171 104 120Z",
      lines: ["...DA MINHA FESTA", "DE VITÓRIA!"],
    },
  ];

  function portrait(id, x, y, height, angle = 0) {
    const { head: [cx, cy, h], frame: [w, fh], name, cutout } = cast[id];
    const team = teams[id % 2];
    if (!art[name]) {
      layer(x, y, height / 230, angle, () => star(0, 0, 125, team.color));
      return;
    }
    const head = sprite(name, w, fh + 15, () => {
      c.translate(0,15);
      const p = new Path2D(cutout);
      c.save();
      c.translate(0, h * .026);
      path(p, ink, ink, h * .084);
      c.restore();
      path(p, team.mid, ink, h * .069);
      path(p, team.color, team.light, h * .044);
      c.clip(p);
      c.drawImage(art[name], 0, 0, w, fh);
    }, 3.5);
    layer(x, y, height / h, angle, () => c.drawImage(head, -cx, -cy-15, w, fh+15));
  }

  function ellipse(x, y, rx, ry, color, border, thickness) {
    const oval = new Path2D();
    oval.ellipse(x, y, rx, ry, 0, 0, 2 * PI);
    path(oval, color, border, thickness);
  }

  function limb(x0, y0, jointX, jointY, endX, endY, color) {
    const line = new Path2D();
    line.moveTo(x0, y0);
    line.lineTo(jointX, jointY);
    line.lineTo(endX, endY);
    c.lineCap = "round";
    path(line, null, ink, 37);
    path(line, null, color, 22);
    path(line, null, "#ffffff42", 7);
  }

  function glove(x, y, team, direction, angle) {
    layer(x, y, 1, angle, () => {
      c.scale(direction, 1);
      const leather = gradient(-44, 73, team.light, team.color, team.mid, team.dark);
      path("M-24 37L-25 14Q-39 -38 0 -40Q39 -46 36 0Q34 18 19 27L18 39Z", leather, ink, 12);
      ellipse(-21, 0, 14, 19, team.mid, ink, 7);
      path("M-14 -19Q-5 -39 17 -28Q-2 -29 -14 -15Z", "#fff");
      fill(ink, -27, 22, 52, 22);
      fill(team.color, -22, 26, 42, 12);
      fill("#fff", -13, 26, 6, 12);
    });
  }

  function shoe(x, y, team, side, tilt) {
    layer(x, y, 1, tilt, () => {
      c.scale(side, 1);
      path("M-18 -28L11 -28Q11 -15 30 -13Q47 -11 46 7L-17 7Z", team.mid, ink, 10);
      path("M-17 0L44 0L45 6L-17 6Z", "#fff");
      path("M6 -17L-2 -8M17 -14L10 -7", null, "#fff", 5);
      fill("#fff", -15, -27, 23, 6);
    });
  }

  // Articulados pelo quadril, com os pés de apoio presos ao piso.
  // Cada passo ocupa duas batidas. No fim, os braços voltam à guarda.
  function dancer(id, x, floor, scale, beat, move = 0, phase = 0) {
    const team = teams[id % 2], facing = id % 2 ? -1 : 1;
    const t = still ? 0 : beat + phase;
    const sway = Math.sin(t * PI), snap = Math.cos(t * PI * 2);
    const accent = Math.min(ease(3*(beat%2)), ease(3*(2-beat%2)));
    const jump = move === 3 ? Math.max(0, -snap) * 52 * accent : 0;
    const hipX = 16 * sway, hipY = -110 + 12 * snap;
    const shoulderX = hipX + 22 * sway, shoulderY = hipY - 94;
    layer(x, floor, scale, 0, () => {
      ellipse(0, 2, 126 - jump, 16, "#08041c86");
      c.translate(0, -jump);
      for (const side of [-1, 1]) {
        const step = Math.max(0, side * sway);
        const kick = move === 2 ? step ** 2 * accent : 0;
        const footX = side * (61 + 58 * kick + 13 * step);
        const footY = -10 - 25 * step - 88 * kick;
        limb(hipX + side * 19, hipY, side * (69 + 17 * step) + hipX, hipY + 38 - 53 * kick, footX, footY - 17, team.dark);
        shoe(footX, footY, team, side, -side * (step * .24 + kick * .85));
      }
      layer(hipX, hipY, 1, sway * .18, () => {
        path("M-45 -90Q0 -132 45 -90L39 -17L54 18L8 23L0 8L-8 23L-54 18L-39 -17Z",
          gradient(-111, 135, team.color, team.mid, team.dark), ink, 12);
        fill("#fff", -40, -27, 80, 13);
        fill(ink, -18, -30, 36, 19);
        fill(gold, -14, -26, 28, 11);
        star(0, -62, 20, "#fff");
        path("M-40 -9L-47 14M40 -9L47 14", null, team.color, 9);
      });
      for (const side of [-1, 1]) {
        const reach = (1 + side * sway) / 2;
        let handX = 77, handY = -10;
        if (move === 0) { handX += 86 * reach ** 3; handY -= 43 * reach; }
        if (move === 1) { handX += 41; handY += 79 - 182 * reach; }
        if (move === 2) { handX += 44 * (1 - reach); handY -= 79 * (1 - reach); }
        if (move === 3) { handX += 30 + 36 * snap; handY += 90 * snap - 22; }
        handX = 92 + (handX-92)*accent;
        handY = -21 + (handY+21)*accent;
        const ax = shoulderX + side * handX;
        const ay = shoulderY + handY;
        limb(shoulderX + side * 35, shoulderY + 6, shoulderX + side * (handX * .65 + 25),
          shoulderY + handY * .48 + 28, ax, ay, team.mid);
        glove(ax, ay, team, side, side * (.45 + .3 * sway + (move === 0 ? reach*accent : 0)));
      }
      portrait(id, shoulderX + sway * 10, shoulderY - 86 + 5 * snap, 202, sway * .18 + facing * .045);
    });
  }

  function artAt(name, x, y, w, h, angle = 0) {
    const img = art[name];
    if (img?.naturalWidth) {
      layer(x, y, 1, angle, () => c.drawImage(img, -w/2, -h/2, w, h));
    }
  }

  function stadium(zoom = 1, shade = 0) {
    fill("#100725");
    artAt("ringue", 800, 450, W * zoom, H * zoom);
    if (shade) fill("rgba(4,2,20," + shade + ")");
    for (const side of [-1, 1]) {
      layer(800 + side * 623, 37, 1, side * (.58 + .46 * Math.sin(b * .68)), () => {
        path("M-8 0L8 0L183 1020H-183Z", gradient(0, 1020, "#ffffff54", "#d7ebff15", "#ffffff00"));
      });
    }
  }

  function spray(x, y, color, count, r, drift = 0) {
    const rays = new Path2D();
    for (let i = 0; i < count; i++) {
      const a = 2 * PI * (i / count + drift), far = 1900;
      const dx = Math.cos(a), dy = Math.sin(a);
      const start = r * (.65 + .55 * noise(i + 6)), w = (1 + 35 * noise(i + 81));
      rays.moveTo(x + start * dx, y + start * dy);
      rays.lineTo(x + far * dx + w * dy, y + far * dy - w * dx);
      rays.lineTo(x + far * dx - w * dy, y + far * dy + w * dx);
      rays.closePath();
    }
    path(rays, color);
  }

  function paper(count, beat, isGold = false) {
    const colors = ["#f93e8e", "#66d4ff", "#fcf4ff", gold];
    for (let i = 1; i <= count; i++) {
      const t = beat + noise(i+12) * 12;
      const x = W * noise(i) + Math.sin(t * 1.4) * 65;
      const y = (t * (92 + 95 * noise(i+27))) % 1080 - 120;
      const r = 4 + 10 * noise(i+5);
      layer(x, y, r, i + t, () => {
        fill(isGold ? gold : colors[i%4], -1, -.4, 2, .82 * Math.cos(t * 3));
      });
    }
  }

  function sparks(x, y, age, count = 78) {
    const burst = new Path2D();
    for (let i = 0; i < count; i++) {
      const a = i * 2.4, r = 75 + 630 * (age % 2 + noise(i) * .75) * (.4 + noise(i + 3));
      const dx = Math.cos(a), dy = Math.sin(a);
      const len = 5 + 60 * noise(i + 5);
      burst.moveTo(x + dx * r, y + dy * r);
      burst.lineTo(x + dx * (r - len) - dy * 3, y + dy * (r - len) + dx * 3);
      burst.lineTo(x + dx * (r - len) + dy * 3, y + dy * (r - len) - dx * 3);
    }
    path(burst, "#fff498");
  }

  function heart(x, y, size, a = 0) {
    layer(x, y, size / 120, a, () => {
      path("M0 58C-111 -13 -36 -84 0 -34C39 -84 111 -13 0 58Z", gradient(-48, 108, "#ff4682", "#ee004f"), "#fff", 11);
      path("M-47 -8Q-46 -44 -20 -35Q-40 -27 -47 -8Z", "#fff");
    });
  }

  function ribbon(label, x, y, width, height, bg = ink, color = "#fff", angle = 0) {
    layer(x, y, 1, angle, () => {
      c.transform(1, 0, -.16, 1, 0, 0);
      fill(bg, -width/2, -height/2, width, height);
      text(label, 0, 0, width - height * .82, height * .61, color);
    });
  }

  function cup(x, y, height, t) {
    layer(x, y, 1, -.1 * Math.sin(t * 2.1), () => {
      artAt("trofeu", 0, 0, height * 1.5, height);
      star(-.15 * height, -.4 * height, 34 + 28 * hit, "#fff", t/3, 4, .14);
      star(.31 * height, -.34 * height, 33, "#fff", -t/2, 4, .14);
    });
  }

  function family(t) {
    stadium(1.1 - .008*t, .34);
    for (let pair = 0; pair < 3; pair++) {
      const age = t - pair * 2;
      if (age < 0) continue;
      const turn = [.085,-.045,-.09][pair];
      layer(800 + (pair - 1)*487, 520 + (1-ease(age))*644 + 9*Math.sin(b*PI + pair),
        pop(age), turn + .02 * Math.sin(age*PI/2), () => {
          fill(ink, -228, -218, 470, 498);
          fill("#fff7ed", -235, -232, 470, 494);
          for (const j of [0,1]) {
            const id = pair * 2 + j, {name, frame: [w,h], head: [cx,cy,hh]} = cast[id];
            const left = j*218 - 218;
            c.save();
            fill(teams[j].dark, left,-215,218,384);
            c.beginPath();
            c.rect(left,-215,218,384);
            c.clip();
            const k = Math.max(227 / Math.min(cx,w-cx)/2, 383 / h, 255 / hh);
            const top = cut(-34 - cy*k,169-h*k,-215);
            artAt(name, left+109+(w/2-cx)*k, top+h*k/2, w*k, h*k);
            c.restore();
          }
          text(cast[pair*2].name + "  +  " + cast[pair*2+1].name,0,211,360,39,ink);
          heart(0,124,94 + hit*12, turn*2);
        });
    }
    title("TRÊS CASAIS", 800, 134, 710, 110, white, -.033);
  }

  function overture() {
    if (b < 4) {
      stadium(1.28 - b*.06, .45);
      paper(65, b, true);
      layer(800, 425, pop(b * 1.8) + b * .025, -.065, () => {
        ribbon("NESTE", 0, -157, 300, 87, gold, ink);
        title("NATAL...", 0, 41, 856, 224);
        for (const s of [-1,1]) star(s * 228,-157,29 + 10*hit,gold,b*.26);
      });
    } else if (b < 12) {
      family(b - 4);
    } else if (b < 20) {
      stadium(1 + (b - 12)*.016, .15);
      for (let i = 0; i < 20; i++) {
        heart(noise(i)*W, 980 - ((b-12+12*noise(i+4))*116 % 1100), 38 + 33*noise(i+1), Math.sin(i+b)*.32);
      }
      for (let i = 0; i < 6; i++) {
        const pair = Math.floor(i/2), s = i%2 ? 1 : -1;
        dancer(i, 800+(pair-1)*510 + s*125, 790 + (pair%2)*38, 1.13, b, b<16?1:2, pair);
      }
      layer(800,146,pop((b%4)*1.5),-.04,()=>{
        title(b<16 ? "NA ALEGRIA..." : "NA TRISTEZA...", 0,0,937,140);
      });
    } else if (b < 26) {
      stadium(1.13, .38);
      path("M864 -95L741 393L840 350L700 1040L901 273L812 313Z",gold,ink,10);
      for (let i = 0; i < 6; i++) {
        const pair = Math.floor(i/2), s = i%2 ? 1 : -1;
        dancer(i, 800+s*(156+pair*242+(1-ease(b-20))*740), 814-pair*22, 1.13-pair*.04, b, 0, pair);
      }
      layer(800,163,pop(b-20),-.04,()=>title("E NA COMPETIÇÃO?", 0,0,1138,136));
    } else if (b < 30) {
      stadium(1 + .025 * (b - 26), .54);
      spray(800,410,"#ffe87b4d",90,440,b*.003);
      layer(800,357,pop(b-26),0,()=>cup(0,0,526,b));
      title("CADA UM POR SI!", 800,704,1093,139,lemon,-.045);
    } else {
      // A pausa na voz abre dois quadros diagonais com os olhares do elenco.
      fill(ink);
      for (let j=0;j<2;j++) {
        const team=teams[j], dir=j?1:-1;
        layer((1-ease(b-30-j*.5))*dir*1700, 0, 1, 0, () => {
          const y = j * 460;
          fill(team.mid, 0,y,W,440);
          c.beginPath();
          c.rect(0,y,W,440);
          c.clip();
          spray(800,y+220,team.dark,80,240);
          for (let i=0;i<3;i++) portrait(i*2+j, 256+i*544,y+245,703+hit*40);
          c.globalCompositeOperation="source-atop";
          fill(j?"#ff008d37":"#005dff42",0,y,W,440);
        });
      }
    }
  }

  function mainTitle(t, final) {
    const z = 1 + (1-ease(t*1.25))*.4 + t*.006 + hit*.011;
    fill(ink);
    artAt("luvas",800,450,W*z,H*z);
    sparks(800,215,t,100);
    if (final) paper(129,t);
    layer(800,543, .96 - .023*Math.cos(t*.92),0,()=>{
      c.translate(-800,-158);
      wordmark(false,t*1.52);
    });
    if (t>1.5) {
      layer(800,756,pop((t-1.5)*2),-.035,()=>{
        ribbon("ESPECIAL DE NATAL",0,0,443,65,gold,ink);
        for(const s of [-1,1]) star(266*s,0,19+6*hit,gold,s*t*.22);
      });
    }
  }

  function speech(lines, x, y, side, t) {
    layer(x, y, pop(t*1.7), side * (.045 + hit*.02), () => {
      c.scale(side,1);
      path("M-317 -99L293 -99L310 79L-183 79L-299 131L-256 79L-311 79Z", "#fff9e8",ink,17);
      c.scale(side,1);
      lines.forEach((line,i) => text(line,0,-43+65*i, Math.min(line.length*30,521),46,ink));
    });
  }

  function solo(id,t) {
    const team=teams[id%2], person=cast[id], s=id%2?-1:1;
    const x=800+s*341;
    fill(gradient(0,H,team.dark,team.mid,team.dark));
    const dots = sprite("dots",64,64,()=>{
      ellipse(16,16,9,9,"#08051630");
      ellipse(48,48,9,9,"#08051630");
    },1);
    fill(c.createPattern(dots,"repeat"));
    spray(800-s*330,441,"#07062152",89,366,.005*t);
    const drift = (t*36) % 890;
    layer(800,465,1,-.064,()=>{
      for (let i=-1;i<=1;i++) {
        const offset = (i%2?1:-1)*s*drift;
        for(let j=-2;j<=2;j++) {
          text(person.name,j*890+offset,i*320,845,252,null,"#ffffff36",1.4);
        }
      }
    });
    // O elenco entra alternadamente de cada lado, com rastro de impressão.
    const enter = ease(t*1.3), px = 800-s*(381+(1-enter)*780);
    const size = 664 + t*10 + 9*hit, angle = (id===3?.22:0) + s*(.065*Math.sin(t*1.52)-.03);
    star(px,462,516,team.color,t*.09,21,.61);
    star(px,462,456,team.dark,-t*.09,20,.73);
    portrait(id,px,455+13*Math.cos(t*PI),size,angle);
    for(let i=0; i<5; i++) {
      const a = i*1.26+t*.44;
      star(px + Math.cos(a)*366,453 + Math.sin(a)*361,24 + 12*hit,gold,t+i);
    }
    layer(x+s*933*(1-ease(t*1.48)),331, 1,-.058,()=>{
      ribbon(team.title,0,-144,379,77,ink,team.light);
      title(person.name,0,11,Math.min(757,person.name.length*115+125),170,white);
    });
    speech(person.lines,x,651,s,t-2.4);
  }

  function duel(pair,t) {
    stadium(1.09+.036*Math.cos(t*PI/2),.19);
    for (let i=0;i<2;i++) {
      const side=i?1:-1, id=pair*2+i, x=800+side*(385+34*Math.sin(t*PI/2));
      const move = (pair + Math.floor(t/2)) % 4;
      dancer(id,x,797,1.42*pop((t+.22)*1.4),t,move,pair+i*.25);
      ribbon(cast[id].name,800+side*400,128,480,99,teams[i].mid,"#fff",side*.05);
    }
    if (t<2) heart(800,416,196+hit*25,Math.sin(t*PI)*.22);
    else {
      const age=t-2;
      if(age<2) {
        sparks(800,436,age);
        const spark = 1-cut(age*1.6);
        star(800,421,460*spark,"#fff8d7",.15,17,.46);
        star(800,421,423*spark,gold,.15,17,.46);
      }
      vs(800,421,pop(age*2)*220 + hit*14);
    }
    paper(59,t);
  }

  function lineup(j,t) {
    const team=teams[j], s=j?1:-1;
    fill(team.dark);
    layer(800,450,1+.02*t,0,()=>{
      c.scale(-s,1);
      artAt(j?"pink":"blue",0,0,W,H);
    });
    fill(j?"#6302338c":"#001a5c8c");
    spray(800,420,team.color+"50",80,388,t*.004);
    for (let i of [0,2,1]) {
      const id = i*2+j;
      const x = 800 + 402*(i-1);
      const delay=[0,1,.5][i];
      layer(x,369+(i===1?0:47),pop((t+.22-delay)*1.4), (i-1)*.108, ()=>{
        portrait(id,0,7*Math.cos(t*PI+i), (i===1?538:456) + t*6);
      });
    }
    layer(800,685,pop(t-1),-.044,()=>{
      title(team.title,0,0,1200,168,team);
    });
    paper(70,t);
  }

  function finalDance(t) {
    stadium(1+.045*Math.sin(t*PI/4)+.024*hit,.05);
    paper(122,t);
    if (t<16) {
      const j = Math.floor(t/4)%2;
      const scale = 1.45+.05*Math.sin(t*PI/4);
      for (let i of [0,2,1]) {
        const x = 800 + (i-1)*490, id = i*2+j;
        const move = (Math.floor(t/2)+i)%4;
        dancer(id,x, i===1?827:756, i===1?scale:scale*.85,t,move,i*.4);
      }
      ribbon(teams[j].title,800,110,540,100,teams[j].mid, "#fff", -.03);
    } else {
      for (let i=0;i<6;i++) {
        const x = 160+i*256;
        const id = [4,2,0,1,3,5][i];
        dancer(id,x,762+56*Math.sin(i*PI/5),1.13,t,Math.floor(t/2)%4, i*.15);
      }
      title("QUEM VAI LEVAR?",800,150,1057,133,lemon,-.045);
    }
  }

  function finale() {
    if (b<128) {
      lineup(b<120?0:1,b%8);
    } else if (b<136) {
      const t=b-128;
      stadium(1.18,.37);
      spray(800,410,"#ffdf6366",92,350+.8*hit,t*.006);
      layer(800,323,pop(t+.1),0,()=>cup(0,0,518 +hit*12,t));
      for (let i=0;i<6;i++) {
        const s = i%2?1:-1, pair=Math.floor(i/2);
        portrait(i,800+s*(614+12*pair),139+pair*217,180+t*3+hit*13,-s*.18);
      }
      title(t<4?"TODO MUNDO":"QUER GANHAR!",800,729,1000,143,t<4?white:lemon,-.047);
    } else if (b<160) {
      finalDance(b-136);
    } else if (b<169) {
      mainTitle(b-160,true);
    } else {
      const t=b-169, count=3-Math.floor(t/2);
      stadium(1.23,.34);
      spray(800,450, "#ffffff44",93,423,t*.006);
      if(count>0) {
        const side = count%2 ? -1:1;
        const id=(3-count)*2;
        for(const j of [0,1]) {
          portrait(id+j,j?1348:252,478,475+hit*29,(j?1:-1)*.12);
        }
        layer(800,420,1 + (1-ease(t%2*2))*.4,-.048,()=>{
          title(String(count),0,0,315,519,side===1?teams[1]:teams[0]);
        });
      } else {
        const age=t-6;
        sparks(800,450,age);
        paper(167,age);
        layer(800,420, pop((age+.13)*2.2) + age*.034,-.08,()=>{
          title("VALENDO!",0,0,1180,269,lemon);
        });
      }
    }
  }

  const transitions = [4,12,20,26,30,32,40,48,56,64,72,80,88,96,104,112,120,128,136,140,144,148,152,160,169,175];

  function wipe() {
    const change = transitions.find(value => Math.abs(b-value) < .46);
    if (!change) return;
    const d = b - change;
    if ([30,32,136,160,175].includes(change)) {
      fill("rgba(255,248,207," + (.57*(1-cut(Math.abs(d)*3.4))) + ")");
      return;
    }
    const side = change % 16 ? 1 : -1;
    layer(800,450,1,0,()=>{
      c.scale(side,1);
      c.transform(1,0,-.31,1,0,0);
      c.translate(d*3930,0);
      fill(ink,-610,-500,1220,1000);
      fill(teams[side>0?0:1].mid,-570,-500,890,1000);
      fill(gold,481,-500,63,1000);
      fill("#fff",658,-500,14,1000);
      fill(ink,-688,-500,35,1000);
    });
  }

  // Mapa da gravação original, já descontados os 960 ms iniciais.
  // A fala e a entrada da banda têm tempos ligeiramente diferentes.
  function beatAt(s) {
    if (s < 15.08) return Math.max(0,(s-.18)/.5029);
    if (s < 16.19) return 30 + (s-15.08)/.555;
    return 32 + (s-16.19)/.50267;
  }

  function draw(seconds, reduced) {
    still = reduced;
    b = beatAt(seconds);
    if (still) b = b>=169 ? 169 + Math.floor((b-169)/2)*2 + 1 : Math.floor(b/4)*4 + 3.4;
    hit = still ? 0 : (1-b%1)**4;
    c = ctx;
    c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
    if (b < 32) overture();
    else if (b < 40) mainTitle(b-32, false);
    else if (b < 112) {
      const pair = Math.floor((b-40)/24), t = (b-40)%24;
      if (t<16) solo(pair*2+Math.floor(t/8),t%8);
      else duel(pair,t-16);
    } else finale();
    if (!still) wipe();
  }

  function resize() {
    const scale = Math.min(1.5, Math.min(innerWidth/W, innerHeight/H) * devicePixelRatio);
    canvas.width = Math.round(W*scale);
    canvas.height = Math.round(H*scale);
  }

  const images = [...cast.map(p=>p.name), "ringue", "trofeu", "blue", "pink"];
  const fontReady = document.fonts.load("900 100px Cartaz").catch(()=>{}).then(()=>{
    cache.clear();
    poster();
  });
  const ready = Promise.all([fontReady, ...images.map(key=>{
    const image = new Image();
    image.src = key==="blue" ? "./assets/time-machista.webp" :
      key==="pink" ? "./assets/time-feminista.webp" :
        "./assets/abertura/"+key.toLowerCase()+".webp";
    return image.decode().then(()=>{ art[key]=image; }).catch(()=>{});
  })]);
  resize();
  poster();
  return { draw, poster, ready, resize };
}
