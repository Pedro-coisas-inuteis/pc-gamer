import { useState } from "react";
import { useApp, type ConfirmRequest } from "@/app/AppContext";
import { Modal } from "@/components/Modal";
import { PixelButton } from "@/components/PixelButton";
import { PixIcon } from "@/components/PixIcon";

export function ConfirmModal({ request }: { request: ConfirmRequest }) {
  const { closeModal } = useApp();
  const [busy, setBusy] = useState(false);

  const handleConfirm = async () => {
    setBusy(true);
    try {
      await request.onConfirm();
    } finally {
      setBusy(false);
      closeModal();
    }
  };

  return (
    <Modal title={request.title} onClose={busy ? () => undefined : closeModal} width={460}>
      <p className="confirm-text">{request.message}</p>
      <div className="form-actions">
        <PixelButton variant="secondary" onClick={closeModal} disabled={busy}>
          {request.cancelLabel ?? "Cancelar"}
        </PixelButton>
        <PixelButton
          variant={request.danger === false ? "primary" : "danger"}
          loading={busy}
          onClick={() => void handleConfirm()}
          iconLeft={!busy ? <PixIcon name="check" size={16} /> : undefined}
        >
          {request.confirmLabel}
        </PixelButton>
      </div>
    </Modal>
  );
}
