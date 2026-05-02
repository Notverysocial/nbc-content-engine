import Header from "@/components/header";
import TrackerView from "@/components/tracker-view";
import { listEpisodes, buildEpisodeReport } from "@/lib/tracker";

export const dynamic = "force-dynamic";

export default async function TrackerPage({
  searchParams,
}: {
  searchParams: Promise<{ episode?: string }>;
}) {
  const params = await searchParams;
  const episodes = listEpisodes();
  const initialId = params.episode && episodes.some((e) => e.id === params.episode)
    ? params.episode
    : episodes[0].id;
  const initialReport = await buildEpisodeReport(initialId);

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-4 sm:px-6">
        <TrackerView
          episodes={episodes}
          initialEpisodeId={initialId}
          initialReport={initialReport}
        />
      </main>
    </>
  );
}
