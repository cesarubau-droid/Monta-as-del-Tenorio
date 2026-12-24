/**
 * Telegram notices for the owners: one message per reservation or contact request.
 * Needs TELEGRAM_RESERVAS_BOT_TOKEN (from @BotFather) and TELEGRAM_CHAT_RESERVAS_ID (person or group that receives them).
 */
const MAX_LENGTH = 4096; // Telegram limit per message

/** True when Telegram accepted the message. Never logs the token or the customer's details. */
export async function notifyOwners(ref: string, lines: string[]): Promise<boolean> {
  const token = process.env.TELEGRAM_RESERVAS_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_RESERVAS_ID?.trim();
  if (!token || !chatId) {
    console.warn('[telegram] not configured, notice not sent', ref);
    return false;
  }
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // Plain text (no parse_mode), so nothing a customer types is read as formatting.
      body: JSON.stringify({ chat_id: chatId, text: lines.join('\n').slice(0, MAX_LENGTH), link_preview_options: { is_disabled: true } }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error('[telegram] rejected', ref, res.status);
    return res.ok;
  } catch (err) {
    console.error('[telegram] unreachable', ref, (err as Error).name);
    return false;
  }
}
