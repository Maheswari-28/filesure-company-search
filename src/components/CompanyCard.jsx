import {useState} from 'react';
const dateFormat = new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const capitalFormat = new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0});
export default function CompanyCard({match,suggestion=false}) {
  const {company:c}=match;
  const [copyState,setCopyState]=useState('');
  async function copyCIN() {
    try { await navigator.clipboard.writeText(c.company_number); setCopyState('Copied'); }
    catch { setCopyState('Select the CIN to copy manually'); }
  }
  const aliasMatch=match.source==='former'||match.reasons?.some(r=>r.source==='former');
  return <article className={`company-card ${suggestion?'suggestion-card':''}`}>
    <div className="card-top"><div className="card-name"><h3>{c.name}</h3>{match.kind&&<span className={`match-reason ${suggestion?'unconfirmed':''}`}>{suggestion?'Possible match · ':''}{match.kind}</span>}</div><span className={`status ${c.status.toLowerCase().replace(/\s+/g,'-')}`}>{c.status}</span></div>
    <div className="cin-line"><div><span className="field-label">Company Identification Number</span><code>{c.company_number}</code></div><button type="button" className="copy-button" onClick={copyCIN} aria-label={`Copy CIN ${c.company_number}`}>{copyState==='Copied'?'Copied':'Copy CIN'}</button></div>
    {copyState&&<span className="copy-feedback" role="status">{copyState}</span>}
    {c.old_name&&<div className={`former-name ${aliasMatch?'alias-match':''}`}><span className="field-label">{aliasMatch?'Matched former name':'Formerly known as'}</span><span>{c.old_name}</span></div>}
    <dl className="company-details"><div><dt>Registered state</dt><dd>{c.state}</dd></div><div><dt>Incorporated</dt><dd>{dateFormat.format(new Date(c.incorporated+'T00:00:00Z'))}</dd></div><div><dt>Paid-up capital</dt><dd>{capitalFormat.format(c.paid_up_capital_inr)}</dd></div></dl>
  </article>;
}
