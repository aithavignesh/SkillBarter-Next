"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useAuth } from "../context/AuthContext";
import { SpotlightNavigation } from "../components/SpotlightNavigation";
import {
  ArrowRight,
  ArrowUpRight,
  Compass,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Users,
  BookOpen,
  BriefcaseBusiness,
  HeartHandshake,
  ChevronDown,
  CheckCircle2,
} from "lucide-react";

const features = [
  {
    icon: Compass,
    title: "Discover locally",
    text: "Search for people and skills that are relevant to you.",
    detail: "Find people and skills that are relevant to where you are and what you want to learn.",
  },
  {
    icon: Sparkles,
    title: "Smart matching",
    text: "Use compatibility signals to surface useful skill exchanges.",
    detail: "Use skill compatibility and shared interests to surface people who can contribute something useful to your learning goals.",
  },
  {
    icon: MessageCircle,
    title: "Keep it practical",
    text: "Move from a match to a real conversation and scheduled exchange.",
    detail: "Move from discovering a person to a real conversation, focused exchange and scheduled learning session.",
  },
  {
    icon: ShieldCheck,
    title: "Build trust",
    text: "Profiles, reviews and verification help members choose confidently.",
    detail: "Profiles, reviews and verification give you more context before starting an exchange.",
  },
];

const exchangeTypes = [
  {
    icon: BookOpen,
    title: "Learn a skill",
    text: "Pick up practical skills from someone who already uses them.",
    detail: "Find someone who already uses the skill you want to learn, then start a practical exchange around that goal.",
  },
  {
    icon: BriefcaseBusiness,
    title: "Share your expertise",
    text: "Turn what you know into useful value for another member.",
    detail: "Add the skills you can confidently teach so other members can discover the value you can contribute.",
  },
  {
    icon: HeartHandshake,
    title: "Grow your network",
    text: "Meet people around shared interests, projects and goals.",
    detail: "Connect through shared skills, interests and projects instead of simply browsing profiles.",
  },
];

const faqs: ReadonlyArray<readonly [string, string]> = [
  [
    "Do I need to pay to start?",
    "No. SkillBarter is designed around skill-for-skill exchanges, so you can create a profile and start exploring without making money the starting point.",
  ],
  [
    "What can I exchange?",
    "Anything practical that another member can learn from you: coding, design, languages, fitness, communication, music, career skills and many other areas.",
  ],
  [
    "How do I choose someone to exchange with?",
    "Review their profile, skills, location and available trust signals, then start a conversation before proposing an exchange.",
  ],
  [
    "Can I use SkillBarter for professional growth?",
    "Yes. You can use exchanges for portfolio feedback, interview preparation, project guidance, tools, creative skills and peer learning.",
  ],
];

