import { Router } from "express";
import adminSystemTelemetryAndTranslationsRouter from "./adminSystemTelemetryAndTranslations.routes";
import adminSystemUsersRouter from "./adminSystemUsers.routes";
import adminSystemUsersBulkAndDeleteRouter from "./adminSystemUsersBulkAndDelete.routes";
import adminSystemAuditAndSearchRouter from "./adminSystemAuditAndSearch.routes";

export { assertAdminCanMutateTargetRole } from "./adminSystem.helpers";

const router = Router();

router.use(adminSystemTelemetryAndTranslationsRouter);
router.use(adminSystemUsersRouter);
router.use(adminSystemUsersBulkAndDeleteRouter);
router.use(adminSystemAuditAndSearchRouter);

export default router;
