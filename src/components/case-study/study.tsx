import type { Metadata } from "next";
import type { ReactElement } from "react";

import { findProject, workUrl } from "@/lib/site/projects";
import type { Project, ProjectShot } from "@/lib/site/project-types";
import { getSiteContent, type SiteContent } from "@/lib/content/store";
import { resolveCopy } from "@/lib/copy/slots";
import { ENTRY_STUDY_SLOTS, STUDY_SLOTS } from "@/lib/copy/surfaces";
import { makeT, type T } from "@/lib/copy/words";
import { studyOrder } from "@/lib/site/book";
import { entryUrl, findEntry, type WorkEntry } from "@/lib/site/portfolio";
import { entryKey, entryWithWords, workWithWords } from "@/lib/copy/portfolio";
import { projectKey } from "@/lib/copy/projects";
import { entryMetadata, workMetadata } from "@/lib/seo/metadata";
import { studyJsonLd, type StudyFacts } from "@/lib/seo/jsonld";
import type { WorkItem } from "@/lib/site/reading-order";
import { githubSponsorsUrl, involvedUrl, isInvolved } from "@/lib/site/sponsor";
import { workShots } from "@/lib/content/work-pictures";
import { CaseStudyContent } from "./CaseStudyContent";
import { EntryStudyContent } from "./EntryStudyContent";

type Surface = "page" | "panel";

/** A case study ready to draw, on its own page or in the panel. */
export type Study = {
  /** The work's name, for the bar above the study. */
  name: string;
  /** The study's own words: `study.all`, `study.back`. */
  t: T;
  /** Where the work is listed: the book for a Selected Work, its place on
   *  the Work page for the rest. */
  listedAt: string;
  /** The study itself; `titleId` names its title, for a dialog to be labelled by. */
  content: (surface: Surface, titleId?: string) => ReactElement;
  /** The page's title, description and share card, from the same words. */
  metadata: Metadata;
  /** The page's structured data: the work, by her, from the same words
   *  (studyJsonLd). None for client work, which is kept out of search. */
  jsonLd?: unknown[];
};

/**
 * The case study at /work/<id>, with its words from Notion: a Selected
 * Work's, or another piece of work's. Undefined for any other id.
 */
export async function loadStudy(id: string): Promise<Study | undefined> {
  const project = findProject(id);
  if (project) return projectStudy(project, await getSiteContent());
  const content = await getSiteContent();
  // the code's work, or work that is in Notion alone (src/lib/pages/new-rows.ts)
  const entry = findEntry(id) ?? content.newWork?.find((work) => work.slug === id);
  return entry && entryStudy(entry, content);
}

/** The case studies' ids in the order set in Notion: with the chapters a
 *  Work row files work under, the Work page's order, which Next follows. */
const sequenceOf = (content: SiteContent) => studyOrder(content.workOrder).map((study) => study.id);

/**
 * What a study's structured data says of its work: the work as its page shows
 * it, with Notion's words and pictures (workWithWords, as the study's own
 * content reads it). Undefined for client work, which stays low key.
 */
function factsOf(item: WorkItem | undefined): StudyFacts | undefined {
  if (!item) return undefined;
  const pictures = (shots: { desktop?: ProjectShot; phone?: ProjectShot } = {}) => [shots.desktop, shots.phone].filter((shot): shot is ProjectShot => Boolean(shot));
  if (item.kind === "study") {
    const { project } = item;
    return { path: workUrl(project), name: project.name, description: project.hook, kind: project.tagline, year: project.year, site: project.site?.url, about: project.site?.graphId, pictures: pictures(project.shots) };
  }
  const { entry } = item;
  if (entry.clientWork) return undefined;
  return { path: entryUrl(entry), name: entry.name, description: entry.tagline, kind: entry.kind, site: entry.site?.url, pictures: pictures(entry.shots) };
}

/** The structured data for the work with this id, read as its study reads it. */
function studyData(t: T, content: SiteContent, id: string): unknown[] | undefined {
  const { order } = workWithWords(t, { sequence: sequenceOf(content), shots: workShots(content), filed: content.filed, extra: content.newWork });
  const facts = factsOf(order.find((item) => item.id === id));
  return facts && studyJsonLd(content.copy, facts);
}

/** A Selected Work's study, followed by the next piece in the Work page's order. */
function projectStudy(project: Project, content: SiteContent): Study {
  const words = resolveCopy(content.copy, STUDY_SLOTS);
  const sequence = sequenceOf(content);
  const t = makeT(words);
  return {
    name: t(projectKey(project.id, "name")),
    t,
    listedAt: "/#work",
    metadata: workMetadata(content, project, workUrl(project)),
    jsonLd: studyData(t, content, project.id),
    content: (surface, titleId) => (
      <CaseStudyContent
        id={project.id}
        words={words}
        surface={surface}
        titleId={titleId}
        sequence={sequence}
        filed={content.filed}
        extra={content.newWork}
        shots={workShots(content)}
        sponsorUrl={githubSponsorsUrl(content.links)}
        involvedUrl={isInvolved(project.id) ? involvedUrl(project.id, content.links) : undefined}
      />
    ),
  };
}

/** Another piece of work's study, listed at its place on the Work page. */
function entryStudy(entry: WorkEntry, content: SiteContent): Study {
  const words = resolveCopy(content.copy, ENTRY_STUDY_SLOTS);
  const t = makeT(words);
  return {
    name: entry.fromNotion ? entry.name : t(entryKey(entry.slug, "name")),
    t,
    listedAt: `/work#${entry.slug}`,
    metadata: entryMetadata(content, entryWithWords(t, entry), entryUrl(entry)),
    jsonLd: studyData(t, content, entry.slug),
    content: (surface, titleId) => (
      <EntryStudyContent
        slug={entry.slug}
        words={words}
        surface={surface}
        titleId={titleId}
        shots={workShots(content)}
        filed={content.filed}
        sequence={sequenceOf(content)}
        extra={content.newWork}
      />
    ),
  };
}
