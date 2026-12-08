import type { PetSpecies } from "./pet.types";

const colors: Record<PetSpecies, string> = {
  owl: "#818cf8",
  cat: "#fb923c",
  fox: "#f97316",
  rabbit: "#f9a8d4",
  bear: "#b08968",
  dragon: "#34d399",
};
export default function PetPortrait({
  species,
  className = "",
}: {
  species: PetSpecies;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" className={className}>
      <ellipse cx="60" cy="108" rx="32" ry="5" fill="#1e1b4b" opacity=".08" />
      <g
        fill={colors[species]}
        stroke="#312e81"
        strokeWidth="2"
        strokeLinejoin="round"
      >
        {species === "rabbit" ? (
          <>
            <ellipse
              cx="44"
              cy="30"
              rx="10"
              ry="26"
              transform="rotate(-12 44 30)"
            />
            <ellipse
              cx="76"
              cy="30"
              rx="10"
              ry="26"
              transform="rotate(12 76 30)"
            />
          </>
        ) : species === "bear" ? (
          <>
            <circle cx="30" cy="35" r="14" />
            <circle cx="90" cy="35" r="14" />
          </>
        ) : species === "dragon" ? (
          <>
            <path d="M27 47 20 13 45 35M75 35 100 13 93 47" fill="#fde68a" />
            <path d="M21 66 4 54 8 86 27 92M99 66 116 54 112 86 93 92" />
          </>
        ) : (
          <path d="M26 48 23 14 49 36M71 36 97 14 94 48" />
        )}
        <ellipse cx="60" cy="70" rx={species === "fox" ? 39 : 37} ry="36" />
      </g>
      {species === "owl" ? (
        <>
          <ellipse cx="44" cy="62" rx="18" ry="20" fill="#eef2ff" />
          <ellipse cx="76" cy="62" rx="18" ry="20" fill="#eef2ff" />
          <path d="m54 76 6 9 6-9" fill="#fbbf24" />
        </>
      ) : (
        <>
          <ellipse cx="60" cy="81" rx="23" ry="16" fill="#fff7ed" />
          <path d="m54 73 6 7 6-7" fill="#312e81" />
          <path
            d="M60 80v6m0 0-6 3m6-3 6 3"
            stroke="#312e81"
            strokeWidth="2"
            fill="none"
          />
        </>
      )}
      <ellipse cx="44" cy="62" rx="5" ry="7" fill="#1e1b4b" />
      <ellipse cx="76" cy="62" rx="5" ry="7" fill="#1e1b4b" />
      <circle cx="42.5" cy="59" r="1.8" fill="white" />
      <circle cx="74.5" cy="59" r="1.8" fill="white" />
      <ellipse cx="32" cy="78" rx="6" ry="3" fill="#fb7185" opacity=".55" />
      <ellipse cx="88" cy="78" rx="6" ry="3" fill="#fb7185" opacity=".55" />
      {species === "cat" && (
        <path
          d="m26 76-16-3m16 10-16 3m84-10 16-3m-16 10 16 3"
          stroke="#312e81"
          strokeWidth="2"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
