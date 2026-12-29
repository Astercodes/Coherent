import { Modal } from "@/components/practice/modal";

/** Someone may be in danger. The thinking stops, and this is all there is. */
export function Care({ message, onClose }: { message: string; onClose: () => void }) {
  return (
    <Modal open onClose={onClose} title="Let's stop here for a moment" hue="#FFC72C" paper>
      <div className="space-y-6 p-6 md:p-8">
        <p className="text-lg font-semibold leading-snug text-pretty">{message}</p>
        <a href="https://findahelpline.com" target="_blank" rel="noreferrer" className="ar-enter bg-[#0D0D0D]! text-white!">Find a helpline near you</a>
      </div>
    </Modal>
  );
}
