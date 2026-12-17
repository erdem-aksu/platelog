'use client';

import { useMemo } from 'react';
import { muscleLabel } from '@/lib/labels';
import { t } from '@/lib/i18n';

export type SvgHeatmapPalette = 'sky' | 'heat' | 'emerald';

export interface SvgMuscleHeatmapProps {
  /** Map of muscle key (e.g. 'chest', 'lats', 'quadriceps') -> normalized intensity 0..1 */
  intensities: Record<string, number>;
  palette?: SvgHeatmapPalette;
  selectedMuscle?: string | null;
  onSelectMuscle?: (muscle: string) => void;
  className?: string;
}

/**
 * Mirrors an absolute SVG path (supporting M, L, C, Q, Z) horizontally around x = axisX.
 */
function mirrorPathX(d: string, axisX = 110): string {
  const tokens = d.match(/[MLCQZ]|-?\d*\.?\d+/g);
  if (!tokens) return d;
  const out: string[] = [];
  let i = 0;
  while (i < tokens.length) {
    const cmd = tokens[i++];
    out.push(cmd);
    if (cmd === 'Z') continue;
    const pairCount = cmd === 'C' ? 3 : cmd === 'Q' ? 2 : 1;
    for (let p = 0; p < pairCount && i + 1 < tokens.length; p++) {
      const x = Number(tokens[i++]);
      const y = Number(tokens[i++]);
      const mx = Math.round((2 * axisX - x) * 10) / 10;
      out.push(String(mx), String(y));
    }
  }
  return out.join(' ');
}

interface MuscleRegion {
  muscle: string;
  /** Left-side paths (automatically mirrored to right side unless center=true) */
  paths: string[];
  center?: boolean;
}

// Anatomical Front View — viewBox 0 0 220 440, symmetry axis x = 110
const FRONT_SILHOUETTE_LEFT = [
  // Head + ear
  'M 110 12 C 97 12 92 22 93 34 C 93 44 99 54 110 56',
  // Outer body contour (neck -> trap -> deltoid -> outer arm -> forearm -> fist -> inner arm -> torso -> hip -> outer thigh -> knee -> calf -> ankle -> foot -> inner leg -> groin)
  'M 101 52 L 99 62 C 92 67 80 71 68 75 C 53 79 44 92 43 110 C 41 128 38 144 34 162 C 29 180 25 196 24 210 C 21 218 20 228 24 235 C 29 240 37 239 40 232 C 42 226 42 219 41 212 C 46 196 52 180 57 162 C 62 146 66 132 68 122 C 70 138 72 156 76 174 C 78 186 76 198 71 210 C 65 228 63 254 66 280 C 68 298 73 314 75 326 C 72 342 69 362 72 380 C 74 392 77 402 76 410 C 72 416 68 422 72 426 C 78 429 88 427 92 421 C 94 414 93 404 94 394 C 97 378 100 358 98 336 C 97 324 98 314 101 302 C 104 282 107 258 108 236 L 110 232',
];

