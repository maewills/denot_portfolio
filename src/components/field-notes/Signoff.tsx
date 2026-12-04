import { Handwritten } from "@/components/ornaments/Handwritten";

/** The mark a note ends on, in her hand, between two rules. */
export function Signoff({ mark }: { mark: string }) {
  return (
    <div className="fn-signoff" aria-hidden="true">
      <span className="fn-signoff-line" />
      <Handwritten text={mark} className="fn-signoff-mark" />
      <span className="fn-signoff-line" />
    </div>
  );
}
