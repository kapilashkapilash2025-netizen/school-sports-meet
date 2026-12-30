import { Router } from "express";
import {
  addParticipantHandler,
  createEventHandler,
  listEventsHandler,
  listParticipantsHandler,
  metricsHandler,
  removeParticipantHandler
} from "../controllers/eventController.js";

import { deleteEventHandler } from "../controllers/eventController.js";

const router = Router();

router.get("/", listEventsHandler);
router.get("/metrics", metricsHandler);
router.get("/:id/participants", listParticipantsHandler);
router.post("/", createEventHandler);
router.post("/:id/participants", addParticipantHandler);
router.delete("/:id/participants/:participantId", removeParticipantHandler);

router.delete("/:id", deleteEventHandler);

export default router;
