import { Router, type IRouter } from "express";
import healthRouter from "./health";
import analysisRouter from "./analysis";
import openaiRouter from "./openai";

const router: IRouter = Router();

router.use(healthRouter);
router.use(analysisRouter);
router.use(openaiRouter);

export default router;
