/**
 * The three cards share one shell (`Card.astro`), and `app.css` styles that
 * shell by class name. These render each card and pin what a visitor gets: the
 * title, where it links, and one paragraph per description entry — plus the
 * one structural rule the shell exists to keep, that a card with several links
 * is never wrapped in an outer anchor.
 */
import { describe, expect, it } from 'vitest';
import type { Link, Project, Talk } from '#lib/types.ts';
import { renderDocument } from '#lib/testing/render.ts';
import LinkCard from './LinkCard.astro';
import TalkCard from './TalkCard.astro';
import ProjectCard from './ProjectCard.astro';

let document: Document;

async function render(component: Parameters<typeof renderDocument>[0], props: Record<string, unknown>) {
  document = await renderDocument(component, { props });
}

const card = () => document.querySelector('.project')!;
const title = () => card().querySelector('.project-top .pname')!;
const paragraphs = () => [...card().querySelectorAll('.pdesc')].map((p) => p.textContent);

describe('LinkCard', () => {
  const link: Link = { name: 'rallyd', description: ['First.', 'Second.'], url: 'https://rallyd.net' };

  it('is one anchor to the link, with the title, the arrow and each description paragraph', async () => {
    await render(LinkCard, { link });

    expect(card().tagName).toBe('A');
    expect(card().getAttribute('href')).toBe('https://rallyd.net');
    expect(title().tagName).toBe('P');
    expect(title().textContent).toBe('rallyd');
    expect(card().querySelector('.project-top .arrow svg')).not.toBeNull();
    expect(paragraphs()).toEqual(['First.', 'Second.']);
  });
});

describe('TalkCard', () => {
  const talk: Talk = {
    title: 'Testing in Production',
    event: 'Podcast',
    date: 'January 2025',
    description: ['A conversation.'],
    videoUrl: 'https://www.youtube.com/watch?v=6qv0sCcV_Zg'
  };

  it('is one anchor to the video, with the title, the event line and the description', async () => {
    await render(TalkCard, { talk });

    expect(card().tagName).toBe('A');
    expect(card().getAttribute('href')).toBe(talk.videoUrl);
    expect(title().textContent).toBe('Testing in Production');
    expect(card().querySelector('.arrow')).not.toBeNull();
    expect(card().querySelector('.talk-meta')!.textContent).toBe('Podcast · January 2025');
    expect(paragraphs()).toEqual(['A conversation.']);
  });
});

describe('ProjectCard', () => {
  const project: Project = {
    name: 'apibuilder',
    description: ['One.', 'Two.'],
    githubUrl: 'https://github.com/apicollective/apibuilder',
    projectUrl: 'https://www.apibuilder.io'
  };

  it('is a plain container whose title links to the primary url, with an icon per link and no arrow', async () => {
    await render(ProjectCard, { project });

    expect(card().tagName).toBe('DIV');
    expect(card().closest('a')).toBeNull();
    expect(title().tagName).toBe('A');
    expect(title().getAttribute('href')).toBe('https://www.apibuilder.io');
    expect(title().textContent).toBe('apibuilder');
    expect(card().querySelector('.arrow')).toBeNull();
    expect([...card().querySelectorAll('.card-icons a')].map((a) => a.getAttribute('aria-label'))).toEqual([
      'Project website',
      'GitHub repository'
    ]);
    expect(paragraphs()).toEqual(['One.', 'Two.']);
  });

  it('renders a plain title when the project has no url at all', async () => {
    await render(ProjectCard, { project: { name: 'quiet', description: ['Only.'] } });

    expect(title().tagName).toBe('P');
    expect(card().querySelectorAll('a')).toHaveLength(0);
  });
});
