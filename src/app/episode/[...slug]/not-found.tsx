import Link from "next/link";
import { EditorialShell } from "@/components/EditorialShell";

export default function EpisodeNotFound() {
  return (
    <EditorialShell>
      <div className="w-full max-w-[1320px] px-5 py-12 sm:px-8 xl:px-10">
        <h1 className="editorial-h1 text-[#141413]">Episode not found</h1>
        <p className="editorial-prose mt-3">Episode not found</p>
        <Link href="/podcasts" className="win-btn mt-6 px-4 py-2 text-xs font-medium">
          ← All interviews
        </Link>
      </div>
    </EditorialShell>
  );
}
