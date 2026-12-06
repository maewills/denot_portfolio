/**
 * The revalidation route's secret for a run of the suite: made fresh each
 * run, so no secret is written into the repository and the route is shown
 * to take only the one it was given. Playwright's workers inherit the
 * config's environment, so the config and the specs agree on it.
 */
import { randomBytes } from "node:crypto";

export const STAND_IN_REVALIDATION_SECRET: string = (process.env.E2E_REVALIDATION_SECRET ??= randomBytes(16).toString("hex"));