const FRONT_MUSCLES: MuscleRegion[] = [
  {
    muscle: 'neck',
    paths: ['M 109 55 L 101 54 L 99 66 C 102 72 106 76 109 77 Z'],
  },
  {
    muscle: 'traps',
    paths: ['M 98 63 C 90 68 80 72 70 76 C 78 80 90 80 99 74 Z'],
  },
  {
    muscle: 'shoulders',
    paths: [
      'M 69 77 C 55 81 47 93 46 110 C 52 115 62 114 68 106 C 72 98 74 86 69 77 Z',
    ],
  },
  {
    muscle: 'chest',
    paths: [
      'M 108 79 C 96 78 82 81 73 86 C 71 98 72 112 79 120 C 89 125 101 124 108 119 Z',
    ],
  },
  {
    muscle: 'lats',
    paths: ['M 71 117 C 71 132 73 148 77 161 C 81 151 82 135 78 122 Z'],
  },
  {
    muscle: 'biceps',
    paths: [
      'M 66 111 C 57 116 49 116 46 113 C 44 128 43 144 45 156 C 51 159 58 156 62 146 C 66 135 68 122 66 111 Z',
    ],
  },
  {
    muscle: 'triceps',
    paths: ['M 44 116 C 41 129 39 144 39 154 L 44 152 C 44 140 44 127 44 116 Z'],
  },
  {
    muscle: 'forearms',
    paths: [
      'M 57 158 C 50 162 43 161 38 158 C 34 174 29 192 27 208 L 38 210 C 44 194 52 176 57 158 Z',
    ],
  },
  {
    muscle: 'abdominals',
    paths: [
      // Upper abs
      'M 108 126 L 94 127 C 92 135 92 143 94 148 L 108 148 Z',
      // Mid abs
      'M 108 151 L 94 151 C 93 159 93 167 95 172 L 108 172 Z',
      // Lower abs
      'M 108 175 L 95 175 C 96 184 98 193 101 200 L 108 200 Z',
      // Deep lower V
      'M 108 203 L 102 203 C 104 210 106 216 108 220 Z',
      // Obliques
      'M 80 132 C 78 149 79 169 83 188 C 86 196 91 202 96 205 C 93 188 91 164 91 135 Z',
    ],
  },
  {
    muscle: 'abductors',
    paths: ['M 76 200 C 70 214 67 230 67 248 C 72 241 77 228 80 212 Z'],
  },
  {
    muscle: 'adductors',
    paths: ['M 106 232 C 100 236 95 246 93 262 C 94 275 96 286 99 294 C 104 276 106 254 106 232 Z'],
  },
  {
    muscle: 'quadriceps',
    paths: [
      // Vastus lateralis (outer sweep)
      'M 75 224 C 68 242 66 268 71 294 C 74 303 78 310 82 313 C 81 292 81 264 83 236 Z',
      // Rectus femoris (center)
      'M 85 226 C 83 254 83 284 85 312 L 94 312 C 95 284 94 254 92 228 Z',
      // Vastus medialis (teardrop)
      'M 94 268 C 94 286 94 300 96 311 C 100 307 102 296 101 282 Z',
    ],
  },
  {
    muscle: 'calves',
    paths: [
      // Outer lower leg / tibialis
      'M 77 334 C 72 350 71 370 75 390 L 82 396 C 82 374 82 352 82 334 Z',
      // Inner gastrocnemius bulge
      'M 96 336 C 98 352 98 370 93 386 L 86 392 C 87 372 88 352 90 336 Z',
    ],
  },
];

// Anatomical Back View — viewBox 0 0 220 440, symmetry axis x = 110
const BACK_SILHOUETTE_LEFT = [
  'M 110 12 C 97 12 92 22 93 34 C 93 44 99 54 110 56',
  'M 101 52 L 99 62 C 92 67 80 71 68 75 C 53 79 44 92 43 110 C 41 128 38 144 34 162 C 29 180 25 196 24 210 C 21 218 20 228 24 235 C 29 240 37 239 40 232 C 42 226 42 219 41 212 C 46 196 52 180 57 162 C 62 146 66 132 68 122 C 70 138 72 156 76 174 C 78 186 76 198 71 210 C 65 228 63 254 66 280 C 68 298 73 314 75 326 C 72 342 69 362 72 380 C 74 392 77 402 76 410 C 72 416 68 422 72 426 C 78 429 88 427 92 421 C 94 414 93 404 94 394 C 97 378 100 358 98 336 C 97 324 98 314 101 302 C 104 282 107 258 108 236 L 110 232',
];

