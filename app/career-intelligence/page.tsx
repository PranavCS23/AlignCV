"use client";
import Link from "next/link";
import { useEffect,useState } from "react";
import ResumeIntelligence from "@/components/resume-intelligence";
import { readAnalysisSession } from "@/lib/analysis-session";
export default function CareerIntelligencePage(){const [resume,setResume]=useState("");useEffect(()=>{setResume(readAnalysisSession()?.resume??"");},[]);return <main className="report-shell"><header className="workspace-header"><Link className="wordmark" href="/">Align<span>CV</span></Link><nav><Link href="/career-vault">Career Vault</Link><Link href="/">New review</Link></nav></header><div className="feature-page"><p className="eyebrow">Career intelligence</p><h1>Look more closely at your resume.</h1><p className="feature-lede">A set of text-based observations to help you review clarity and structure. These checks are not an ATS score or a hiring prediction.</p>{resume?<ResumeIntelligence resume={resume}/>:<div className="empty-suggestions"><h2>No resume is loaded in this tab.</h2><p>Run a review first, then return here to inspect your resume.</p><Link href="/">Start a review</Link></div>}</div></main>}
