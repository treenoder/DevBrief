import React from 'react';
import { Undo2, X } from 'lucide-react';

export interface ToastItem {
  id: string;
  message: string;
  tone?: 'info' | 'success' | 'warning';
  undoLabel?: string;
  onUndo?: () => Promise<void> | void;
}

interface ToastBarProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export const ToastBar: React.FC<ToastBarProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast-${toast.tone || 'info'}`}>
          <span className="toast-msg">{toast.message}</span>
          {toast.onUndo && (
            <button
              className="btn btn-sm btn-warning"
              onClick={async () => {
                onDismiss(toast.id);
                await toast.onUndo?.();
              }}
            >
              <Undo2 size={12} /> {toast.undoLabel || 'Undo'}
            </button>
          )}
          <button
            className="toast-close"
            onClick={() => onDismiss(toast.id)}
            aria-label="Close"
          >
            <X size={13} />
          </button>
        </div>
      ))}
    </div>
  );
};