const BACK_MUSCLES: MuscleRegion[] = [
  {
    muscle: 'neck',
    paths: ['M 109 50 L 100 52 L 99 63 L 109 64 Z'],
  },
  {
    muscle: 'traps',
    paths: [
      'M 109 65 L 98 64 C 90 69 80 73 71 76 C 78 86 88 97 96 112 C 101 124 105 138 109 148 Z',
    ],
  },
  {
    muscle: 'shoulders',
    paths: [
      'M 69 77 C 55 81 47 93 46 110 C 53 114 63 112 69 104 C 73 96 74 85 69 77 Z',
    ],
  },
  {
    muscle: 'upper_back',
    paths: [
      'M 73 84 C 72 98 73 111 78 121 C 86 125 94 127 100 124 C 94 108 84 94 73 84 Z',
    ],
  },
  {
    muscle: 'lats',
    paths: [
      'M 71 119 C 70 138 74 159 81 178 C 88 176 96 168 101 154 C 103 145 102 135 99 128 C 89 129 79 126 71 119 Z',
    ],
  },
  {
    muscle: 'lower_back',
    paths: [
      'M 108 152 C 103 162 96 172 87 180 C 86 191 88 201 93 207 L 108 208 Z',
    ],
  },
  {
    muscle: 'triceps',
    paths: [
      'M 66 110 C 57 115 49 115 45 112 C 42 128 40 144 41 157 C 48 159 56 157 61 148 C 66 136 68 123 66 110 Z',
    ],
  },
  {
    muscle: 'forearms',
    paths: [
      'M 57 158 C 50 162 42 161 38 158 C 34 174 29 192 27 208 L 38 210 C 44 194 52 176 57 158 Z',
    ],
  },
  {
    muscle: 'glutes',
    paths: [
      'M 108 210 L 82 206 C 72 216 68 234 71 252 C 77 262 93 266 106 258 C 108 242 108 226 108 210 Z',
    ],
  },
  {
    muscle: 'hamstrings',
    paths: [
      // Outer hamstring (biceps femoris)
      'M 71 259 C 69 278 72 298 78 318 L 89 318 C 89 298 89 278 88 263 Z',
      // Inner hamstring (semitendinosus)
      'M 90 264 C 91 282 91 300 92 317 L 100 314 C 103 296 105 278 105 262 Z',
    ],
  },
  {
    muscle: 'calves',
    paths: [
      // Lateral gastrocnemius
      'M 76 334 C 71 350 71 368 77 382 L 85 376 C 85 360 85 346 84 334 Z',
      // Medial gastrocnemius
      'M 95 334 C 99 348 98 366 93 380 L 87 376 C 87 360 87 346 87 334 Z',
      // Soleus
      'M 78 383 L 92 382 L 89 402 L 81 402 Z',
    ],
  },
];

function getActiveFill(intensity: number, palette: SvgHeatmapPalette): { fill: string; opacity: number } {
  if (intensity <= 0) {
    return { fill: 'currentColor', opacity: 0.12 };
  }
  const clamped = Math.min(1, Math.max(0.15, intensity));
  if (palette === 'heat') {
    if (clamped >= 0.78) return { fill: '#ef4444', opacity: 0.92 };
    if (clamped >= 0.48) return { fill: '#f97316', opacity: 0.85 };
    return { fill: '#f59e0b', opacity: 0.72 };
  }
  if (palette === 'emerald') {
    return { fill: '#10b981', opacity: 0.35 + clamped * 0.65 };
  }
  // Default PlateLog sky/blue palette
  if (clamped >= 0.75) return { fill: '#0284c7', opacity: 0.95 };
  return { fill: '#0ea5e9', opacity: 0.38 + clamped * 0.57 };
}

