import { Router, type IRouter } from "express";
import dashboardRouter from "./dashboard";
import simulationsRouter from "./simulations";
import missionsRouter from "./missions";
import vaultRouter from "./vault";
import dissectorRouter from "./dissector";
import scenarioRouter from "./scenario";
import portfolioRouter from "./portfolio";
import insightsRouter from "./insights";
import goalsRouter from "./goals";
import arenaRouter from "./arena";
import observatoryRouter from "./observatory";
import profilesRouter from "./profiles";
import libraryRouter from "./library";
import filesRouter from "./files";

const router: IRouter = Router();

router.use("/dashboard", dashboardRouter);
router.use("/simulations", simulationsRouter);
router.use("/missions", missionsRouter);
router.use("/vault", vaultRouter);
router.use("/dissector", dissectorRouter);
router.use("/scenario", scenarioRouter);
router.use("/portfolio", portfolioRouter);
router.use("/insights", insightsRouter);
router.use("/goals", goalsRouter);
router.use("/arena", arenaRouter);
router.use("/observatory", observatoryRouter);
router.use("/models", profilesRouter);
router.use("/library", libraryRouter);
router.use("/files", filesRouter);

export default router;
