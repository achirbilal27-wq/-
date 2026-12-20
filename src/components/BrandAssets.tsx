import React from "react";
import { TreatmentCenter } from "../types";

export function RecoveryLogoMark({ className = "w-14 h-12" }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 68" className={className} fill="none" aria-hidden="true">
      {/* Outer left leaf */}
      <path
        d="M39 65C21 56 8 40 4 15C19 20 31 33 39 65Z"
        fill="#16924A"
      />
      {/* Outer right leaf */}
      <path
        d="M41 65C59 56 72 40 76 15C61 20 49 33 41 65Z"
        fill="#0A5C3B"
      />
      {/* Inner lighter leaf curves */}
      <path
        d="M39.5 64C29 48 25 32 23 18C32 28 36 42 39.5 64Z"
        fill="#2BB362"
        opacity="0.9"
      />
      <path
        d="M40.5 64C51 48 55 32 57 18C48 28 44 42 40.5 64Z"
        fill="#148046"
        opacity="0.92"
      />
      {/* Rising person figure */}
      <circle cx="40" cy="24" r="6.5" fill="#0B5439" />
      <path
        d="M21 25C29 33 51 33 59 25C54 43 46 53 40 59C34 53 26 43 21 25Z"
        fill="#17934B"
      />
      <path
        d="M28 31C34 36 46 36 52 31C48 43 44 49 40 53C36 49 32 43 28 31Z"
        fill="#FFFFFF"
        opacity="0.92"
      />
      <path
        d="M30 33C35 37 45 37 50 33C47 41 43 46 40 49C37 46 33 41 30 33Z"
        fill="#138443"
      />
    </svg>
  );
}

export function AlgeriaFlagIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <clipPath id="dz-flag-circle">
        <circle cx="16" cy="16" r="15" />
      </clipPath>
      <g clipPath="url(#dz-flag-circle)">
        <rect x="0" y="0" width="16" height="32" fill="#006633" />
        <rect x="16" y="0" width="16" height="32" fill="#FFFFFF" />
        <circle cx="16.5" cy="16" r="7.5" fill="#D21034" />
        <circle cx="18.3" cy="16" r="6" fill="#FFFFFF" />
        <circle cx="16" cy="16" r="5.6" fill="#006633" opacity="0.1" />
        <polygon
          points="18.6,13.1 19.3,15.2 21.5,15.2 19.7,16.5 20.4,18.6 18.6,17.3 16.8,18.6 17.5,16.5 15.7,15.2 17.9,15.2"
          fill="#D21034"
        />
      </g>
      <circle cx="16" cy="16" r="15" fill="none" stroke="#DCE7E5" strokeWidth="1" />
    </svg>
  );
}

export function ProgressRing({
  percentage,
  size = 128,
  strokeWidth = 11,
  id = "recovery-ring",
}: {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  id?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(percentage)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <defs>
          <linearGradient id={id} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#095638" />
            <stop offset="60%" stopColor="#148d49" />
            <stop offset="100%" stopColor="#28b861" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#DCE7E3"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${id})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 500ms cubic-bezier(0.16, 1, 0.3, 1)" }}
        />
      </svg>
      <span className="absolute text-[28px] font-extrabold tracking-tight text-[#0C2B3C] tabular-nums">
        {clamped}%
      </span>
    </div>
  );
}

export function HeroBotanicalOverlay() {
  return (
    <svg
      viewBox="0 0 280 260"
      className="w-56 md:w-64 h-auto pointer-events-none select-none opacity-85"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M280 260C258 205 232 162 204 128C226 170 236 212 240 260H280Z"
        fill="#158E48"
        opacity="0.7"
      />
      <path
        d="M250 260C226 206 184 152 132 130C156 178 190 220 220 260H250Z"
        fill="#5EC28A"
        opacity="0.52"
      />
      <path
        d="M236 260C208 188 214 98 242 22C194 76 172 150 184 260H236Z"
        fill="#82D1A5"
        opacity="0.45"
      />
      <path
        d="M280 260C244 218 208 200 156 198C186 228 216 248 248 260H280Z"
        fill="#1FA155"
        opacity="0.58"
      />
    </svg>
  );
}

