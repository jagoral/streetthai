import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  type AnyRouter,
  type RouteComponent,
} from "@tanstack/react-router";
import { createRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";

export interface HarnessRoute {
  path: string;
  component: RouteComponent;
}

export interface MountRoutesOptions {
  initialPath: string;
  routes: HarnessRoute[];
  layout?: RouteComponent;
}

export interface MountedRoutes {
  router: AnyRouter;
  unmount: () => void;
}

/** The HTML that the server sends for a screen, before any of the app runs in the browser. */
export async function renderOnServer({ path, component }: HarnessRoute): Promise<string> {
  const rootRoute = createRootRoute({ component: Outlet });
  const router = createRouter({
    routeTree: rootRoute.addChildren([
      createRoute({ getParentRoute: () => rootRoute, path, component }),
    ]),
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  await router.load();
  return renderToString(<RouterProvider router={router} />);
}

/**
 * Mounts screens in a memory-history router, wrapped in an optional layout that renders an
 * `<Outlet />`, so browser tests can render route components and follow real links.
 */
export function mountRoutes({ initialPath, routes, layout }: MountRoutesOptions): MountedRoutes {
  const rootRoute = createRootRoute({ component: layout ?? Outlet });
  const router = createRouter({
    routeTree: rootRoute.addChildren(
      routes.map(({ path, component }) =>
        createRoute({ getParentRoute: () => rootRoute, path, component }),
      ),
    ),
    history: createMemoryHistory({ initialEntries: [initialPath] }),
  });
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  root.render(<RouterProvider router={router} />);
  return {
    router,
    unmount: () => {
      root.unmount();
      container.remove();
    },
  };
}
