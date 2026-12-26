'use client';

import {ArrowDown, ArrowLeft, ArrowRight, ArrowUp} from 'lucide-react';
import type {Direction} from '@/lib/snake/types';

interface TouchControlsProps {
  onDirection: (dir: Direction) => void;
  disabled?: boolean;
}

export function TouchControls({onDirection, disabled}: TouchControlsProps) {
  const trigger = (dir: Direction) => (e: React.PointerEvent) => {
    e.preventDefault();
    if (!disabled) onDirection(dir);
  };

  const btnClass =
    'h-12 w-14 flex items-center justify-center rounded-sm border border-[#384D42] bg-[#18221D] text-[#ECF4E8] shadow-[0_3px_0_#0A0F0C] active:translate-y-px active:bg-[#4ADE80] active:text-[#08120C] active:border-[#4ADE80] transition-colors select-none touch-none disabled:opacity-40 cursor-pointer';

  return (
    <div
      className="md:hidden w-full flex items-center justify-center pt-1 select-none"
      aria-label="Directional pad controls"
      data-testid="touch-controls"
    >
      <div className="grid grid-cols-3 gap-1.5 w-[184px]">
        <div />
        <button
          type="button"
          tabIndex={-1}
          disabled={disabled}
          aria-label="Move up"
          onPointerDown={trigger('UP')}
          onClick={() => !disabled && onDirection('UP')}
          className={btnClass}
        >
          <ArrowUp className="w-5 h-5" />
        </button>
        <div />

        <button
          type="button"
          tabIndex={-1}
          disabled={disabled}
          aria-label="Move left"
          onPointerDown={trigger('LEFT')}
          onClick={() => !disabled && onDirection('LEFT')}
          className={btnClass}
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <button
          type="button"
          tabIndex={-1}
          disabled={disabled}
          aria-label="Move down"
          onPointerDown={trigger('DOWN')}
          onClick={() => !disabled && onDirection('DOWN')}
          className={btnClass}
        >
          <ArrowDown className="w-5 h-5" />
        </button>

        <button
          type="button"
          tabIndex={-1}
          disabled={disabled}
          aria-label="Move right"
          onPointerDown={trigger('RIGHT')}
          onClick={() => !disabled && onDirection('RIGHT')}
          className={btnClass}
        >
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