export function AlgeriaMapSvg({
  centers,
  selectedId,
  onSelectCenter,
  compact = false,
}: {
  centers: TreatmentCenter[];
  selectedId?: string | null;
  onSelectCenter: (center: TreatmentCenter) => void;
  compact?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 230 215"
      className={compact ? "w-full max-w-[175px] h-auto" : "w-full max-w-[340px] h-auto"}
      role="img"
      aria-label="Algeria treatment centers map"
    >
      {/* Subtle Algeria landmass outline */}
      <path
        d="M44 48 L72 40 L108 32 L145 27 L173 30 L177 56 L184 78 L175 104 L182 126 L195 148 L184 168 L156 182 L134 198 L108 194 L82 174 L56 154 L36 132 L26 112 L34 94 L32 72 Z"
        fill="#DFF2E6"
        stroke="#168C4A"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Faint inner topographic lines for calm realism */}
      <path
        d="M52 72 Q108 62 162 66 M48 118 Q112 106 170 116"
        stroke="#B5DDC3"
        strokeWidth="1"
        strokeDasharray="3 4"
        fill="none"
      />
      {/* Interactive center pins */}
      {centers.map((center) => {
        const isSelected = selectedId === center.id;
        return (
          <g
            key={center.id}
            transform={`translate(${center.mapX}, ${center.mapY})`}
            className="cursor-pointer transition-transform duration-150 hover:scale-110"
            onClick={() => onSelectCenter(center)}
          >
            {isSelected && (
              <circle r="13" fill="#17904B" opacity="0.22" />
            )}
            <path
              d="M0 -13 C-5.5 -13 -9.5 -8.8 -9.5 -3.6 C-9.5 3 0 11 0 11 C0 11 9.5 3 9.5 -3.6 C9.5 -8.8 5.5 -13 0 -13 Z"
              fill={isSelected ? "#0A4F33" : "#126E45"}
              stroke="#FFFFFF"
              strokeWidth="1.4"
            />
            <circle cy="-3.8" r="3" fill="#FFFFFF" />
            {!compact && (
              <text
                y="22"
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="700"
                fill="#0D422E"
                className="select-none pointer-events-none"
              >
                {center.wilaya.ar}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function AlgiersSkylineSilhouette() {
  return (
    <svg
      viewBox="0 0 220 68"
      className="w-full h-auto opacity-35 pointer-events-none select-none"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M0 68V42H18V28H34V42H46V20L52 10L58 20V42H70V32H88V44H104V18H116V44H128V30C128 24 138 24 138 30V44H154V12L160 4L166 12V44H180V34H198V42H220V68H0Z"
        fill="#7EB7C2"
      />
      <path
        d="M12 68V52H26V68M46 68V50H60V68M94 68V54H110V68M146 68V52H164V68M188 68V50H204V68"
        stroke="#FFFFFF"
        strokeWidth="1.4"
        opacity="0.6"
      />
    </svg>
  );
}

export function FooterAlgerianWave() {
  return (
    <svg
      viewBox="0 0 420 96"
      className="h-full w-auto max-w-[340px] pointer-events-none select-none"
      preserveAspectRatio="xMaxYMax slice"
      aria-hidden="true"
    >
      {/* Green sweeping wave */}
      <path
        d="M0 96 C95 88 155 18 245 20 C315 22 365 56 420 40 L420 96 Z"
        fill="#0D6E3B"
      />
      {/* White inner ribbon */}
      <path
        d="M65 96 C150 86 198 34 282 40 C342 44 378 68 420 58 L420 96 Z"
        fill="#FFFFFF"
        opacity="0.96"
      />
      {/* Soft green edge wash */}
      <path
        d="M168 96 C235 84 295 72 420 82 L420 96 Z"
        fill="#0D6E3B"
        opacity="0.9"
      />
      {/* Crescent & star */}
      <g transform="translate(242, 54) scale(0.88)">
        <circle cx="0" cy="0" r="19" fill="#D21034" />
        <circle cx="5.5" cy="0" r="15.2" fill="#FFFFFF" />
        <polygon
          points="7.5,-7 9.4,-1.2 15.5,-1.2 10.6,2.4 12.5,8.2 7.5,4.6 2.5,8.2 4.4,2.4 -0.5,-1.2 5.6,-1.2"
          fill="#D21034"
          transform="translate(2, 0) scale(0.75)"
        />
      </g>
    </svg>
  );
}

export function HeartLineMark({ className = "w-14 h-12" }: { className?: string }) {
  return (
    <svg viewBox="0 0 72 56" className={className} fill="none" aria-hidden="true">
      <path
        d="M6 48 C18 48 34 40 44 26 C52 14 48 4 38 4 C31 4 27 10 26 14 C25 10 20 5 13 6 C4 7 1 17 6 26 C11 35 28 45 64 50"
        stroke="#0E6241"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
