import React from 'react';
import { getLiquidColor } from '../engine/colors';
import { Move, TUBE_CAPACITY, Tube } from '../engine/types';
import { canPour, isTubeComplete } from '../engine/validation';

interface Fallback2DBoardProps {
  tubes: Tube[];
  selectedTube: number | null;
  hintMove: Move | null;
  invalidShake?: { tubeIndex: number; token: number } | null;
  showSymbols: boolean;
  accentColor: string;
  glassEdgeColor?: string;
  glassRimHighlight?: string;
  onSelectTube: (index: number) => void;
}

export const Fallback2DBoard: React.FC<Fallback2DBoardProps> = ({
  tubes,
  selectedTube,
  hintMove,
  invalidShake,
  showSymbols,
  glassEdgeColor = '#D6C4FF',
  glassRimHighlight = '#FFFFFF',
  onSelectTube,
}) => {
  const sizeClass =
    tubes.length > 10
      ? 'h-28 w-10 sm:h-40 sm:w-14'
      : tubes.length > 6
      ? 'h-36 w-12 sm:h-48 sm:w-15'
      : 'h-44 w-14 sm:h-52 sm:w-16';
  const gapClass = tubes.length > 10 ? 'gap-2.5 sm:gap-5' : 'gap-3.5 sm:gap-7';

  return (
    <div className="flex h-full w-full items-center justify-center overflow-y-auto p-3 sm:p-8">
      <div className={`flex max-w-4xl flex-wrap items-center justify-center ${gapClass}`}>
        {tubes.map((tube, idx) => {
          const isSelected = selectedTube === idx;
          const isComplete = isTubeComplete(tube);
          const isValidDest =
            selectedTube !== null && selectedTube !== idx && canPour(tubes, selectedTube, idx);
          const isHintSrc = hintMove?.from === idx;
          const isHintDest = hintMove?.to === idx;
          const isShaking = invalidShake?.tubeIndex === idx;

          return (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectTube(idx)}
              aria-label={`Tube ${idx + 1}, ${
                tube.length === 0 ? 'empty' : `${tube.length} of ${TUBE_CAPACITY} units`
              }${isComplete ? ', completed' : ''}${isSelected ? ', selected' : ''}`}
              className={`group relative flex ${sizeClass} flex-col-reverse overflow-hidden rounded-b-full rounded-t-xl border-2 p-1 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-400 ${
                isShaking ? 'animate-[shake_0.32s_ease-in-out]' : ''
              }`}
              style={{
                transform: isSelected
                  ? 'translateY(-16px)'
                  : isValidDest
                  ? 'translateY(-4px)'
                  : 'translateY(0)',
                background:
                  tube.length === 0
                    ? 'linear-gradient(180deg, rgba(124,82,201,0.28) 0%, rgba(214,196,255,0.16) 100%)'
                    : 'rgba(124, 82, 201, 0.16)',
                borderColor: isHintSrc || isSelected
                  ? '#45D6E8'
                  : isHintDest || isComplete
                  ? '#34D399'
                  : isValidDest
                  ? '#7CE0EE'
                  : glassEdgeColor,
                boxShadow: isSelected
                  ? '0 16px 32px -8px rgba(69, 214, 232, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.75)'
                  : isValidDest
                  ? '0 12px 26px -8px rgba(69, 214, 232, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.6)'
                  : '0 10px 24px -10px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255, 255, 255, 0.5)',
              }}
            >
              {/* Bright top rim highlight */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-1 opacity-75"
                style={{ backgroundColor: glassRimHighlight }}
              />
              {tube.map((colorId, uIdx) => {
                const def = getLiquidColor(colorId);
                return (
                  <div
                    key={uIdx}
                    className="flex h-1/4 w-full items-center justify-center border-t border-black/20 text-xs font-bold text-white first:rounded-b-full last:border-t-0"
                    style={{
                      background: `linear-gradient(180deg, ${def.topHex} 0%, ${def.hex} 100%)`,
                    }}
                  >
                    {showSymbols ? def.symbol : null}
                  </div>
                );
              })}
            </button>
          );
        })}
      </div>
    </div>
  );
};
