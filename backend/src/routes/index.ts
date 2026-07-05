import { Router } from "express";
import authRoutes from "./auth.routes";
import serverRoutes from "./servers.routes";
import scanRoutes from "./scan.routes";

const router = Router();

router.use("/auth", authRoutes);
router.use("/servers", serverRoutes);
router.use("/scan", scanRoutes);

export default router;