const MeetingPointVisual: React.FC = () => (
  <div className="relative mx-auto flex min-h-[390px] w-full max-w-[560px] flex-col items-center gap-3 px-2 text-center lg:mt-[-4px] lg:block lg:h-[390px]">
    <div className="relative text-[10px] font-bold uppercase tracking-[0.2em] text-[#556277] dark:text-[#aab4c2] lg:absolute lg:left-1/2 lg:top-0 lg:h-8 lg:-translate-x-1/2">
      Two skills, one exchange
    </div>

    <div className="order-1 relative flex h-[112px] w-full max-w-[290px] shrink-0 flex-col items-center justify-center rounded-[32px] border border-[rgba(126,143,151,.42)] bg-[rgba(181,193,195,.18)] dark:border-[#43516a] dark:bg-[#202936]/90 lg:absolute lg:left-0 lg:top-12 lg:order-none lg:h-[270px] lg:w-[58%] lg:max-w-none lg:rounded-full lg:pr-20">
      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#556277] dark:text-[#aab4c2]">You teach</p>
      <p className="mt-3 text-[clamp(1rem,1.7vw,1.25rem)] font-semibold tracking-[-0.03em] text-[#17233b] dark:text-[#f2f5f8]">
        Web Development
      </p>
      <span className="mt-3 h-px w-12 bg-[rgba(126,143,151,.42)] dark:bg-[#43516a] lg:mt-4" />
    </div>

    <div className="order-3 relative flex h-[112px] w-full max-w-[290px] shrink-0 flex-col items-center justify-center rounded-[32px] border border-[rgba(201,135,125,.4)] bg-[rgba(218,170,160,.22)] dark:border-[#60404a] dark:bg-[#2b2026]/90 lg:absolute lg:right-0 lg:top-12 lg:order-none lg:h-[270px] lg:w-[58%] lg:max-w-none lg:rounded-full lg:pl-20">
      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#556277] dark:text-[#aab4c2]">You learn</p>
      <p className="mt-3 text-[clamp(1rem,1.7vw,1.25rem)] font-semibold tracking-[-0.03em] text-[#17233b] dark:text-[#f2f5f8]">
        UI/UX Design
      </p>
      <span className="mt-3 h-px w-12 bg-[rgba(201,135,125,.4)] dark:bg-[#60404a] lg:mt-4" />
    </div>

    <div className="order-2 relative z-10 flex h-[76px] w-[76px] shrink-0 flex-col items-center justify-center rounded-full border-[6px] border-[#f7f7f5] bg-[#17233b] text-white shadow-[0_8px_20px_rgba(23,35,59,.12)] ring-1 ring-[#17233b]/10 dark:border-[#10141c] dark:bg-[#344054] lg:absolute lg:left-1/2 lg:top-[145px] lg:order-none lg:h-[100px] lg:w-[100px] lg:-translate-x-1/2 lg:border-[7px]">
      <Users aria-hidden="true" className="h-5 w-5 text-[#f7f7f5]" />
      <span className="mt-1 text-[10px] font-bold uppercase tracking-[0.18em]">Match</span>
    </div>

    <div className="order-4 relative flex items-center gap-3 pb-1 text-[10px] font-medium uppercase tracking-[0.16em] text-[#556277] dark:text-[#aab4c2] lg:absolute lg:bottom-3 lg:left-1/2 lg:order-none lg:-translate-x-1/2">
      <span className="h-px w-8 bg-[#17233b]/20 dark:bg-white/20" />
      <span>Learn together</span>
      <span className="h-px w-8 bg-[#d31d24]/30" />
    </div>
  </div>
);

type DetailItem = {
  label: string;
  text: string;
};

