import type { BlogSlug } from '#lib/data/blog.ts';
import ManagingStateInElmSinglePageApps from './ManagingStateInElmSinglePageApps.astro';
import MotivationBehindTrueAcumen from './MotivationBehindTrueAcumen.astro';

/** Every post component takes exactly this — the heading it renders. */
export interface PostProps {
  title: string;
  date: string;
}

/** What an `.astro` module's default export is, for a component taking `PostProps`. */
export type PostComponent = (props: PostProps) => unknown;

/**
 * The component that renders each post. `Record<BlogSlug, ...>` is what makes
 * this exhaustive: adding an entry to `blogPosts` without writing its component
 * is a compile error here, rather than a `/blog/<slug>` that prerenders to an
 * empty page, with nothing in the build or the tests to notice.
 */
export const postComponents: Record<BlogSlug, PostComponent> = {
  'managing-state-in-elm-single-page-applications': ManagingStateInElmSinglePageApps,
  'motivation-behind-true-acumen': MotivationBehindTrueAcumen
};
