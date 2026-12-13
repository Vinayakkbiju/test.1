/**
 * KEY WEAR — Interactive Pixel-Art OLED Screen Engine
 * Renders crisp monochrome electric-cyan (#00CFCB) + white OLED graphics
 * for feature cards and the flagship PDP interactive device simulator.
 */
(function (global) {
  'use strict';

  const KW = (global.KEYWEAR = global.KEYWEAR || {});

  const CYAN = '#00CFCB';
  const WHITE = '#F4FFFF';
  const DIM = 'rgba(0, 207, 203, 0.22)';
  const BG = '#07090C';

  const REDUCED_MOTION =
    global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function drawPixelGrid(ctx, w, h, cols, rows, drawPixelFn) {
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, w, h);

    // Subtle OLED pixel matrix texture
    const cellW = w / cols;
    const cellH = h / rows;
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let y = 0; y < rows; y += 2) {
      ctx.fillRect(0, y * cellH, w, 1);
    }

    function px(x, y, color) {
      if (x < 0 || y < 0 || x >= cols || y >= rows) return;
      ctx.fillStyle = color || CYAN;
      ctx.fillRect(
        Math.floor(x * cellW),
        Math.floor(y * cellH),
        Math.ceil(cellW - 0.6),
        Math.ceil(cellH - 0.6)
      );
    }

    function rect(x, y, rw, rh, color) {
      for (let iy = 0; iy < rh; iy++) {
        for (let ix = 0; ix < rw; ix++) {
          px(x + ix, y + iy, color);
        }
      }
    }

    drawPixelFn(px, rect);
  }

  // Pixel 3x5 digits for crisp OLED clock & scores
  const DIGITS = {
    '0': ['111', '101', '101', '101', '111'],
    '1': ['010', '110', '010', '010', '111'],
    '2': ['111', '001', '111', '100', '111'],
    '3': ['111', '001', '111', '001', '111'],
    '4': ['101', '101', '111', '001', '001'],
    '5': ['111', '100', '111', '001', '111'],
    '6': ['111', '100', '111', '101', '111'],
    '7': ['111', '001', '001', '010', '010'],
    '8': ['111', '101', '111', '101', '111'],
    '9': ['111', '101', '111', '001', '111'],
    ':': ['0', '1', '0', '1', '0']
  };

  function drawBitmapText(px, text, startX, startY, color) {
    let cursorX = startX;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const glyph = DIGITS[ch];
      if (!glyph) {
        cursorX += 2;
        continue;
      }
      for (let r = 0; r < glyph.length; r++) {
        for (let c = 0; c < glyph[r].length; c++) {
          if (glyph[r][c] === '1') {
            px(cursorX + c, startY + r, color);
          }
        }
      }
      cursorX += glyph[0].length + 1;
    }
  }

  function createOLEDEngine(canvas, options) {
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    const opts = Object.assign({ mode: 'faces', interactive: false }, options || {});

    const cols = 32;
    const rows = 20;
    let mode = opts.mode;
    let tick = 0;
    let faceIndex = 0;
    let rafId = null;
    let lastTime = 0;

    // Interactive state for mini-games & gyroscope
    let tiltX = 0;
    let tiltY = 0;
    let dinoY = 0;
    let dinoVy = 0;
    let cactusX = 30;
    let dinoScore = 0;
    let flappyY = 9;
    let flappyVy = 0;
    let pipeX = 28;
    let pipeGapY = 9;
    let hapticPulse = 0;

    const FACES = ['happy', 'wink', 'hearts', 'chill', 'surprised'];

    function drawFace(px, rect, mood, blink) {
      const ox = Math.round(tiltX * 2);
      const oy = Math.round(tiltY * 1.5);

      if (blink) {
        rect(7 + ox, 8 + oy, 5, 1, CYAN);
        rect(20 + ox, 8 + oy, 5, 1, CYAN);
        rect(14 + ox, 13 + oy, 4, 1, WHITE);
        return;
      }

      if (mood === 'happy') {
        // ^ ^ curved pixel eyes
        px(7 + ox, 9 + oy, CYAN);
        px(8 + ox, 8 + oy, CYAN);
        px(9 + ox, 7 + oy, WHITE);
        px(10 + ox, 8 + oy, CYAN);
        px(11 + ox, 9 + oy, CYAN);

        px(20 + ox, 9 + oy, CYAN);
        px(21 + ox, 8 + oy, CYAN);
        px(22 + ox, 7 + oy, WHITE);
        px(23 + ox, 8 + oy, CYAN);
        px(24 + ox, 9 + oy, CYAN);

        px(13 + ox, 12 + oy, WHITE);
        rect(14 + ox, 13 + oy, 4, 1, WHITE);
        px(18 + ox, 12 + oy, WHITE);
      } else if (mood === 'wink') {
        // Left ^ right open square eye
        px(7 + ox, 9 + oy, CYAN);
        px(8 + ox, 8 + oy, CYAN);
        px(9 + ox, 7 + oy, WHITE);
        px(10 + ox, 8 + oy, CYAN);
        px(11 + ox, 9 + oy, CYAN);

        rect(20 + ox, 7 + oy, 4, 4, CYAN);
        px(21 + ox, 8 + oy, WHITE);

        rect(13 + ox, 13 + oy, 5, 1, WHITE);
        px(18 + ox, 12 + oy, WHITE);
      } else if (mood === 'hearts') {
        const drawHeart = function (hx, hy) {
          px(hx, hy, CYAN);
          px(hx + 2, hy, CYAN);
          rect(hx - 1, hy + 1, 5, 1, CYAN);
          rect(hx, hy + 2, 3, 1, WHITE);
          px(hx + 1, hy + 3, CYAN);
        };
        drawHeart(8 + ox, 7 + oy);
        drawHeart(21 + ox, 7 + oy);
        rect(14 + ox, 13 + oy, 4, 1, WHITE);
      } else if (mood === 'chill') {
        // Pixel sunglasses
        rect(6 + ox, 7 + oy, 7, 3, CYAN);
        rect(13 + ox, 8 + oy, 6, 1, CYAN);
        rect(19 + ox, 7 + oy, 7, 3, CYAN);
        px(8 + ox, 8 + oy, WHITE);
        px(21 + ox, 8 + oy, WHITE);
        rect(14 + ox, 13 + oy, 4, 1, WHITE);
        px(18 + ox, 12 + oy, WHITE);
      } else {
        // Surprised cute O
        rect(8 + ox, 7 + oy, 3, 3, CYAN);
        px(9 + ox, 8 + oy, WHITE);
        rect(21 + ox, 7 + oy, 3, 3, CYAN);
        px(22 + ox, 8 + oy, WHITE);
        rect(15 + ox, 12 + oy, 2, 2, WHITE);
      }
    }

    function renderFrame() {
      const w = canvas.width;
      const h = canvas.height;

      drawPixelGrid(ctx, w, h, cols, rows, function (px, rect) {
        if (mode === 'faces') {
          const mood = FACES[faceIndex % FACES.length];
          const blink = !REDUCED_MOTION && tick % 46 > 42;
          drawFace(px, rect, mood, blink);
        } else if (mode === 'time') {
          const now = new Date();
          const hh = String(now.getHours()).padStart(2, '0');
          const mm = String(now.getMinutes()).padStart(2, '0');
          const sep = REDUCED_MOTION || Math.floor(tick / 6) % 2 === 0 ? ':' : ' ';
          drawBitmapText(px, hh + sep + mm, 7, 7, WHITE);
          // Subtle top status bar pixels
          rect(3, 2, 5, 1, DIM);
          rect(24, 2, 5, 2, CYAN);
          px(29, 2, CYAN);
        } else if (mode === 'notify') {
          // Envelope / message alert icon pulsing
          const bounce = REDUCED_MOTION ? 0 : tick % 16 < 8 ? 0 : -1;
          rect(7, 5 + bounce, 18, 10, DIM);
          // Outline
          rect(7, 5 + bounce, 18, 1, CYAN);
          rect(7, 14 + bounce, 18, 1, CYAN);
          rect(7, 5 + bounce, 1, 10, CYAN);
          rect(24, 5 + bounce, 1, 10, CYAN);
          // Flap
          for (let i = 0; i < 6; i++) {
            px(8 + i, 6 + i + bounce, WHITE);
            px(23 - i, 6 + i + bounce, WHITE);
          }
          // Notification dot
          rect(23, 3 + bounce, 3, 3, WHITE);
        } else if (mode === 'gps') {
          // Radar rings & crisp location pin
          const pulse = REDUCED_MOTION ? 1 : (tick % 18) / 18;
          if (pulse < 0.7) {
            rect(11, 14, 10, 1, DIM);
            rect(13, 15, 6, 1, DIM);
          }
          // Pin head
          rect(14, 4, 4, 1, CYAN);
          rect(13, 5, 6, 4, CYAN);
          rect(15, 6, 2, 2, BG);
          rect(14, 9, 4, 2, CYAN);
          rect(15, 11, 2, 2, WHITE);
          // Corner crosshairs
          rect(3, 3, 3, 1, DIM);
          rect(3, 3, 1, 3, DIM);
          rect(26, 3, 3, 1, DIM);
          rect(28, 3, 1, 3, DIM);
        } else if (mode === 'dino') {
          // Ground line
          rect(1, 16, 30, 1, DIM);
          // Update simple dino physics
          if (!REDUCED_MOTION) {
            dinoVy -= 0.55;
            dinoY += dinoVy;
            if (dinoY < 0) {
              dinoY = 0;
              dinoVy = 0;
            }
            cactusX -= 0.7;
            if (cactusX < 1) {
              cactusX = 30;
              dinoScore = (dinoScore + 1) % 99;
            }
            // Auto-hop in non-interactive preview mode
            if (!opts.interactive && cactusX < 11 && cactusX > 7 && dinoY === 0) {
              dinoVy = 2.6;
            }
          }
          const dy = 12 - Math.round(dinoY);
          // Cute pixel dino
          rect(5, dy, 3, 2, WHITE);
          rect(4, dy + 2, 3, 2, CYAN);
          px(4, dy + 4, CYAN);
          px(6, dy + 4, CYAN);
          // Obstacle cactus
          const cx = Math.round(cactusX);
          rect(cx, 13, 2, 3, CYAN);
          px(cx - 1, 14, CYAN);
          // Score top-right
          drawBitmapText(px, String(dinoScore).padStart(2, '0'), 22, 2, DIM);
        } else if (mode === 'flappy') {
          if (!REDUCED_MOTION) {
            flappyVy += 0.22;
            flappyY += flappyVy;
            if (flappyY > 17) {
              flappyY = 9;
              flappyVy = -1.1;
            }
            if (flappyY < 1) {
              flappyY = 1;
              flappyVy = 0;
            }
            pipeX -= 0.55;
            if (pipeX < -2) {
              pipeX = 31;
              pipeGapY = 6 + ((tick * 3) % 7);
            }
            if (!opts.interactive && flappyY > pipeGapY + 1) {
              flappyVy = -1.25;
            }
          }
          // Pipes
          const pxPipe = Math.round(pipeX);
          rect(pxPipe, 0, 3, Math.max(1, pipeGapY - 3), DIM);
          rect(pxPipe, pipeGapY + 4, 3, 20, DIM);
          // Bird
          const by = Math.round(flappyY);
          rect(8, by, 3, 2, WHITE);
          px(11, by + 1, CYAN);
        } else if (mode === 'gyro') {
          // Horizon frame + live tilt bubble
          rect(4, 3, 24, 1, DIM);
          rect(4, 16, 24, 1, DIM);
          rect(4, 3, 1, 14, DIM);
          rect(27, 3, 1, 14, DIM);

          const autoX = REDUCED_MOTION ? 0 : Math.sin(tick * 0.14) * 6;
          const autoY = REDUCED_MOTION ? 0 : Math.cos(tick * 0.11) * 3;
          const bx = Math.round(15 + (opts.interactive ? tiltX * 8 : autoX));
          const by = Math.round(9 + (opts.interactive ? tiltY * 4 : autoY));
          rect(bx - 1, by - 1, 3, 3, CYAN);
          px(bx, by, WHITE);
        } else if (mode === 'haptic') {
          // Expanding tactile wave rings
          const step = REDUCED_MOTION ? 1 : (tick % 14);
          rect(14, 8, 4, 4, WHITE);
          if (step > 2 || hapticPulse > 0) {
            rect(11, 6, 1, 8, CYAN);
            rect(20, 6, 1, 8, CYAN);
          }
          if (step > 6 || hapticPulse > 0) {
            rect(8, 4, 1, 12, DIM);
            rect(23, 4, 1, 12, DIM);
          }
          if (hapticPulse > 0) hapticPulse--;
        } else if (mode === 'charge') {
          // Battery shell + animated fill + lightning pixel
          rect(6, 6, 18, 1, WHITE);
          rect(6, 13, 18, 1, WHITE);
          rect(6, 6, 1, 8, WHITE);
          rect(23, 6, 1, 8, WHITE);
          rect(24, 8, 2, 4, WHITE);

          const fillBars = REDUCED_MOTION ? 4 : (Math.floor(tick / 5) % 5) + 1;
          for (let b = 0; b < fillBars; b++) {
            rect(8 + b * 3, 8, 2, 4, CYAN);
          }
        }
      });
    }

    let paused = false;

    function loop(ts) {
      if (paused) {
        rafId = null;
        return;
      }
      if (!lastTime || ts - lastTime >= 95) {
        lastTime = ts;
        tick++;
        if (mode === 'faces' && !opts.interactive && tick % 36 === 0) {
          faceIndex = (faceIndex + 1) % FACES.length;
        }
        renderFrame();
      }
      if (!REDUCED_MOTION) {
        rafId = global.requestAnimationFrame(loop);
      }
    }

    renderFrame();
    if (!REDUCED_MOTION) {
      rafId = global.requestAnimationFrame(loop);
    }

    return {
      setPaused: function (p) {
        paused = !!p;
        if (!paused && !rafId && !REDUCED_MOTION) {
          rafId = global.requestAnimationFrame(loop);
        }
      },
      setMode: function (nextMode) {
        mode = nextMode;
        dinoY = 0;
        dinoVy = 0;
        flappyY = 9;
        flappyVy = 0;
        renderFrame();
      },
      getMode: function () {
        return mode;
      },
      pressAction: function () {
        if (mode === 'faces') {
          faceIndex = (faceIndex + 1) % FACES.length;
        } else if (mode === 'dino' && dinoY === 0) {
          dinoVy = 2.8;
        } else if (mode === 'flappy') {
          flappyVy = -1.65;
        } else if (mode === 'haptic') {
          hapticPulse = 10;
        }
        renderFrame();
      },
      setTilt: function (x, y) {
        tiltX = Math.max(-1, Math.min(1, x));
        tiltY = Math.max(-1, Math.min(1, y));
        renderFrame();
      },
      destroy: function () {
        if (rafId) global.cancelAnimationFrame(rafId);
      }
    };
  }

  KW.createOLEDEngine = createOLEDEngine;
})(window);
