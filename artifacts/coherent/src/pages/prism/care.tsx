import { Panel } from "./parts";

/** Someone may be in danger. The thinking stops, and this is all there is. */
export function Care({ message, onClose }: { message: string; onClose: () => void }) {
  return (
    <Panel title="Let's stop here for a moment" onClose={onClose}>
      <p className="mt-6 text-lg font-medium leading-relaxed text-white/90 text-pretty">{message}</p>
      <a href="https://findahelpline.com" target="_blank" rel="noreferrer" className="pr-go mt-8 w-fit">Find a helpline near you</a>
    </Panel>
  );
}
