/**
 * Session-only public API. Features that the auth index itself depends on (for example the
 * module catalog used by RouteGuard) import `useAuth` from here to avoid a require cycle.
 */
export { useAuth } from '../presentation/context/AuthProvider';
