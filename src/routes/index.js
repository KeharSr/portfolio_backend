import authRoutes from "./auth.routes.js";
import profileRoutes from "./profile.routes.js";
import siteSettingRoutes from "./siteSetting.routes.js";
import sectionRoutes from "./section.routes.js";
import contactMessageRoutes from "./contactMessage.routes.js";
import mediaRoutes from "./media.routes.js";
import { Router } from "express";
import crudRouter from "./crudRouter.js";
import { optionalAuth } from "../middlewares/auth.js";
import * as v from "../validators/index.js";
import * as c from "../controllers/crud.controllers.js";
import projectController from "../controllers/project.controller.js";
import * as portfolioController from "../controllers/portfolio.controller.js";

const router = Router();

router.get("/health", (req, res) => res.json({ success: true, status: "ok" }));

router.get("/", (req, res) =>
  res.json({ success: true, status: "Server is good and running" }),
);

router.use("/auth", authRoutes);
router.get("/portfolio", portfolioController.getPortfolio);
router.use("/profile", profileRoutes);
router.use("/settings", siteSettingRoutes);

router.use("/social-links", crudRouter(c.socialLinkController, v.socialLink));
router.use("/skills", crudRouter(c.skillController, v.skill));
router.use("/experiences", crudRouter(c.experienceController, v.experience));
router.use("/educations", crudRouter(c.educationController, v.education));
router.use(
  "/certifications",
  crudRouter(c.certificationController, v.certification),
);
router.use("/services", crudRouter(c.serviceController, v.service));
router.use("/testimonials", crudRouter(c.testimonialController, v.testimonial));
router.use(
  "/projects",
  crudRouter(projectController, v.project, {
    extend: (r) =>
      r.get("/slug/:slug", optionalAuth, projectController.getBySlug),
  }),
);
router.use("/sections", sectionRoutes);
router.use("/messages", contactMessageRoutes);
router.use("/media", mediaRoutes);

export default router;
