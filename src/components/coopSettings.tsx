import { CharactersApi } from "@/features/characters/useCharacters";
import { findPartner, setCoopConfig, useCoopConfig } from "@/features/coop/coop";

export const CoopSettings = ({ characters }: { characters: CharactersApi }) => {
  const cfg = useCoopConfig();
  const main = characters.activeCard;
  if (!main) return null;
  const partner = findPartner(characters.cards, main.id, cfg.partnerId);
  const input = "w-full rounded-8 bg-surface1 px-12 py-8 mt-4";

  return (
    <div className="mb-24">
      <label className="flex items-center gap-8 font-bold">
        <input
          type="checkbox"
          checked={cfg.enabled}
          disabled={!partner}
          onChange={(e) => setCoopConfig({ enabled: e.target.checked })}
        />
        Co-op mode
      </label>
      {!partner && <p className="text-sm mt-4">Add a second character card to use co-op mode.</p>}
      {cfg.enabled && partner && (
        <div className="mt-8 flex flex-col gap-8 text-sm">
          <label>
            {main.name} talks with
            <select className={input} value={partner.id} onChange={(e) => setCoopConfig({ partnerId: e.target.value })}>
              {characters.cards.filter((c) => c.id !== main.id).map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>
          <label>
            Other ways the mic may hear “{main.name}” (comma separated)
            <input className={input} value={cfg.mainAliases} placeholder="meeko, mico"
              onChange={(e) => setCoopConfig({ mainAliases: e.target.value })} />
          </label>
          <label>
            Other ways the mic may hear “{partner.name}”
            <input className={input} value={cfg.partnerAliases} placeholder="cory, kayori"
              onChange={(e) => setCoopConfig({ partnerAliases: e.target.value })} />
          </label>
        </div>
      )}
    </div>
  );
};
