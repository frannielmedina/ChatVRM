import { useSyncExternalStore } from "react";
import { CharacterCard } from "@/features/characters/characterCard";
import { Message } from "@/features/messages/messages";

export type CoopConfig = {
  enabled: boolean;
  partnerId: string;
  /** Extra spellings speech-to-text may produce, comma separated. */
  mainAliases: string;
  partnerAliases: string;
};

const KEY = "chatVRM_coop";
const DEFAULT: CoopConfig = { enabled: false, partnerId: "", mainAliases: "", partnerAliases: "" };
let config = DEFAULT;
let loaded = false;
const listeners = new Set<() => void>();

export function getCoopConfig(): CoopConfig {
  if (!loaded && typeof window !== "undefined") {
    loaded = true;
    try {
      config = { ...DEFAULT, ...JSON.parse(window.localStorage.getItem(KEY) ?? "{}") };
    } catch (_) {}
  }
  return config;
}

export function setCoopConfig(patch: Partial<CoopConfig>) {
  config = { ...getCoopConfig(), ...patch };
  window.localStorage.setItem(KEY, JSON.stringify(config));
  listeners.forEach((l) => l());
}

export const useCoopConfig = () =>
  useSyncExternalStore(
    (l) => { listeners.add(l); return () => { listeners.delete(l); }; },
    getCoopConfig,
    () => DEFAULT
  );

/** The chosen partner, or else the first card that isn't the active one. */
export function findPartner(cards: CharacterCard[], activeId: string, partnerId: string) {
  const others = cards.filter((c) => c.id !== activeId);
  return others.find((c) => c.id === partnerId) ?? others[0];
}

/** Position of the first time the name (or an alias) is said, or Infinity. */
function mentionAt(text: string, name: string, aliases: string): number {
  return [name, ...aliases.split(",")]
    .map((n) => n.trim())
    .filter(Boolean)
    .reduce((best, n) => {
      const safe = n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const m = new RegExp(`(^|[^\\p{L}\\p{N}])${safe}(?![\\p{L}\\p{N}])`, "iu").exec(text);
      return m ? Math.min(best, m.index + m[1].length) : best;
    }, Infinity);
}

/**
 * Who answers, in order. A mention: that one first, then the other.
 * No mention: just one of them, picked at random.
 */
export function speakingOrder(
  text: string, main: CharacterCard, partner: CharacterCard, cfg: CoopConfig
): CharacterCard[] {
  // Drop the "[sub] username: " style prefix so usernames don't count as mentions.
  const said = text.replace(/^\[[^\n]*?: /, "");
  const a = mentionAt(said, main.name, cfg.mainAliases);
  const b = mentionAt(said, partner.name, cfg.partnerAliases);
  if (a === Infinity && b === Infinity) return [Math.random() < 0.5 ? main : partner];
  return a <= b ? [main, partner] : [partner, main];
}

/**
 * The shared log seen from one character: its own lines are "assistant", the
 * other's are "user". Consecutive roles are merged (some providers require it).
 */
export function historyFor(
  log: Message[], self: CharacterCard, other: CharacterCard, selfIsMain: boolean
): Message[] {
  const out: Message[] = [];
  for (const m of log) {
    let { role, content } = m;
    if (role === "assistant") {
      if (content.startsWith(`${self.name}: `)) content = content.slice(self.name.length + 2);
      else if (content.startsWith(`${other.name}: `) || !selfIsMain) role = "user";
    }
    const last = out[out.length - 1];
    if (last?.role === role) last.content += `\n${content}`;
    else out.push({ role, content });
  }
  return out;
}

export const coopNote = (self: string, other: string) =>
  `\n\n## Co-op stream\nYou are ${self}, co-hosting live with ${other}. Lines starting with "${other}:" were said by ${other}. ` +
  `Speak only as ${self}, never write ${other}'s lines and never start with your own name. Keep it to 1-3 short spoken sentences.`;
