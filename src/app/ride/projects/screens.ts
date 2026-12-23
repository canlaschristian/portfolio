import type { Painter } from '../painting';
import { PALETTE } from '../palette';

/*
 * The pictures on the three screens: samples of what could stand here, without names or numbers.
 * Swap them for pictures of real projects once there are some.
 */

/** The size of a screen, and the height of its middle, in metres. */
export const SCREEN = { width: 0.82, height: 0.5, y: 1.6225 } as const;

/** One for each project, in the order of `content/projects.ts`. */
export const SCREENS: readonly Painter[] = [
  behindGlass(paintDashboard),
  behindGlass(paintBookings),
  behindGlass(paintPhones),
];

/** A dark frame with soft corners, so that it reads as a screen and not as a sheet of paper. */
function behindGlass(paint: Painter): Painter {
  return (g, width, height) => {
    const rim = width * 0.013;
    const innerWidth = width - rim * 2;
    const innerHeight = height - rim * 2;
    g.fillStyle = '#0f111a';
    g.fillRect(0, 0, width, height);
    g.save();
    g.beginPath();
    g.roundRect(rim, rim, innerWidth, innerHeight, rim * 1.3);
    g.clip();
    g.translate(rim, rim);
    paint(g, innerWidth, innerHeight);
    g.restore();
  };
}

type Point = readonly [x: number, y: number];

/** Three brushes. All their places and sizes are shares of the width and the height of the screen. */
function brushes(g: CanvasRenderingContext2D, width: number, height: number) {
  return {
    /** `x`, `y`: its upper left corner. */
    box(colour: string, x: number, y: number, w: number, h: number): void {
      g.fillStyle = colour;
      g.fillRect(width * x, height * y, width * w, height * h);
    },
    /** `x`, `y`: its middle. The radius is a share of the height. */
    dot(colour: string, x: number, y: number, radius: number): void {
      g.fillStyle = colour;
      g.beginPath();
      g.arc(width * x, height * y, height * radius, 0, 2 * Math.PI);
      g.fill();
    },
    /** Its thickness is a share of the width. */
    line(colour: string, thickness: number, ...points: readonly Point[]): void {
      g.strokeStyle = colour;
      g.lineWidth = width * thickness;
      g.beginPath();
      for (const [x, y] of points) {
        g.lineTo(width * x, height * y);
      }
      g.stroke();
    },
  };
}

/** Inventory: a menu, three key figures, a chart, and a list with the state of every item. */
function paintDashboard(g: CanvasRenderingContext2D, width: number, height: number): void {
  const { box, dot } = brushes(g, width, height);
  const { cobalt, red, green, yellow, coral } = PALETTE;
  box('#f4f7fb', 0, 0, 1, 1);

  box('#17233f', 0, 0, 0.17, 1);
  box(yellow, 0.035, 0.07, 0.1, 0.045);
  for (let i = 0; i < 6; i++) {
    const length = 0.07 + ((i * 7) % 4) * 0.01;
    box(i === 0 ? '#ffffff' : '#4a5a80', 0.035, 0.2 + i * 0.09, length, 0.028);
  }

  [cobalt, red, green].forEach((colour, i) => {
    const x = 0.21 + i * 0.262;
    box('#ffffff', x, 0.07, 0.242, 0.2);
    box(colour, x + 0.02, 0.11, 0.1, 0.06);
    box('#c4cddd', x + 0.02, 0.205, 0.15, 0.024);
  });

  box('#ffffff', 0.21, 0.32, 0.5, 0.61);
  const months = [0.35, 0.52, 0.44, 0.7, 0.6, 0.86, 0.74, 0.95];
  months.forEach((value, i) => {
    const isLatest = i === months.length - 1;
    const x = 0.24 + i * 0.057;
    box(isLatest ? coral : cobalt, x, 0.88 - value * 0.46, 0.036, value * 0.46);
  });

  box('#ffffff', 0.734, 0.32, 0.242, 0.61);
  [green, yellow, green, red, green, yellow].forEach((colour, i) => {
    dot(colour, 0.765, 0.4 + i * 0.09, 0.018);
    box('#c4cddd', 0.79, 0.388 + i * 0.09, 0.1 + ((i * 5) % 4) * 0.018, 0.024);
  });
}

