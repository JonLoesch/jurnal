import { requireAccountId } from "@/server/session";
import { CheckinScreen } from "../checkin/_screen";

export default async function MorningPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return <CheckinScreen accountId={await requireAccountId()} tile="morning" error={error} />;
}
