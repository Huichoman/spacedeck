import { DeckView } from "@/components/deck/deck-view";
import { loadDemoDeck } from "@/lib/deck/load";

// The deck is read from the backend on each request. Prerendered at build, the page would need a
// backend the build does not have.
export const dynamic = "force-dynamic";

export default async function Home() {
  return <DeckView deck={await loadDemoDeck()} />;
}
