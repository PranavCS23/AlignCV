"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { readAnalysisSession, saveAnalysisSession, type AnalysisSession } from "@/lib/analysis-session";
import { createResumeDocx, createResumePdf } from "@/lib/resume-export";
import { parseResumeForLayout } from "@/lib/resume-format";

type ExportKind = "pdf" | "docx" | "";

export default function EditingWorkspace() {
  const [session,setSession]=useState<AnalysisSession|null>(null);
  const [ready,setReady]=useState(false);
  const [exporting,setExporting]=useState<ExportKind>("");
  const [exportError,setExportError]=useState("");
  const [editingId,setEditingId]=useState<string|null>(null);
  const [draft,setDraft]=useState("");
  useEffect(()=>{setSession(readAnalysisSession());setReady(true);},[]);
  const acceptedText=useMemo(()=>{
    if(!session)return "";
    let text=session.resume;
    for(const suggestion of session.result.suggestions){if(session.decisions[suggestion.id]===true)text=text.replace(suggestion.original,suggestion.revised);}
    return text;
  },[session]);
  function updateDecision(id:string,value:boolean){if(!session)return;const next={...session,decisions:{...session.decisions,[id]:value}};saveAnalysisSession(next);setSession(next);}
  function undo(id:string){if(!session)return;const decisions={...session.decisions};delete decisions[id];const next={...session,decisions};saveAnalysisSession(next);setSession(next);}
  function saveDraft(id:string){if(!session)return;const suggestions=session.result.suggestions.map(item=>item.id===id?{...item,revised:draft}:item);const next={...session,result:{...session.result,suggestions}};saveAnalysisSession(next);setSession(next);setEditingId(null);setDraft("");}
  async function exportFile(kind: Exclude<ExportKind,"">) {
    if (!session) return;
    setExportError("");
    setExporting(kind);
    try {
      if (kind === "pdf") await createResumePdf(acceptedText);
      else await createResumeDocx(acceptedText);
    } catch (error) {
      setExportError(error instanceof Error ? error.message : `${kind.toUpperCase()} export failed. Your review is still available; try again.`);
    } finally {
      setExporting("");
    }
  }

  if(!ready)return <main className="report-shell"><p className="muted">Opening the editing workspace…</p></main>;
  if(!session)return <main className="report-shell"><header className="workspace-header"><Link className="wordmark" href="/">Align<span>CV</span></Link></header><section className="empty-report"><h1>No active review to edit.</h1><p>Start a resume review first. Your report and editing decisions are kept in this browser tab.</p><Link className="primary-action inline-action" href="/">Start a review <span>↗</span></Link></section></main>;
  const formattedPreview = parseResumeForLayout(acceptedText);
  const suggestions=session.result.suggestions;const reviewed=suggestions.filter(s=>session.decisions[s.id]!==undefined);const pending=suggestions.filter(s=>session.decisions[s.id]===undefined);const accepted=suggestions.filter(s=>session.decisions[s.id]===true);
  return <main className="report-shell"><header className="workspace-header"><Link className="wordmark" href="/">Align<span>CV</span></Link><nav><Link href="/results">Back to report</Link><Link href="/career-vault">Career Vault</Link></nav><span className="save-indicator"><i/> Changes kept in this tab</span></header><div className="editor-content"><div className="editor-heading"><div><p className="eyebrow">Resume editing workspace</p><h1>Decide what belongs in your resume.</h1><p>Each suggestion is a draft. Review the wording and supporting evidence before accepting it.</p></div><div className="editor-progress"><strong>{reviewed.length}/{suggestions.length}</strong><span>reviewed</span></div></div>
    {exportError&&<p className="form-error" role="alert">{exportError}</p>}
    <div className="suggestion-toolbar"><span>{pending.length} to review</span><span>{accepted.length} accepted · {reviewed.length-accepted.length} rejected</span></div>
    {suggestions.length===0?<div className="empty-suggestions"><h2>No wording changes were suggested.</h2><p>Your current resume may already communicate the points the analysis reviewed. You can still preview and export it below.</p></div>:<div className="editor-list">{suggestions.map((item,index)=>{const decision=session.decisions[item.id];return <article className="editor-suggestion" key={item.id}><div className="suggestion-heading"><span>Suggestion {String(index+1).padStart(2,"0")}</span><span className={decision===true?"decision accepted":decision===false?"decision rejected":"decision pending"}>{decision===true?"Accepted":decision===false?"Rejected":"Needs review"}</span></div><h2>{item.section}</h2><div className="comparison-grid"><div><label>Original wording</label><p>{item.original||"No original sentence — proposed addition"}</p></div><div><label>Proposed wording</label>{editingId===item.id?<textarea value={draft} onChange={e=>setDraft(e.target.value)} rows={4}/>:<p>{item.revised}</p>}</div></div><div className="suggestion-reason"><strong>Why this change</strong><p>{item.reason}</p><strong>Evidence used</strong><p>{item.evidence}</p></div><div className="suggestion-actions">{editingId===item.id?<><button className="text-action edit-wording-action" onClick={()=>{setEditingId(null);setDraft("");}}>Cancel edit</button><button className="primary-small" onClick={()=>saveDraft(item.id)} disabled={!draft.trim()}>Save wording</button></>:<><button className="text-action edit-wording-action" onClick={()=>{setEditingId(item.id);setDraft(item.revised);}}><span aria-hidden="true">✎</span> Edit wording</button>{decision!==undefined&&<button className="text-action undo-decision-action" onClick={()=>undo(item.id)}><span aria-hidden="true">↶</span> Undo decision</button>}<button className="secondary-small" onClick={()=>updateDecision(item.id,false)}>Reject</button><button className="primary-small" onClick={()=>updateDecision(item.id,true)}>Accept</button></>}</div></article>;})}</div>}
    <section className="final-resume"><div className="final-resume-heading"><div><p className="eyebrow">Your current draft</p><h2>Resume preview</h2><p>Only accepted suggestions are applied here. Your original text remains unchanged.</p></div><span>{accepted.length} accepted</span></div><div className="resume-paper-preview">{formattedPreview.map((line,index)=><div className={`resume-preview-line ${line.kind}`} key={`${line.kind}-${index}`}>{line.kind === "role" ? <><strong>{line.text}</strong>{line.date && <span>{line.date}</span>}</> : line.kind === "bullet" ? <><span className="resume-preview-bullet">•</span><span>{line.text}</span></> : <span>{line.text}</span>}</div>)}</div><div className="export-row"><button className="primary-action" onClick={()=>exportFile("pdf")} disabled={!!exporting}>{exporting==="pdf"?"Preparing PDF…":"Export PDF"}</button><button className="secondary-action" onClick={()=>exportFile("docx")} disabled={!!exporting}>{exporting==="docx"?"Preparing DOCX…":"Export DOCX"}</button></div><p className="muted">PDF and DOCX layout can vary across viewers. Open the exported file and check pagination before sending it.</p></section>
  </div></main>;
}
