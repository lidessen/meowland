import { h, type Child, type ClassValue } from "meowjsx";
import {
  MEOWLAND_LOGO_HALO_PATHS,
  MEOWLAND_LOGO_PATHS,
  MEOWLAND_LOGO_VIEW_BOX,
} from "./meowland-logo-data";

export interface MeowlandMarkProps {
  className?: ClassValue;
}

export function MeowlandMark({ className }: MeowlandMarkProps = {}): Child {
  return (
    <svg
      className={className}
      viewBox={MEOWLAND_LOGO_VIEW_BOX}
      aria-hidden="true"
      focusable="false"
      role="img"
    >
      <g className="meowland-mark-halo" display="none">
        {MEOWLAND_LOGO_HALO_PATHS.map((d) => (
          <path
            fill="#FDF9F0"
            d={d}
            stroke="#FDF9F0"
            stroke-width="28"
            stroke-linejoin="round"
            stroke-linecap="round"
          />
        ))}
        {MEOWLAND_LOGO_HALO_PATHS.map((d) => (
          <path fill="#111111" d={d} />
        ))}
      </g>
      {MEOWLAND_LOGO_PATHS.map(({ fill, d }) => (
        <path fill={fill} d={d} />
      ))}
    </svg>
  );
}
