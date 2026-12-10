import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Modal } from './common';

/** Right-hand drawer for create and import: desk header and footer bars, paper body. */
export function Drawer({ title, onClose, footer, children }: { title: string; onClose(): void; footer: ReactNode; children: ReactNode }) {
  return (
    <Modal label={title} onClose={onClose} drawer>
      <header className="drawer-head">
        <h2>{title}</h2>
        <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}><X size={18} aria-hidden /></button>
      </header>
      <div className="drawer-body">{children}</div>
      <footer className="drawer-foot">{footer}</footer>
    </Modal>
  );
}
