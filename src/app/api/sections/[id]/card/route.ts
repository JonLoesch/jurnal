import { getDb } from "@/db/client";
import { cardHtml } from "@/lib/workout";
import { UserError } from "@/server/errors";
import { currentAccountId } from "@/server/session";
import { getWorkout } from "@/server/workout";

/** A workout section's printable 3x5 card, as a bare HTML page (no app chrome), through the access check. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const { section, plan } = await getWorkout(getDb(), id, { accountId: await currentAccountId() });
    return new Response(cardHtml(section.name, plan), {
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "private, no-store" },
    });
  } catch (e) {
    if (e instanceof UserError) return new Response("Not found", { status: 404 });
    throw e;
  }
}