const InteractiveInfoBlock: React.FC<{
  label?: string;
  title: string;
  text: string;
  details: DetailItem[];
  dark?: boolean;
  className?: string;
}> = ({ label, title, text, details, dark = false, className = "" }) => {
  const [active, setActive] = useState(false);

  return (
    <div
      className={`${dark ? "landing-outcome-block" : "landing-step-block"} ${className} ${active ? "landing-info-block--active" : ""}`}
      tabIndex={0}
      role="button"
      aria-expanded={active}
      onMouseEnter={() => setActive(true)}
      onMouseLeave={() => setActive(false)}
      onFocus={() => setActive(true)}
      onBlur={() => setActive(false)}
      onClick={() => setActive((current) => !current)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          setActive((current) => !current);
        }
      }}
    >
      <div className="landing-info-block__summary">
        {label && <span className="landing-step-number">{label}</span>}
        <h3 className={dark ? "landing-outcome-title" : undefined}>{title}</h3>
        <p className={dark ? "landing-outcome-text" : undefined}>{text}</p>
      </div>
      <div
        className={`landing-info-block__details ${active ? "landing-info-block__details--active" : ""}`}
        aria-hidden={!active}
      >
        <div className="landing-info-block__details-inner">
          {details.map(({ label: detailLabel, text: detailText }) => (
            <div key={detailLabel} className="landing-info-block__detail">
              <span>{detailLabel}</span>
              <p>{detailText}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const PathwaySection: React.FC = () => (
  <div id="how-it-works" className="border-b border-[#dedfdd] dark:border-[#2b3442]">
    <section className="bg-white dark:bg-[#171c26]">
      <div className="mx-auto grid max-w-7xl grid-cols-1 px-5 sm:px-8 lg:grid-cols-3 lg:px-10">
        <InteractiveInfoBlock
          label="01"
          title="Tell us what you know"
          text="Add the skills you can teach and the skills you want to learn."
          details={[
            { label: "WHAT YOU TEACH", text: "List the practical skills you are comfortable helping another member learn." },
            { label: "WHAT YOU WANT", text: "Add the topics, tools, or craft you want guidance with next." },
          ]}
        />
        <InteractiveInfoBlock
          label="02"
          title="Find the right person"
          text="Discover people by skill, interests, location and trust signals."
          className="border-y border-[#e8e9e8] dark:border-[#2b3442] lg:border-x lg:border-y-0"
          details={[
            { label: "RECIPROCAL MATCH", text: "See members whose teaching strengths align with your learning goals." },
            { label: "TRUST CONTEXT", text: "Review profiles, experience level, and past exchange feedback before reaching out." },
          ]}
        />
        <InteractiveInfoBlock
          label="03"
          title="Start learning"
          text="Talk, agree on a session and learn together."
          details={[
            { label: "AGREE & SCHEDULE", text: "Confirm a session format and time window that works for both participants." },
            { label: "EXCHANGE & REVIEW", text: "Complete the session, confirm mutual progress, and leave an honest peer review." },
          ]}
        />
      </div>
    </section>

    <section className="bg-[#17233b] text-white">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-5 py-12 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:px-10">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#f3a6aa]">Three-step loop</p>
          <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
            Every skill exchange is built on mutual value.
          </h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <InteractiveInfoBlock
            dark
            title="Clear expectations"
            text="Agree on goals, schedule, and format before your first session."
            details={[
              { label: "NEXT", text: "Send a proposal with the skills you offer and what you want to learn." },
            ]}
          />
          <InteractiveInfoBlock
            dark
            title="Verified outcomes"
            text="Both participants confirm completion and share feedback."
            details={[
              { label: "NEXT", text: "Build lasting connections around shared projects and goals." },
            ]}
          />
        </div>
      </div>
    </section>
  </div>
);

const ExploreOption: React.FC<{
  icon: React.ElementType;
  title: string;
  text: string;
  detail: string;
}> = ({ icon: Icon, title, text, detail }) => {
  const [active, setActive] = useState(false);

  return (
    <article
      className={`explore-option ${active ? "explore-option--active" : ""}`}
      tabIndex={0}
      role="button"
      aria-expanded={active}
      onMouseEnter={() => setActive(true)}
      onMouseLeave={() => setActive(false)}
      onFocus={() => setActive(true)}
      onBlur={() => setActive(false)}
      onClick={() => setActive((current) => !current)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          setActive((current) => !current);
        }
      }}
    >
      <div className="explore-option__summary">
        <Icon aria-hidden="true" className="explore-option__icon" />
        <h3>{title}</h3>
        <p>{text}</p>
      </div>
      <div className="explore-option__detail">
        <p>{detail}</p>
      </div>
    </article>
  );
};

const ExploreTree: React.FC<{ ctaHref: string; ctaLabel: string }> = ({ ctaHref, ctaLabel }) => (
  <div className="explore-options">
    <div className="explore-options__grid">
      {exchangeTypes.map(({ icon, title, text, detail }) => (
        <ExploreOption key={title} icon={icon} title={title} text={text} detail={detail} />
      ))}
    </div>
    <Link href={ctaHref} className="explore-options__cta">
      {ctaLabel} <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
    </Link>
  </div>
);

const FeatureGrid: React.FC = () => {
  const [activeFeature, setActiveFeature] = useState<number | null>(null);

  return (
    <div
      className={`feature-grid ${activeFeature === null ? "" : "feature-grid--has-active"}`}
      onMouseLeave={() => setActiveFeature(null)}
    >
      {features.map(({ icon: Icon, title, text, detail }, index) => {
        const active = activeFeature === index;
        const inactive = activeFeature !== null && !active;
        return (
          <div key={title} className="feature-grid__slot">
            <article
              className={`feature-card ${active ? "feature-card--active" : ""} ${inactive ? "feature-card--inactive" : ""}`}
              tabIndex={0}
              role="button"
              aria-expanded={active}
              onMouseEnter={() => setActiveFeature(index)}
              onFocus={() => setActiveFeature(index)}
              onBlur={(event) => {
                if (!event.currentTarget.parentElement?.parentElement?.contains(event.relatedTarget as Node)) {
                  setActiveFeature(null);
                }
              }}
              onClick={() => setActiveFeature((current) => (current === index ? null : index))}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  setActiveFeature((current) => (current === index ? null : index));
                }
              }}
            >
              <Icon aria-hidden="true" className="feature-card__icon" />
              <h3>{title}</h3>
              <p className="feature-card__text">{text}</p>
              <div className="feature-card__detail">
                <span>HOW IT HELPS</span>
                <p>{detail}</p>
              </div>
            </article>
          </div>
        );
      })}
    </div>
  );
};

