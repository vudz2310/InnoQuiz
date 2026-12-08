import { privateApi } from "../../utils/axiosInstance";
import type {
  PetCollection,
  PetLeaderboard,
  PetSpecies,
} from "../../features/pet/pet.types";

export const petApi = {
  async collection(): Promise<PetCollection> {
    return (await privateApi.get("/pets/me")).data.data;
  },
  async adopt(species: PetSpecies): Promise<PetCollection> {
    return (await privateApi.post("/pets/adopt", { species })).data.data;
  },
  async select(petId: string): Promise<PetCollection> {
    return (await privateApi.patch("/pets/active", { petId })).data.data;
  },
  async leaderboard(page = 1): Promise<PetLeaderboard> {
    return (
      await privateApi.get("/pets/leaderboard", { params: { page, limit: 10 } })
    ).data.data;
  },
};
