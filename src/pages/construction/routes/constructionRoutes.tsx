import { lazy } from "react";
import type { RouteObject } from "react-router-dom";

const DesignsPage = lazy(() =>
  import("../pages/DesignsPage").then((m) => ({ default: m.DesignsPage }))
);
const DesignEditorPage = lazy(() =>
  import("../pages/DesignEditorPage").then((m) => ({ default: m.DesignEditorPage }))
);
const ExtensionsPage = lazy(() =>
  import("../pages/ExtensionsPage").then((m) => ({ default: m.ExtensionsPage }))
);
const RuleWatchPage = lazy(() =>
  import("../pages/RuleWatchPage").then((m) => ({ default: m.RuleWatchPage }))
);

/**
 * Add as children of the organisation route (":organizationId"), next to the studio routes, and add a menu item
 * "Building Studio" → "construction/designs".
 */
export const constructionRoutes: RouteObject[] = [
  { path: "construction/designs", element: <DesignsPage /> },
  { path: "construction/designs/:designId", element: <DesignEditorPage /> },
  { path: "construction/extensions", element: <ExtensionsPage /> },
  { path: "construction/rule-watch", element: <RuleWatchPage /> },
];

export default constructionRoutes;
