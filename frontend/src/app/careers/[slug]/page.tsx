import React from "react";
import type { Metadata } from "next";
import { fetchCmsCareerServer } from "../../../lib/cmsServer";
import { CareerApplicationClient } from "../../../features/cms/CareerApplicationClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const career = await fetchCmsCareerServer(slug);
  return {
    title: career ? `${career.title} | SkillBarter Careers` : "Career Role | SkillBarter",
    description: career?.summary || "Apply for an open role or internship at SkillBarter.",
  };
}

export default async function CareerDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const career = await fetchCmsCareerServer(slug);
  return <CareerApplicationClient career={career} />;
}
