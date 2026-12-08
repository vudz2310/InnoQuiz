import express from 'express';
import rateLimit from 'express-rate-limit';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { communityService } from '../services/community.service.js';

export function createCommunityRouter(service = communityService) {
  const router = express.Router();
  const auth = authMiddleware.authenticationUser;
  const action = callback => async (req, res, next) => {
    try { res.json({ success: true, data: await callback(req) }); } catch (error) { next(error); }
  };
  router.get('/features', authMiddleware.optionalAuth, action(req => service.features(req.user?.id, req.query)));
  router.post('/contact', rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false }), action(async req => {
    const message = await service.contact(req.body);
    return { id: message.id, createdAt: message.createdAt };
  }));
  router.use(auth);
  router.get('/favorites', action(req => service.favorites(req.user.id, req.query)));
  router.get('/favorites/ids', action(req => service.favoriteIds(req.user.id)));
  router.put('/favorites/:quizId', action(req => service.favorite(req.user.id, req.params.quizId, true)));
  router.delete('/favorites/:quizId', action(req => service.favorite(req.user.id, req.params.quizId, false)));
  router.post('/features', action(req => service.createFeature(req.user.id, req.body)));
  router.put('/features/:id/vote', action(req => service.vote(req.user.id, req.params.id, true)));
  router.delete('/features/:id/vote', action(req => service.vote(req.user.id, req.params.id, false)));
  router.patch('/features/:id/status', action(req => service.setFeatureStatus(req.user.id, req.params.id, req.body?.status)));
  router.get('/support', action(req => service.supportMessages(req.user.id, req.query)));
  router.patch('/support/:id', action(req => service.resolveSupport(req.user.id, req.params.id, req.body?.resolved)));
  return router;
}
export const communityRoute = createCommunityRouter();
