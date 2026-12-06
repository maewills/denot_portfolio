import { GROUND_ART, drawGround } from "@/lib/season/scene/ground";
import { PALETTES } from "@/lib/season/tokens/palette";
import { Markup } from "@/components/Markup";

const SEASONS = ["winter", "spring", "summer"] as const;

/**
 * Winter's snowdrift, spring's flower bed and summer's tall grass, where
 * autumn keeps its leaf piles (Footer.tsx). All three are in the page and
 * CSS shows the one in season (seasons.css), so nothing flashes on load.
 * A season with illustrations in GROUND_ART is drawn by the Footer instead.
 */
export function SeasonGround() {
  return (
    <>
      {SEASONS.filter((season) => !GROUND_ART[season]).map((season) => (
        <Markup
          as="div"
          key={season}
          className="season-ground"
          data-ground={season}
          aria-hidden="true"
          html={drawGround(season, PALETTES[season].ink)}
        />
      ))}
    </>
  );
}
