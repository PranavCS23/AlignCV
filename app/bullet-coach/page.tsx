"use client";
import Link from "next/link";
import { useEffect,useState } from "react";
import BulletCoach from "@/components/bullet-coach";
import { readAnalysisSession } from "@/lib/analysis-session";
export default function BulletCoachPage(){const [session,setSession]=useState<ReturnType<typeof readAnalysisSession>>(null);useEffect(()=>{setSession(readAnalysisSession());},[]);return <main className="report-shell"><header className="workspace-header"><Link className="wordmark" href="/">Align<span>CV</span></Link><nav><Link href="/results">Review report</Link><Link href="/career-vault">Career Vault</Link></nav></header><div className="feature-page"><p className="eyebrow">Bullet Coach</p><h1>Improve one sentence at a time.</h1><p className="feature-lede">Choose a line, explain what you want to improve, and review a draft with its rationale and supporting evidence.</p>{session?<BulletCoach resume={session.resume} jd={session.jd}/>:<div className="empty-suggestions"><h2>Start with a resume review.</h2><p>Your resume text is available to Bullet Coach during the current browser session.</p><Link href="/">Start a review</Link></div>}</div></main>}
