import express from "express";
import { verifyToken } from "../middlewares/authMiddleware.js";
import { petService } from "../services/pet.service.js";

export function createPetRouter(service = petService) {
  const router = express.Router();
  router.use(verifyToken);
  function action(callback) {
    return async (req, res, next) => {
      try {
        res.json({ success: true, data: await callback(req) });
      } catch (error) {
        next(error);
      }
    };
  }
  router.get(
    "/me",
    action((req) => service.getCollection(req.user.id)),
  );
  router.get(
    "/leaderboard",
    action((req) => service.getLeaderboard(req.user.id, req.query)),
  );
  router.post(
    "/adopt",
    action((req) => service.adopt(req.user.id, req.body?.species)),
  );
  router.patch(
    "/active",
    action((req) => service.select(req.user.id, req.body?.petId)),
  );
  return router;
}
export const petRoute = createPetRouter();
