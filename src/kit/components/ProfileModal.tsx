import { X } from "lucide-react";
import { ProfileForm } from "./ProfileForm";

interface Props {
  onClose: () => void;
}

export function ProfileModal({ onClose }: Props) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="mx-4 w-full max-w-lg rounded-[28px] border border-white/10 bg-surface p-8 shadow-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-white">Your profile</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-white/50 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>
        <ProfileForm />
      </div>
    </div>
  );
}