/** Bookings: a calendar of four weeks, with one or two of them on some of the days. */
function paintBookings(g: CanvasRenderingContext2D, width: number, height: number): void {
  const { box } = brushes(g, width, height);
  const { teal, cream, yellow, coral, cobalt, mango, green, pink } = PALETTE;
  const colours = [coral, cobalt, mango, green, pink];
  box('#fffaf0', 0, 0, 1, 1);

  box(teal, 0, 0, 1, 0.15);
  box(cream, 0.05, 0.055, 0.24, 0.045);
  box(yellow, 0.78, 0.04, 0.17, 0.075);

  for (let week = 0; week < 4; week++) {
    for (let day = 0; day < 7; day++) {
      const x = 0.05 + day * 0.1305;
      const y = 0.2 + week * 0.19;
      box('#ffffff', x, y, 0.118, 0.17);
      g.strokeStyle = '#e4dcc6';
      g.lineWidth = 2;
      g.strokeRect(width * x, height * y, width * 0.118, height * 0.17);

      /** Looks like chance, but every visitor sees the same calendar. */
      const mix = ((week * 7 + day) * 5) % 9;
      if (mix < 5) {
        box(colours[mix], x + 0.01, y + 0.06, 0.098, 0.038);
      }
      if (mix < 5 && mix % 2) {
        box(colours[(mix + 2) % 5], x + 0.01, y + 0.108, 0.07, 0.038);
      }
    }
  }
}

/** Field service: one phone with a list of jobs, and one with the way to the next of them. */
function paintPhones(g: CanvasRenderingContext2D, width: number, height: number): void {
  const { box, dot, line } = brushes(g, width, height);
  const { ink, pink, cobalt, green, mango, coral } = PALETTE;

  /** A tilted phone with its middle at `x`. `paint` paints its screen, with the middle at 0, 0. */
  const phone = (x: number, tilt: number, paint: () => void) => {
    g.save();
    g.translate(width * x, height * 0.56);
    g.rotate(tilt);
    g.fillStyle = ink;
    g.beginPath();
    g.roundRect(-width * 0.14, -height * 0.47, width * 0.28, height * 1.04, width * 0.03);
    g.fill();
    g.beginPath();
    g.roundRect(-width * 0.127, -height * 0.445, width * 0.254, height, width * 0.02);
    g.clip();
    box('#ffffff', -0.2, -0.5, 0.4, 1.2);
    paint();
    g.restore();
  };

  box(pink, 0, 0, 1, 1);

  phone(0.32, -0.1, () => {
    box(cobalt, -0.14, -0.47, 0.28, 0.17);
    for (let i = 0; i < 6; i++) {
      const down = i * 0.135;
      box(i === 1 ? '#fff0c4' : '#f2f4f8', -0.11, -0.25 + down, 0.22, 0.11);
      dot([green, mango, green][i] ?? '#c4cddd', -0.08, -0.195 + down, 0.025);
      box('#9aa6bd', -0.05, -0.21 + down, 0.13, 0.025);
    }
  });

  phone(0.68, 0.09, () => {
    box('#cfe9d6', -0.14, -0.47, 0.28, 1.1);
    line('#ffffff', 0.02, [-0.2, -0.1], [0.2, 0.16]);
    line('#ffffff', 0.02, [0.03, -0.5], [-0.05, 0.6]);
    line(coral, 0.012, [-0.09, -0.04], [-0.005, 0.02], [-0.03, 0.3]);
    dot(coral, -0.03, 0.3, 0.04);
    box('#ffffff', -0.11, -0.4, 0.22, 0.1);
  });
}
