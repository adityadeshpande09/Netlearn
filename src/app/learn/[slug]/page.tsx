import lessonStyles from "@/features/learning/virtualization.module.css";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Check, Clock3, Info } from "lucide-react";
import { getLesson, lessons } from "@/content/lessons";
import { Quiz } from "@/features/learning/quiz";
import { LessonSidebar } from "@/features/learning/lesson-sidebar";
import { LessonDiagram } from "@/features/learning/lesson-diagram";
export function generateStaticParams() {
  return lessons.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const lesson = getLesson(slug);
  return lesson
    ? { title: lesson.title, description: lesson.summary }
    : { title: "Lesson not found" };
}
export default async function LessonPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const lesson = getLesson(slug);
  if (!lesson) notFound();
  const summaries = lessons.map(({ slug, order, title, summary, minutes }) => ({
    slug,
    order,
    title,
    summary,
    minutes,
  }));
  const next = lessons[lesson.order];
  return (
    <main id="main-content" tabIndex={-1} className="lesson-layout page-width">
      <LessonSidebar lessons={summaries} active={lesson.slug} />
      <article className={`lesson-article ${lessonStyles.article}`}>
        <header className="lesson-heading">
          <p className="eyebrow">
            LESSON {String(lesson.order).padStart(2, "0")} /{" "}
            {String(lessons.length).padStart(2, "0")}{" "}
            <span className="lesson-time">
              <Clock3 size={14} /> {lesson.minutes} min
            </span>
          </p>
          <h1>{lesson.title}</h1>
          <p>{lesson.question}</p>
        </header>
        <section
          className="lesson-objectives"
          aria-labelledby="objectives-heading"
        >
          <h2 id="objectives-heading">By the end, you&apos;ll be able to…</h2>
          <ul>
            {lesson.objectives.map((objective) => (
              <li key={objective}>
                <Check size={16} />
                {objective}
              </li>
            ))}
          </ul>
        </section>
        {lesson.sections.length > 6 && (
          <nav className={lessonStyles.outline} aria-label="In this lesson">
            <h2>Read in sections</h2>
            <p>
              This longer lesson is split into topics. Review questions help you
              check your reasoning; the final quiz records completion.
            </p>
            <ol>
              {lesson.sections.map((section, index) => (
                <li key={section.title}>
                  <a href={`#lesson-section-${index + 1}`}>
                    {section.title.replace(/^\d+\. /, "")}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}
        <LessonDiagram type={lesson.diagram} />
        <div className="lesson-body">
          {lesson.sections.map((section, index) => (
            <section key={section.title}>
              <h2 id={`lesson-section-${index + 1}`} tabIndex={-1}>
                {section.title}
              </h2>
              {section.body.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              {section.checkpoint && (
                <aside className={lessonStyles.checkpoint}>
                  <strong>Pause and explain</strong>
                  <p>{section.checkpoint.question}</p>
                  <details>
                    <summary>Compare your reasoning</summary>
                    <p>{section.checkpoint.answer}</p>
                  </details>
                </aside>
              )}
              {section.callout && (
                <aside className="lesson-callout">
                  <Info size={19} />
                  <div>
                    <strong>{section.callout.label}</strong>
                    <p>{section.callout.body}</p>
                  </div>
                </aside>
              )}
            </section>
          ))}
        </div>
        <section className="lesson-glossary" aria-labelledby="glossary-heading">
          <p className="eyebrow">KEY TERMS TO TAKE WITH YOU</p>
          <h2 id="glossary-heading">The words behind the idea.</h2>
          <dl>
            {lesson.concepts.map((concept) => (
              <div key={concept.term}>
                <dt>{concept.term}</dt>
                <dd>{concept.definition}</dd>
              </div>
            ))}
          </dl>
        </section>
        {lesson.sources && (
          <section
            className={lessonStyles.sources}
            aria-labelledby="lesson-sources"
          >
            <h2 id="lesson-sources">Sources and further reading</h2>
            {lesson.sourceNote && <p>{lesson.sourceNote}</p>}
            <ul>
              {lesson.sources.map((source) => (
                <li key={source.url}>
                  <a href={source.url}>{source.title}</a>
                </li>
              ))}
            </ul>
          </section>
        )}
        <aside className="lesson-callout">
          <Info size={19} />
          <div>
            <strong>Put the idea to work</strong>
            {lesson.slug === "virtualization" && (
              <p>
                The tools below explain the underlying Ethernet, ARP and IPv4
                behavior. They do not simulate overlay tunnels.
              </p>
            )}
            <p>
              {lesson.slug === "mac-vs-ip" || lesson.slug === "subnetting" ? (
                <Link href="/tools/subnet">
                  Explore address boundaries in the Subnet Visualizer →
                </Link>
              ) : lesson.slug === "network-basics" ||
                lesson.slug === "switches" ? (
                <Link href="/labs/packet-journey">
                  Follow devices and connections in Packet Journey →
                </Link>
              ) : (
                <Link href="/labs/packet-journey">
                  Follow every decision in Packet Journey →
                </Link>
              )}
            </p>
            <p>
              <Link href="/labs/troubleshooting">
                Use the evidence to repair a network in guided labs →
              </Link>
            </p>
          </div>
        </aside>
        <Quiz
          key={lesson.slug}
          quiz={lesson.quiz}
          slug={lesson.slug}
          {...(next
            ? { nextLesson: { slug: next.slug, title: next.title } }
            : {})}
        />
      </article>
    </main>
  );
}
