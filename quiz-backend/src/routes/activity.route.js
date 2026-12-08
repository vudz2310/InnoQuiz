import express from "express";
import { verifyToken } from "../middlewares/authMiddleware.js";
import { activityService } from "../services/activity.service.js";
const router = express.Router();
router.use(verifyToken);
const action = (handler) => async (req, res, next) => {
  try {
    res.json({ success: true, data: await handler(req) });
  } catch (error) {
    next(error);
  }
};
router.get('/quiz-options', action(req => activityService.quizOptions(req.user.id)));
router.get('/class-options', action(req => activityService.classOptions(req.user.id)));
router.get(
  "/classes",
  action((req) => activityService.classes(req.user.id)),
);
router.post(
  "/classes",
  action((req) => activityService.createClass(req.user.id, req.body)),
);
router.post(
  "/classes/join",
  action((req) => activityService.joinClass(req.user.id, req.body.code)),
);
router.get(
  "/",
  action((req) => activityService.list(req.user.id, req.query)),
);
router.post(
  "/",
  action((req) => activityService.create(req.user.id, req.body)),
);
router.post(
  "/join",
  action((req) => activityService.join(req.user.id, req.body.code)),
);
router.post(
  "/attempts/:attemptId/violations",
  action((req) =>
    activityService.violation(
      req.user.id,
      req.params.attemptId,
      req.body.eventType,
    ),
  ),
);
router.post(
  "/attempts/:attemptId/force-submit",
  action((req) =>
    activityService.forceSubmit(req.user.id, req.params.attemptId),
  ),
);
router.get(
  "/:id",
  action((req) => activityService.get(req.user.id, req.params.id)),
);
router.post(
  "/:id/start",
  action((req) => activityService.start(req.user.id, req.params.id)),
);
router.get(
  "/:id/monitor",
  action((req) => activityService.monitor(req.user.id, req.params.id)),
);
router.patch(
  "/:id/status",
  action((req) =>
    activityService.status(req.user.id, req.params.id, req.body.status),
  ),
);
router.patch('/:id/publication', action(req => activityService.publication(req.user.id,req.params.id,req.body.published)));

export const activityRoute = router;
