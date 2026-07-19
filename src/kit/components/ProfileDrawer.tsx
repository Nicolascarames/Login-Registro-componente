import { X } from "lucide-react";
import { ProfileForm } from "./ProfileForm";

interface Props {
  onClose: () => void;
}

export function ProfileDrawer({ onClose }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50" onClick={onClose}>
      <div
        className="h-full w-full max-w-sm overflow-y-auto border-l border-white/10 bg-surface p-6"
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