export default function HomePage() {
  const { user } = useAuth();
  const [hoveredFaqIndex, setHoveredFaqIndex] = useState<number | null>(null);
  const [selectedFaqIndex, setSelectedFaqIndex] = useState<number | null>(null);
  const [dismissedFaqIndex, setDismissedFaqIndex] = useState<number | null>(null);
  const expandedFaqIndex = (hoveredFaqIndex !== dismissedFaqIndex ? hoveredFaqIndex : null) ?? selectedFaqIndex;

  const primaryCtaHref = user ? "/dashboard" : "/register";
  const primaryCtaLabel = user ? "Go to Dashboard" : "Join Community";

  return (
    <>
      <SpotlightNavigation />
      <main className="landing-page min-h-screen bg-[#f7f7f5] text-[#17233b] dark:bg-[#10141c] dark:text-[#edf2f7]">
        {/* Hero section */}
        <section className="relative isolate overflow-hidden border-b border-[#dedfdd] bg-[#f7f7f5] dark:border-[#2b3442] dark:bg-[#10141c]">
          <div
            aria-hidden="true"
            className="landing-hero-background pointer-events-none absolute inset-0 bg-no-repeat"
            style={{ backgroundImage: "url('/images/landingpageimage.png')" }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#f7f7f5]/95 via-[#f7f7f5]/85 to-[#f7f7f5]/75 dark:from-[#10141c]/95 dark:via-[#10141c]/88 dark:to-[#10141c]/80"
          />

          <div className="relative mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20 lg:px-10 lg:py-24">
            <div className="grid gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-white/95 px-3.5 py-1.5 text-xs font-semibold text-[#b71920] shadow-sm dark:border-[#60404a] dark:bg-[#171c26] dark:text-[#ff858a]">
                  <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
                  Peer-to-peer skill exchange
                </div>
                <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-[#17233b] dark:text-[#f2f5f8] sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
                  Teach what you know. <br />
                  <span className="text-[#d31d24]">Learn what you love.</span>
                </h1>
                <p className="mt-6 max-w-xl text-base leading-7 text-[#4d5b72] dark:text-[#c3ccd7] sm:text-lg sm:leading-8">
                  Exchange knowledge directly with real people. No currency, no subscriptions—just
                  fair, reciprocal skill swaps between developers, designers, writers, and learners.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <Link
                    href={primaryCtaHref}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#d31d24] px-6 py-3.5 text-base font-semibold text-white shadow-sm transition-colors hover:bg-[#b71920] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2"
                  >
                    {primaryCtaLabel}
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/discover"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-base font-semibold text-[#17233b] shadow-sm transition-colors hover:bg-[#f7f7f5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d31d24] focus-visible:ring-offset-2 dark:border-[#354050] dark:bg-[#171c26] dark:text-[#f2f5f8] dark:hover:bg-[#202936]"
                  >
                    Browse Available Skills
                  </Link>
                </div>
                <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-medium text-[#556277] dark:text-[#c3ccd7]">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 aria-hidden="true" className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                    Free peer-to-peer exchange
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 aria-hidden="true" className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                    Reciprocal learning
                  </span>
                </div>
              </div>

              <MeetingPointVisual />
            </div>
          </div>
        </section>

        <PathwaySection />

        <section id="explore" className="border-b border-[#dedfdd] bg-white py-16 dark:border-[#2b3442] dark:bg-[#171c26] sm:py-20">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#d31d24]">Your skills have value</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-[#17233b] dark:text-[#f2f5f8] sm:text-4xl">
                More than just learning
              </h2>
            </div>
            <ExploreTree
              ctaHref={user ? "/discover" : "/register"}
              ctaLabel={user ? "Explore matching members" : "Create your profile"}
            />
          </div>
        </section>

        <section id="why-skillbarter" className="bg-[#f7f7f5] py-16 dark:bg-[#10141c] sm:py-20">
          <div className="mx-auto max-w-7xl min-w-0 px-5 sm:px-8 lg:px-10">
            <div className="grid min-w-0 gap-12 lg:grid-cols-[0.7fr_1.3fr] lg:gap-20">
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#d31d24]">
                  Designed around peer learning
                </p>
                <h2 className="mt-4 max-w-md text-3xl font-semibold leading-tight tracking-[-0.04em] text-[#17233b] dark:text-[#f2f5f8] sm:text-4xl">
                  Your next skill can start with one person.
                </h2>
                <p className="mt-5 max-w-md text-[13px] leading-6 text-[#556277] dark:text-[#c3ccd7]">
                  The product is built around a simple journey: find a peer, start a focused learning exchange, then build trust through real sessions.
                </p>
                <Link
                  href="/discover"
                  className="mt-7 inline-flex items-center gap-2 text-[12px] font-bold text-[#17233b] hover:text-[#d31d24] dark:text-[#f2f5f8] dark:hover:text-[#ff6b70]"
                >
                  Find learning partners <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              </div>
              <FeatureGrid />
            </div>
          </div>
        </section>

        <section id="faq" className="border-y border-white/10 bg-[#17233b] py-16 text-[#f7f7f5] sm:py-20">
          <div className="mx-auto max-w-4xl px-5 sm:px-8">
            <div className="text-center">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#f3a6aa]">
                Questions before you join?
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em]">
                A few things people usually ask.
              </h2>
            </div>
            <div
              className="mt-10 border-y border-white/10"
              onPointerLeave={(event) => {
                if (event.pointerType !== "touch") setHoveredFaqIndex(null);
              }}
            >
              {faqs.map(([question, answer], index) => {
                const expanded = expandedFaqIndex === index;
                const answerId = `faq-answer-${index}`;

                return (
                  <div
                    key={question}
                    className={`border-b border-white/10 transition-colors duration-300 ease-in-out last:border-b-0 motion-reduce:transition-none ${
                      expanded ? "bg-surface-800/30" : ""
                    }`}
                    onPointerEnter={(event) => {
                      if (event.pointerType !== "touch") {
                        setHoveredFaqIndex(index);
                        setDismissedFaqIndex(null);
                      }
                    }}
                    onFocusCapture={() => {
                      setHoveredFaqIndex(index);
                      setDismissedFaqIndex(null);
                    }}
                    onBlurCapture={(event) => {
                      if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                        setHoveredFaqIndex(null);
                      }
                    }}
                  >
                    <button
                      type="button"
                      aria-expanded={expanded}
                      aria-controls={answerId}
                      onClick={() => {
                        if (selectedFaqIndex === index) {
                          setSelectedFaqIndex(null);
                          setDismissedFaqIndex(index);
                        } else {
                          setSelectedFaqIndex(index);
                          setDismissedFaqIndex(null);
                        }
                      }}
                      className={`flex w-full items-center justify-between gap-6 py-5 text-left text-[14px] font-semibold transition-colors duration-300 ease-in-out focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f7f7f5] motion-reduce:transition-none ${
                        expanded ? "text-white" : "text-[#e1e4e8] hover:text-white"
                      }`}
                    >
                      <span>{question}</span>
                      <ChevronDown
                        aria-hidden="true"
                        className={`h-4 w-4 shrink-0 transition-transform duration-300 ease-in-out motion-reduce:transition-none ${
                          expanded ? "rotate-180 text-white" : "text-[#b6c0ce]"
                        }`}
                      />
                    </button>
                    <div
                      id={answerId}
                      aria-hidden={!expanded}
                      className={`grid transition-[grid-template-rows] duration-300 ease-in-out motion-reduce:transition-none ${
                        expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                      }`}
                    >
                      <div className="min-h-0 overflow-hidden">
                        <p
                          className={`max-w-3xl bg-surface-800/40 px-4 pb-4 pr-8 pt-1 text-[12px] leading-6 text-[#d5dbe5] transition-opacity duration-300 ease-in-out motion-reduce:transition-none ${
                            expanded ? "opacity-100" : "opacity-0"
                          }`}
                        >
                          {answer}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="bg-[#17233b] text-white">
          <div className="mx-auto flex max-w-7xl flex-col gap-8 px-5 py-14 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:px-10 lg:py-16">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#f3a6aa]">
                Start with the community
              </p>
              <h2 className="mt-3 max-w-2xl text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
                Your next skill could come from someone you already have something to teach.
              </h2>
              <p className="mt-3 max-w-xl text-[13px] leading-6 text-[#d5dbe5]">
                Create your profile, choose what you can teach and what you want to learn, then discover people with complementary skills.
              </p>
            </div>
            <Link
              href={user ? "/discover" : "/register"}
              className="inline-flex shrink-0 items-center gap-2 self-start rounded-xl bg-[#d31d24] px-5 py-3 text-[13px] font-bold text-white transition-colors hover:bg-[#b71920] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#17233b]"
            >
              {user ? "Find learning partners" : "Create your profile"}{" "}
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}
