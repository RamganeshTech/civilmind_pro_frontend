import type { RouteObject } from "react-router-dom";
import { DesignsPage } from "../pages/DesignsPage";
import { DesignEditorPage } from "../pages/DesignEditorPage";
import { ExtensionsPage } from "../pages/ExtensionsPage";
import { RuleWatchPage } from "../pages/RuleWatchPage";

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
