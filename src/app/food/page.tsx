import { requireAccountId } from "@/server/session";
import { FoodScreen } from "./_screen";

export default async function FoodPage({ searchParams }: { searchParams: Promise<{ k?: string; error?: string }> }) {
  const { k, error } = await searchParams;
  return <FoodScreen accountId={await requireAccountId()} kind={k === "other" ? "other" : "food"} base="/food" error={error} />;
}
