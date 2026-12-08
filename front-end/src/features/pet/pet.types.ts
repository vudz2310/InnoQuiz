export type PetSpecies = "owl" | "cat" | "fox" | "rabbit" | "bear" | "dragon";
export interface PetDefinition {
  id: PetSpecies;
  name: string;
  color: string;
  description: string;
}
export interface OwnedPet {
  id: string;
  species: PetSpecies;
  xp: number;
  level: number;
  stage: number;
  nextLevelXp: number | null;
  levelStartXp: number;
  adoptedAt: string;
}
export interface PetCollection {
  catalog: PetDefinition[];
  pets: OwnedPet[];
  activePetId: string;
  totalXp: number;
  xpPerCorrect: number;
}
export interface PetRanking {
  id: string;
  name: string;
  species: PetSpecies | null;
  xp: number;
  rank: number;
  isMe: boolean;
}
export interface PetLeaderboard {
  items: PetRanking[];
  me: { id: string; xp: number; rank: number } | null;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
