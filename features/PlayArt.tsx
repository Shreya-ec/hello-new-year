import Image from "next/image";
import type { ReactNode } from "react";
import s from "./play.module.css";

export function Stage({
  title,
  children,
  tone,
}: {
  title: string;
  children: ReactNode;
  tone: string;
}) {
  return (
    <div className={s.stage + " " + tone}>
      <div className={s.inside}>
        <div className={s.mast}>
          <i aria-hidden />
          <h1>{title}</h1>
          <i aria-hidden />
        </div>
        {children}
      </div>
    </div>
  );
}

export const signs = ["Moon", "Sun", "Star"] as const;
export const signPaths = [
  "M62 9A42 42 0 1 0 92 66A38 38 0 0 1 62 9Z M74 22Q75 34 86 35Q75 36 74 48Q73 36 62 35Q73 34 74 22",
  "M50 0L55 26L69 4L64 30L85 15L70 36L96 31L74 45L100 50L74 55L96 69L70 64L85 85L64 70L69 96L55 74L50 100L45 74L31 96L36 70L15 85L30 64L4 69L26 55L0 50L26 45L4 31L30 36L15 15L36 30L31 4L45 26Z M50 32A18 18 0 1 0 50 68A18 18 0 1 0 50 32",
  "M50 0Q54 43 94 23Q58 50 94 77Q54 57 50 100Q46 57 6 77Q42 50 6 23Q46 43 50 0 M50 35L55 45L65 50L55 55L50 65L45 55L35 50L45 45Z",
];
export function Oracle({ id }: { id: number }) {
  return (
    <svg viewBox="0 0 200 320" aria-hidden>
      <g fill="none" stroke="currentColor">
        <rect x="8" y="8" width="184" height="304" rx="9" />
        <rect x="15" y="15" width="170" height="290" rx="80" />
        <ellipse
          cx="100"
          cy="160"
          rx="75"
          ry="132"
          strokeDasharray="1 5"
          strokeWidth="2"
        />
        <circle cx="100" cy="160" r="55" />
        {Array.from({ length: 48 }, (_, i) => (
          <path
            key={i}
            transform={`rotate(${7.5 * i} 100 160)`}
            d={i % 2 ? "M100 101v-4" : "M100 101v-10"}
          />
        ))}
      </g>
      <g fill="currentColor">
        <path
          transform="translate(55 115) scale(.9)"
          d={signPaths[id]}
          fillRule="evenodd"
        />
        {[0, 180].map((a) => (
          <g key={a} transform={`rotate(${a} 100 160)`}>
            <path d="M100 44Q101 66 116 66Q101 67 100 87Q99 67 84 66Q99 66 100 44 M22 15L27 22L22 29L17 22Z M178 15L183 22L178 29L173 22Z" />
            <circle cx="69" cy="85" r="2.4" />
            <circle cx="131" cy="85" r="2.4" />
          </g>
        ))}
      </g>
    </svg>
  );
}
export const colours = ["#d2baff", "#ffdb8a", "#ffadab", "#9de2d0"];
const wheelIcons = [
  signPaths[1],
  signPaths[0],
  "M22 8H78Q92 8 92 22V78Q92 92 78 92H22Q8 92 8 78V22Q8 8 22 8 M29 22a7 7 0 1 0 .1 0M71 22a7 7 0 1 0 .1 0M50 43a7 7 0 1 0 .1 0M29 64a7 7 0 1 0 .1 0M71 64a7 7 0 1 0 .1 0",
  "M50 90L12 51C-14 21 28 -6 50 23C72 -6 114 21 88 51Z",
];

export function Wheel({ spin, duration }: { spin: number; duration: number }) {
  return (
    <>
      <span
        className={s.rotor}
        style={{
          transform: `rotate(${spin}deg)`,
          transitionDuration: spin ? duration + "ms" : undefined,
        }}
        aria-hidden
      >
        {/* Repeat the four enamel colours on the opposite half. */}
        <Image src="/prize-wheel.webp" alt="" width={900} height={900} />
        <Image src="/prize-wheel.webp" alt="" width={900} height={900} />
        <svg viewBox="-210 -210 420 420" fill="#351735">
          {Array.from({ length: 8 }, (_, i) => (
            <g key={i} transform={`rotate(${i * 45})`}>
              <path
                transform="translate(-26 -144) scale(.52)"
                d={wheelIcons[i % 4]}
                fillRule="evenodd"
              />
            </g>
          ))}
        </svg>
      </span>
      <svg viewBox="-210 -210 420 420" aria-hidden>
        <text
          textAnchor="middle"
          y="7"
          fontSize="19"
          fontFamily="var(--number)"
          fontWeight="700"
          letterSpacing="2"
          fill="#fff1bd"
        >
          SPIN
        </text>
        <path
          d="M-18 -205Q0 -215 18 -205L0 -158Z"
          fill="#411834"
          stroke="#ffdf94"
          strokeWidth="3"
        />
        <circle cy="-196" r="6" fill="#ffdf94" />
      </svg>
    </>
  );
}
