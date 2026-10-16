import { useEffect, useId, useRef } from 'react';
import { ModalButton, ModalDivider, ModalFrame, ModalPanel, ModalPlaque } from './ModalFrame';

/**
 * ca-07 (owner 2026-10-16): walking out of the Hall while the team's trial runs gives the trial up, so the move asks
 * first, in the approved modal frame (never a confirm in the hero's bubble).
 */
export function HallLeaveModal({ trial, onLeave, onStay }: { trial: string; onLeave: () => void; onStay: () => void }) {
  const titleId = useId();
  const dialog = useRef<HTMLDivElement>(null);
  useEffect(() => { dialog.current?.querySelectorAll<HTMLElement>('button')[1]?.focus(); }, []); // Stay is the safe default
  return (
    <div className="modal-backdrop" onPointerDown={(e) => { if (e.target === e.currentTarget) onStay(); }}>
      <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby={titleId} className="modal-dialog modal-room" onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); onStay(); } }}>
        <ModalFrame>
          <ModalPlaque><span id={titleId}>Leave the Hall?</span></ModalPlaque>
          <ModalPanel>Walking out gives up your trial, {trial}. The Hall closes to your team.</ModalPanel>
          <ModalDivider />
          <ModalButton look="use" onClick={onLeave}>Give it up</ModalButton>
          <ModalButton look="cancel" onClick={onStay}>Stay</ModalButton>
        </ModalFrame>
      </div>
    </div>
  );
}
