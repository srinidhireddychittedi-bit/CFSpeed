"use client";

import { useState } from "react";
import { Unlink } from "lucide-react";
import ConfirmModal from "@/components/ConfirmModal";
import toast from "react-hot-toast";

export default function UnlinkButton() {
  const [showModal, setShowModal] = useState(false);

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        className="inline-flex items-center justify-center gap-1 text-[10px] md:text-xs text-zinc-600 hover:text-red-400 transition-colors p-3 -m-3 touch-target"
      >
        <Unlink className="h-3 w-3" />
        Unlink
      </button>

      <ConfirmModal
        isOpen={showModal}
        title="Unlink Account"
        message="Are you sure you want to unlink your Codeforces account? Your synced data will be removed."
        confirmText="Unlink"
        variant="danger"
        onCancel={() => setShowModal(false)}
        onConfirm={async () => {
          try {
            const res = await fetch("/api/cf/unlink", { method: "DELETE" });
            setShowModal(false);
            if (res.ok) {
              window.location.reload();
            } else {
              toast.error("Failed to unlink account");
            }
          } catch {
            toast.error("Failed to unlink account");
            setShowModal(false);
          }
        }}
      />
    </>
  );
}
