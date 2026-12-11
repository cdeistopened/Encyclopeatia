/**
 * AgentMail (agentmail.to) — the site's sending identity.
 *
 * Activates when env vars are set on Railway:
 *   AGENTMAIL_API_KEY
 *   AGENTMAIL_INBOX_ID  — e.g. "askray@raypeat.wiki"
 *
 * Unconfigured = every send returns false and the caller falls back to the
 * instant-download flow, which works with zero dependencies.
 */

const API = "https://api.agentmail.to/v0";

export function agentMailConfigured(): boolean {
  return !!(process.env.AGENTMAIL_API_KEY && process.env.AGENTMAIL_INBOX_ID);
}

export async function sendMessage(to: string, subject: string, text: string, html: string): Promise<boolean> {
  if (!agentMailConfigured()) return false;
  const key = process.env.AGENTMAIL_API_KEY!;
  const inboxId = process.env.AGENTMAIL_INBOX_ID!;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15_000);
  try {
    const res = await fetch(`${API}/inboxes/${encodeURIComponent(inboxId)}/messages`, {
      method: "POST",
      signal: ctrl.signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ to: [to], subject, text, html }),
    });
    if (!res.ok) {
      console.error(`[agentmail] send failed ${res.status}:`, (await res.text()).slice(0, 200));
      return false;
    }
    return true;
  } catch (e) {
    console.error("[agentmail] send error:", e);
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export function sampleChapterEmail(email: string): { subject: string; text: string; html: string } {
  const download = "https://raypeat.wiki/book/sample-chapter-coffee.pdf";
  const bonus = "https://raypeat.wiki/bonus";
  const recipientNote = email ? `Sent to ${email}. ` : "";
  return {
    subject: "Chapter 4: Coffee + Companion Cookbook (The Elusive Quest for the Ray Peat Diet)",
    text: `Thanks for signing up at raypeat.wiki.

Your free bonus kit from The Elusive Quest for the Ray Peat Diet (A Guide to Food, Energy, and Vitality in His Own Words) is ready:

1. Chapter 4 ("Coffee", 23-page First Edition print PDF):
${download}

2. The companion recipes and reader bonus page:
${bonus}

This 348-page First Edition braids fifty years of Raymond Peat, PhD's newsletters, radio interviews, and letters into 13 chapters with 346 source notes. Paperback ($24.95) and Deluxe Hardcover ($34.95) links will go to this list first.

Questions or feedback? Reply or write askray@raypeat.wiki.

- Charlie Deist / raypeat.wiki

P.S. Independent compilation: this is not Ray Peat (1936-2022), and is not affiliated with or endorsed by his estate. RayPeat.com and his books are always the primary sources.`,
    html: `<div style="font-family:Georgia,serif;max-width:560px;margin:0 auto;color:#141413;line-height:1.6;">
<p>Thanks for signing up at raypeat.wiki.</p>
<p style="margin:20px 0;">
  <a href="${download}" style="display:inline-block;background:#141413;padding:12px 22px;border-radius:999px;font-family:sans-serif;font-size:14px;font-weight:600;text-decoration:none;color:#faf8f4;">Download Chapter 4: Coffee (PDF)</a>
</p>
<p>You can also browse the <a href="${bonus}" style="color:#141413;font-weight:600;">companion recipes</a> online anytime at <strong>raypeat.wiki/bonus</strong>.</p>
<p>This sample comes straight from <strong>The Elusive Quest for the Ray Peat Diet: A Guide to Food, Energy, and Vitality in His Own Words</strong> (348 pages, 13 chapters, 346 numbered source notes; Paperback $24.95 &amp; Deluxe Hardcover $34.95).</p>
<p style="font-size:13px;color:#57554f;">Questions? Write <a href="mailto:askray@raypeat.wiki" style="color:#141413;">askray@raypeat.wiki</a>.</p>
<hr style="border:none;border-top:1px solid #e5e0d5;margin:24px 0;" />
<p style="font-size:12px;color:#858178;">${recipientNote}Independent compilation edited by Charlie Deist. Not Ray Peat (1936-2022), and not affiliated with or endorsed by his estate. <a href="https://raypeat.com" style="color:#57554f;">RayPeat.com</a> and his books are always the primary sources.</p>
</div>`,
  };
}