function BodySilhouetteSvg({
  side,
  silhouetteLeft,
  muscles,
  intensities,
  palette,
  selectedMuscle,
  onSelectMuscle,
}: {
  side: 'front' | 'back';
  silhouetteLeft: string[];
  muscles: MuscleRegion[];
  intensities: Record<string, number>;
  palette: SvgHeatmapPalette;
  selectedMuscle?: string | null;
  onSelectMuscle?: (muscle: string) => void;
}) {
  const mirroredSilhouette = useMemo(
    () => silhouetteLeft.map((d) => mirrorPathX(d, 110)),
    [silhouetteLeft]
  );

  const renderedRegions = useMemo(
    () =>
      muscles.map((region) => ({
        muscle: region.muscle,
        allPaths: region.center
          ? region.paths
          : [...region.paths, ...region.paths.map((p) => mirrorPathX(p, 110))],
      })),
    [muscles]
  );

  return (
    <div className="flex flex-col items-center gap-1.5">
      <svg
        viewBox="0 0 220 440"
        className="w-36 sm:w-40 h-auto select-none text-fg"
        role="img"
        aria-label={side === 'front' ? t('Ön vücut kas haritası') : t('Arka vücut kas haritası')}
      >
        {/* Base body silhouette */}
        <g
          fill="currentColor"
          fillOpacity={0.07}
          stroke="currentColor"
          strokeOpacity={0.28}
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {silhouetteLeft.map((d, i) => (
            <path key={`l-${i}`} d={d} />
          ))}
          {mirroredSilhouette.map((d, i) => (
            <path key={`r-${i}`} d={d} />
          ))}
        </g>

        {/* Subtle centerline & anatomical guide lines */}
        <line
          x1="110"
          y1="78"
          x2="110"
          y2="218"
          stroke="currentColor"
          strokeOpacity={0.1}
          strokeWidth={1}
        />

        {/* Muscle Regions */}
        {renderedRegions.map(({ muscle, allPaths }) => {
          const intensity = intensities[muscle] ?? 0;
          const isSelected = selectedMuscle === muscle;
          const { fill, opacity } = getActiveFill(intensity, palette);
          const interactive = Boolean(onSelectMuscle);

          return (
            <g
              key={muscle}
              onClick={interactive ? () => onSelectMuscle?.(muscle) : undefined}
              className={interactive ? 'cursor-pointer transition-opacity hover:opacity-100' : undefined}
            >
              <title>{muscleLabel(muscle)}</title>
              {allPaths.map((d, idx) => (
                <path
                  key={idx}
                  d={d}
                  fill={fill}
                  fillOpacity={opacity}
                  stroke={isSelected ? '#38bdf8' : 'currentColor'}
                  strokeOpacity={isSelected ? 1 : intensity > 0 ? 0.32 : 0.16}
                  strokeWidth={isSelected ? 1.8 : 0.9}
                  strokeLinejoin="round"
                  className="transition-all duration-200"
                />
              ))}
            </g>
          );
        })}
      </svg>
      <span className="text-[10px] font-bold uppercase tracking-wider text-muted">
        {side === 'front' ? t('gorunum::Ön') : t('gorunum::Arka')}
      </span>
    </div>
  );
}

export function SvgMuscleHeatmap({
  intensities,
  palette = 'sky',
  selectedMuscle,
  onSelectMuscle,
  className = '',
}: SvgMuscleHeatmapProps) {
  return (
    <div
      className={`flex items-center justify-center gap-4 rounded-2xl border border-line bg-subtle/40 px-3 py-4 ${className}`}
    >
      <BodySilhouetteSvg
        side="front"
        silhouetteLeft={FRONT_SILHOUETTE_LEFT}
        muscles={FRONT_MUSCLES}
        intensities={intensities}
        palette={palette}
        selectedMuscle={selectedMuscle}
        onSelectMuscle={onSelectMuscle}
      />
      <BodySilhouetteSvg
        side="back"
        silhouetteLeft={BACK_SILHOUETTE_LEFT}
        muscles={BACK_MUSCLES}
        intensities={intensities}
        palette={palette}
        selectedMuscle={selectedMuscle}
        onSelectMuscle={onSelectMuscle}
      />
    </div>
  );
}
