import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import {
  Activity, ArrowDownRight, ArrowUpRight, BookOpen, CalendarDays, Check, CheckCircle2,
  ChevronRight, Circle, Clock3, Cloud, CloudOff, Code2, Download, Dumbbell, Flame,
  Heart, Home, LogIn, LogOut, Menu, Moon, Plus, RefreshCw, Save, Settings, Shield,
  Sparkles, Target, TrendingUp, Wallet, X, Zap, BarChart3, BookMarked, Bike, Trash2
} from 'lucide-react';
import './style.css';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = SUPABASE_URL && SUPABASE_KEY ? createClient(SUPABASE_URL, SUPABASE_KEY) : null;
const STORE = 'growth-os-data-v1';
const today = () => new Date().toLocaleDateString('en-CA');
const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const seedTasks = [
  { id: 'body1', title: 'Complete home workout', detail: 'Push-ups and bodyweight exercises', category: 'Body', minutes: 25, done: false, recurring: true, priority: 'High' },
  { id: 'body2', title: 'Eat for healthy weight gain', detail: 'Eat your planned meals and snacks', category: 'Body', minutes: 10, done: false, recurring: true, priority: 'High' },
  { id: 'mind1', title: 'Code with focus', detail: 'Python, SQL or a portfolio project', category: 'Mind', minutes: 45, done: false, recurring: true, priority: 'High' },
  { id: 'mind2', title: 'Read for 15 minutes', detail: 'Stoicism or mental models', category: 'Mind', minutes: 15, done: false, recurring: true, priority: 'Medium' },
  { id: 'money1', title: 'Take one income action', detail: 'Work, apply for a role or follow up', category: 'Money', minutes: 30, done: false, recurring: true, priority: 'High' },
  { id: 'creative1', title: 'Practice a creative skill', detail: 'VirtualDJ or another creative project', category: 'Skills', minutes: 15, done: false, recurring: true, priority: 'Low' },
  { id: 'spirit1', title: 'Read scripture and reflect', detail: 'A chapter and one lesson to carry forward', category: 'Spirit', minutes: 10, done: false, recurring: true, priority: 'Medium' },
  { id: 'review1', title: 'Journal and plan tomorrow', detail: 'What went well? What needs to change?', category: 'Discipline', minutes: 5, done: false, recurring: true, priority: 'Medium' },
];
const initialData = () => ({ version: 1, date: today(), tasks: seedTasks, history: {}, weight: [], income: [], expenses: [], trades: [], learning: [], journal: {}, goals: { savingsTarget: 10000, weightTarget: 60, transformationEnd: '2026-12-31' }, settings: { currency: 'KES' } });
const safeData = (d) => ({ ...initialData(), ...(d || {}), tasks: Array.isArray(d?.tasks) ? d.tasks : seedTasks, history: d?.history || {}, weight: d?.weight || [], income: d?.income || [], expenses: d?.expenses || [], trades: d?.trades || [], learning: d?.learning || [], journal: d?.journal || {}, goals: { ...initialData().goals, ...(d?.goals || {}) }, settings: { currency: 'KES', ...(d?.settings || {}) } });
const money = (n, currency = 'KES') => new Intl.NumberFormat('en-KE', { style: 'currency', currency, maximumFractionDigits: 0 }).format(Number(n) || 0);
const dateLabel = (date = new Date()) => date.toLocaleDateString('en-KE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const sections = [
  { id: 'today', label: 'Command centre', icon: Home }, { id: 'progress', label: 'Progress', icon: BarChart3 },
  { id: 'body', label: 'Body & habits', icon: Dumbbell }, { id: 'money', label: 'Money', icon: Wallet },
  { id: 'trading', label: 'Trading journal', icon: TrendingUp }, { id: 'journal', label: 'Reflection', icon: BookOpen },
  { id: 'settings', label: 'Settings', icon: Settings },
];
const categories = ['Body', 'Mind', 'Money', 'Skills', 'Spirit', 'Discipline', 'Other'];

function App() {
  const [data, setData] = useState(() => {
    try { return safeData(JSON.parse(localStorage.getItem(STORE))); } catch { return initialData(); }
  });
  const [active, setActive] = useState('today');
  const [newTask, setNewTask] = useState({ title: '', detail: '', category: 'Mind', minutes: 25, priority: 'Medium' });
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [notice, setNotice] = useState('');
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authMode, setAuthMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [syncState, setSyncState] = useState(supabase ? 'Connecting' : 'Local mode');
  const [cloudReady, setCloudReady] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [form, setForm] = useState({});
  const [selectedDate, setSelectedDate] = useState(today());

  useEffect(() => { localStorage.setItem(STORE, JSON.stringify(data)); }, [data]);
  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!alive) return;
      setUser(session?.user || null);
      if (session?.user) await loadCloud(session.user.id);
      else { setSyncState('Not signed in'); setCloudReady(false); }
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);
      if (session?.user) { setCloudReady(false); setTimeout(() => loadCloud(session.user.id), 0); }
      else { setCloudReady(false); setSyncState('Not signed in'); }
    });
    return () => { alive = false; subscription.unsubscribe(); };
  }, []);

  async function loadCloud(userId) {
    if (!supabase) return;
    setCloudReady(false);
    setSyncState('Syncing');
    const { data: row, error } = await supabase.from('user_data').select('payload').eq('user_id', userId).maybeSingle();
    if (error) { setSyncState('Sync setup needed'); setNotice('Cloud storage needs its SQL setup. Your local data is still available.'); return; }
    if (row?.payload) setData(safeData(row.payload));
    else {
      const local = safeData(JSON.parse(localStorage.getItem(STORE) || 'null'));
      const { error: saveError } = await supabase.from('user_data').upsert({ user_id: userId, payload: local, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
      if (saveError) { setSyncState('Sync setup needed'); return; }
      setData(local);
    }
    setSyncState('Cloud synced');
    setCloudReady(true);
  }
  useEffect(() => {
    if (!supabase || !user || !cloudReady) return;
    const timer = setTimeout(async () => {
      setSyncState('Syncing');
      const { error } = await supabase.from('user_data').upsert({ user_id: user.id, payload: data, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
      setSyncState(error ? 'Sync error' : 'Cloud synced');
      if (error) setNotice('Could not sync just now. Your local copy is saved on this device.');
    }, 900);
    return () => clearTimeout(timer);
  }, [data, user, cloudReady]);
  useEffect(() => { if (!notice) return; const t = setTimeout(() => setNotice(''), 4200); return () => clearTimeout(t); }, [notice]);

  const todayTasks = data.date === today() ? data.tasks : data.tasks.map(t => ({ ...t, done: false }));
  const completed = todayTasks.filter(t => t.done).length;
  const percent = todayTasks.length ? Math.round(completed / todayTasks.length * 100) : 0;
  const totalMinutes = todayTasks.filter(t => t.done).reduce((s, t) => s + (Number(t.minutes) || 0), 0);
  const currentMonth = today().slice(0, 7);
  const totalIncome = data.income.filter(x => x.date?.startsWith(currentMonth)).reduce((s, x) => s + Number(x.amount || 0), 0);
  const totalExpenses = data.expenses.filter(x => x.date?.startsWith(currentMonth)).reduce((s, x) => s + Number(x.amount || 0), 0);
  const savings = data.income.reduce((s, x) => s + Number(x.amount || 0), 0) - data.expenses.reduce((s, x) => s + Number(x.amount || 0), 0);
  const streak = useMemo(() => {
    let count = 0; const h = { ...data.history };
    if (percent === 100) h[today()] = 100;
    let d = new Date();
    while (count < 366) { const key = d.toLocaleDateString('en-CA'); if ((key === today() ? percent : Number(h[key] || 0)) < 70) break; count++; d.setDate(d.getDate() - 1); }
    return count;
  }, [data.history, percent]);

  function update(patch) { setData(prev => ({ ...prev, ...patch })); }
  function toggleTask(id) {
    const base = data.date === today() ? data.tasks : data.tasks.map(t => ({ ...t, done: false }));
    const tasks = base.map(t => t.id === id ? { ...t, done: !t.done } : t);
    const pct = tasks.length ? Math.round(tasks.filter(t => t.done).length / tasks.length * 100) : 0;
    setData(prev => ({ ...prev, date: today(), tasks, history: { ...prev.history, [today()]: pct } }));
  }
  function addTask(e) {
    e.preventDefault(); if (!newTask.title.trim()) return;
    const tasks = [...todayTasks, { ...newTask, id: uid(), minutes: Number(newTask.minutes) || 0, done: false, recurring: false }];
    setData(prev => ({ ...prev, date: today(), tasks })); setNewTask({ title: '', detail: '', category: 'Mind', minutes: 25, priority: 'Medium' }); setShowTaskForm(false); setNotice('Mission added. Let’s get it.');
  }
  function deleteTask(id) { update({ tasks: todayTasks.filter(t => t.id !== id) }); }
  async function submitAuth(e) {
    e.preventDefault(); if (!supabase) return;
    setAuthLoading(true);
    const result = authMode === 'signup' ? await supabase.auth.signUp({ email, password }) : await supabase.auth.signInWithPassword({ email, password });
    setAuthLoading(false);
    if (result.error) setNotice(result.error.message);
    else if (authMode === 'signup' && !result.data.session) setNotice('Account created. Check your email to confirm, then sign in.');
    else { setUser(result.data.user); setNotice('Authentication successful.'); }
  }
  async function signOut() { if (supabase) await supabase.auth.signOut(); setUser(null); setSyncState('Not signed in'); }
  function exportData() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `growth-os-backup-${today()}.json`; a.click(); URL.revokeObjectURL(url);
  }
  function exportCsv() {
    const rows = [['date','title','category','minutes','completed'], ...Object.entries(data.history).map(([date, pct]) => [date, 'Daily completion', 'All', '', `${pct}%`]), ...data.tasks.map(t => [today(), t.title, t.category, t.minutes, t.done ? 'yes' : 'no'])];
    const csv = rows.map(r => r.map(v => `"${String(v ?? '').replaceAll('"','""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `growth-os-${today()}.csv`; a.click(); URL.revokeObjectURL(url);
  }
  function addRecord(key, item) { update({ [key]: [...data[key], { ...item, id: uid(), date: item.date || today() }] }); setForm({}); setNotice('Saved. Small steps compound.'); }
  function deleteRecord(key, id) { update({ [key]: data[key].filter(r => r.id !== id) }); }
  const page = sections.find(s => s.id === active);

  return <div className="app-shell">
    <aside className={`sidebar ${mobileMenu ? 'open' : ''}`}>
      <div className="brand"><div className="brand-mark"><Shield size={23} strokeWidth={2.2}/></div><div><div className="brand-title">GROWTH<span>OS</span></div><div className="brand-sub">PERSONAL COMMAND CENTRE</div></div><button className="icon-button close-menu" onClick={() => setMobileMenu(false)} aria-label="Close menu"><X size={19}/></button></div>
      <div className="sidebar-label">YOUR WORKSPACE</div>
      <nav>{sections.map(item => { const Icon = item.icon; return <button key={item.id} className={`nav-item ${active === item.id ? 'active' : ''}`} onClick={() => { setActive(item.id); setMobileMenu(false); }}><Icon size={18}/><span>{item.label}</span>{active === item.id && <ChevronRight className="nav-arrow" size={15}/>}</button>; })}</nav>
      <div className="sidebar-bottom"><div className="quote-mark">“</div><p>Build quietly.<br/>Let the results speak.</p><div className="quote-line"/><span>YOUR NEXT CHAPTER</span></div>
      <div className="sidebar-foot"><span className={`status-dot ${syncState === 'Cloud synced' ? 'green' : ''}`}/><span>{syncState}</span></div>
    </aside>
    {mobileMenu && <button className="scrim" onClick={() => setMobileMenu(false)} aria-label="Close navigation"/>}
    <main className="main-area">
      <header className="topbar"><button className="icon-button menu-button" onClick={() => setMobileMenu(true)} aria-label="Open menu"><Menu size={21}/></button><div className="breadcrumb">WORKSPACE <ChevronRight size={13}/><strong>{page?.label || 'Command centre'}</strong></div><div className="top-actions"><span className="date-chip"><CalendarDays size={15}/>{new Date().toLocaleDateString('en-KE',{day:'numeric',month:'short',year:undefined})}</span><div className="avatar">K</div></div></header>
      <div className="content-wrap">
        {active === 'today' && <>
          <section className="hero"><div className="hero-grid"/><div className="hero-copy"><div className="eyebrow"><span className="eyebrow-dot"/> YOUR DAILY BRIEFING</div><h1>Play the long game<span>.</span></h1><p className="hero-date">{dateLabel()}</p><p className="hero-description">You don't need a perfect day. You need a day that moves you forward.</p><div className="hero-actions"><button className="btn btn-primary" onClick={() => document.getElementById('missions')?.scrollIntoView({ behavior: 'smooth' })}>View today's missions <ChevronRight size={16}/></button><span className="hero-micro"><Shield size={14}/> ONE DAY AT A TIME</span></div></div><div className="hero-emblem"><div className="emblem-ring"><Shield size={66} strokeWidth={1.15}/><span>G</span></div><div className="emblem-caption">DISCIPLINE / DIRECTION / GROWTH</div></div><div className="hero-bottom-line"/></section>
          <div className="stats-grid"><Stat label="DAILY COMPLETION" value={`${percent}%`} note={`${completed} of ${todayTasks.length} missions complete`} icon={Target} tone="green" progress={percent}/><Stat label="CURRENT STREAK" value={`${streak} day${streak === 1 ? '' : 's'}`} note="Days at 70% or above" icon={Flame} tone="orange"/><Stat label="FOCUSED TIME" value={`${Math.floor(totalMinutes/60)}h ${totalMinutes%60}m`} note="Time in completed tasks" icon={Clock3}/><Stat label="MONTHLY NET" value={money(totalIncome-totalExpenses)} note="Income minus expenses" icon={Wallet} tone="green"/></div>
          <div className="section-heading" id="missions"><div><div className="eyebrow">THE DAILY STANDARD</div><h2>Today's missions</h2><p>Show up for the person you're becoming.</p></div><button className="btn btn-secondary" onClick={() => setShowTaskForm(v => !v)}>{showTaskForm ? <X size={16}/> : <Plus size={16}/>} Add mission</button></div>
          {showTaskForm && <form className="panel task-form" onSubmit={addTask}><div className="form-grid"><label className="field wide">Mission title<input required value={newTask.title} onChange={e => setNewTask({...newTask,title:e.target.value})} placeholder="e.g. Finish one SQL exercise"/></label><label className="field wide">Details (optional)<input value={newTask.detail} onChange={e => setNewTask({...newTask,detail:e.target.value})} placeholder="What does done look like?"/></label><label className="field">Category<select value={newTask.category} onChange={e => setNewTask({...newTask,category:e.target.value})}>{categories.map(c=><option key={c}>{c}</option>)}</select></label><label className="field">Minutes<input type="number" min="0" max="1440" value={newTask.minutes} onChange={e => setNewTask({...newTask,minutes:e.target.value})}/></label><label className="field">Priority<select value={newTask.priority} onChange={e => setNewTask({...newTask,priority:e.target.value})}><option>High</option><option>Medium</option><option>Low</option></select></label></div><button className="btn btn-primary" type="submit"><Plus size={16}/> Add to today's list</button></form>}
          <div className="mission-layout"><div className="panel mission-panel"><div className="panel-top"><div><h3>Mission checklist</h3><p>Every check is a vote for your future self.</p></div><span className="counter-pill">{completed}/{todayTasks.length}</span></div><div className="progress-track"><div className="progress-fill" style={{width:`${percent}%`}}/></div><div className="task-list">{todayTasks.length === 0 ? <Empty title="A clean slate" text="Add a mission to get your day moving."/> : todayTasks.map(task => <div className={`task-row ${task.done ? 'task-done' : ''}`} key={task.id}><button className={`task-check ${task.done ? 'checked' : ''}`} onClick={() => toggleTask(task.id)} aria-label={task.done ? 'Mark incomplete' : 'Complete task'}>{task.done && <Check size={16}/>}</button><div className="task-content"><div className="task-title-line"><span className="task-title">{task.title}</span>{task.priority === 'High' && <span className="priority">PRIORITY</span>}</div>{task.detail && <p>{task.detail}</p>}<div className="task-meta"><span className={`category-tag cat-${task.category.toLowerCase()}`}>{task.category}</span><span><Clock3 size={12}/>{task.minutes} min</span></div></div><button className="delete-task" onClick={() => deleteTask(task.id)} aria-label="Delete mission"><Trash2 size={15}/></button></div>)}</div><div className="panel-foot"><span><Zap size={14}/> {totalMinutes} minutes invested today</span><span>{percent === 100 ? 'All missions complete — excellent work.' : `${100-percent}% left to close out the day`}</span></div></div>
            <div className="right-stack"><div className="panel focus-panel"><div className="panel-kicker"><Sparkles size={15}/> FOCUS METER</div><div className="ring-wrap"><svg viewBox="0 0 140 140" className="ring-chart"><circle cx="70" cy="70" r="56" className="ring-bg"/><circle cx="70" cy="70" r="56" className="ring-progress" style={{strokeDasharray:`${(percent/100)*351.86} 351.86`}}/></svg><div className="ring-label"><strong>{percent}%</strong><span>COMPLETE</span></div></div><p>{percent >= 70 ? 'You are building momentum. Finish strong.' : 'Start with one small win. Momentum follows.'}</p><div className="focus-foot"><span>DAILY TARGET</span><strong>70%+</strong></div></div><div className="panel intention-panel"><div className="panel-kicker"><Moon size={15}/> TODAY'S INTENTION</div><p>“The obstacle is the way.”</p><span>Focus on what you can control: your next action.</span><div className="intention-source">STOIC REMINDER <Shield size={13}/></div></div></div></div>
          <div className="bottom-grid"><div className="panel bottom-card"><div className="mini-icon green-bg"><Code2 size={18}/></div><div><h3>Invest in your future</h3><p>One coding session today is one more brick in your data science career.</p><button className="text-link" onClick={() => setActive('progress')}>Review learning progress <ChevronRight size={14}/></button></div></div><div className="panel bottom-card"><div className="mini-icon purple-bg"><BookMarked size={18}/></div><div><h3>Close the day intentionally</h3><p>Reflect on the wins, lessons and the one thing to improve tomorrow.</p><button className="text-link" onClick={() => setActive('journal')}>Open daily reflection <ChevronRight size={14}/></button></div></div></div>
        </>}
        {active === 'progress' && <ProgressPage data={data} setActive={setActive} />}
        {active === 'body' && <BodyPage data={data} form={form} setForm={setForm} addRecord={addRecord} deleteRecord={deleteRecord} update={update} />}
        {active === 'money' && <MoneyPage data={data} form={form} setForm={setForm} addRecord={addRecord} deleteRecord={deleteRecord} update={update} />}
        {active === 'trading' && <TradingPage data={data} form={form} setForm={setForm} addRecord={addRecord} deleteRecord={deleteRecord} />}
        {active === 'journal' && <JournalPage data={data} update={update} selectedDate={selectedDate} setSelectedDate={setSelectedDate} />}
        {active === 'settings' && <SettingsPage data={data} update={update} exportData={exportData} exportCsv={exportCsv} supabase={supabase} user={user} signOut={signOut} authMode={authMode} setAuthMode={setAuthMode} email={email} setEmail={setEmail} password={password} setPassword={setPassword} submitAuth={submitAuth} authLoading={authLoading} syncState={syncState} setNotice={setNotice} />}
        <footer className="page-footer"><span>GROWTH OS <span className="footer-dot">•</span> VERSION 1.0</span><span>BUILD QUIETLY. GROW DAILY. <Shield size={13}/></span></footer>
      </div>
    </main>
    {notice && <div className="toast"><CheckCircle2 size={17}/><span>{notice}</span><button onClick={() => setNotice('')}><X size={15}/></button></div>}
  </div>;
}

function Stat({label,value,note,icon:Icon,tone='',progress}) { return <div className="stat-card"><div className="stat-top"><span>{label}</span><div className={`stat-icon ${tone}`}><Icon size={17}/></div></div><div className="stat-value">{value}</div><div className="stat-note">{note}</div>{progress !== undefined && <div className="mini-track"><div style={{width:`${progress}%`}}/></div>}</div>; }
function PageHeader({eyebrow,title,description,icon:Icon=Activity,action}) { return <div className="page-header"><div><div className="eyebrow"><span className="eyebrow-dot"/>{eyebrow}</div><h1>{title}</h1><p>{description}</p></div><div className="page-head-right">{action}<div className="page-head-icon"><Icon size={25}/></div></div></div>; }
function Empty({title,text}) { return <div className="empty-state"><Circle size={25}/><strong>{title}</strong><span>{text}</span></div>; }
function ProgressPage({data,setActive}) {
  const days = Array.from({length:14},(_,i)=>{const d=new Date();d.setDate(d.getDate()-(13-i));const key=d.toLocaleDateString('en-CA');return {key,label:d.toLocaleDateString('en-KE',{weekday:'short'}),value:Number(data.history[key]||0)};});
  const doneDays=Object.values(data.history).filter(v=>v>=70).length;
  const taskCategories=categories.map(c=>({name:c,count:data.tasks.filter(t=>t.category===c&&t.done).length,total:data.tasks.filter(t=>t.category===c).length})).filter(x=>x.total);
  const max=Math.max(100,...days.map(d=>d.value));
  return <><PageHeader eyebrow="THE BIG PICTURE" title="Progress, not perfection." description="Look at the trend, learn from the dips, and keep moving." icon={BarChart3}/><div className="stats-grid"><Stat label="DAYS AT 70%+" value={doneDays} note="Recorded successful days" icon={CheckCircle2} tone="green"/><Stat label="TASKS IN ROTATION" value={data.tasks.length} note="Your current daily checklist" icon={Target}/><Stat label="WEIGHT ENTRIES" value={data.weight.length} note="Check in consistently, not obsessively" icon={Activity}/><Stat label="LEARNING SESSIONS" value={data.learning.length} note="Sessions logged in total" icon={Code2} tone="green"/></div><div className="two-col"><div className="panel chart-panel"><div className="panel-top"><div><h3>Last 14 days</h3><p>Daily completion percentage</p></div><span className="legend-dot">● <small>Completion</small></span></div><div className="bar-chart">{days.map(d=><div className="bar-item" key={d.key}><div className="bar-column"><div className={`bar ${d.value>=70?'bar-good':''}`} style={{height:`${Math.max(3,d.value/max*100)}%`}} title={`${d.value}%`}/></div><span>{d.label}</span></div>)}</div><div className="chart-caption"><span>Consistency beats intensity.</span><span>Target: 70%+</span></div></div><div className="panel category-panel"><div className="panel-top"><div><h3>Today's balance</h3><p>Completed missions by category</p></div></div>{taskCategories.length ? taskCategories.map(c=><div className="category-progress" key={c.name}><div><span>{c.name}</span><span>{c.count}/{c.total}</span></div><div className="progress-track"><div className="progress-fill" style={{width:`${c.total?c.count/c.total*100:0}%`}}/></div></div>) : <Empty title="No categories yet" text="Add tasks to see your breakdown."/>}<button className="btn btn-secondary full-btn" onClick={()=>setActive('today')}>Go to daily missions <ChevronRight size={15}/></button></div></div><div className="panel insight-panel"><div className="mini-icon green-bg"><Sparkles size={18}/></div><div><h3>Your rule of thumb</h3><p>Use the data to adjust the system, not to judge yourself. If a task is repeatedly missed, make it smaller, move it to a better time, or remove it from the daily list.</p></div></div></>;
}
function BodyPage({data,form,setForm,addRecord,deleteRecord,update}) {
  const latest=[...data.weight].sort((a,b)=>b.date.localeCompare(a.date))[0]; const sorted=[...data.weight].sort((a,b)=>a.date.localeCompare(b.date));
  return <><PageHeader eyebrow="BODY / ENERGY" title="Build a stronger baseline." description="Track trends and habits. Health is built with consistency, food, rest and movement." icon={Dumbbell}/><div className="stats-grid"><Stat label="LATEST WEIGHT" value={latest?`${latest.kg} kg`:'—'} note={latest?`Recorded ${latest.date}`:'Add your first check-in'} icon={Activity} tone="green"/><Stat label="WEIGHT GOAL" value={`${data.goals.weightTarget} kg`} note="Editable in settings" icon={Target}/><Stat label="WORKOUTS TODAY" value={data.tasks.filter(t=>t.category==='Body'&&t.done).length} note="Body-category missions complete" icon={Dumbbell}/><Stat label="CHECK-INS" value={data.weight.length} note="Total weight records" icon={CalendarDays}/></div><div className="two-col"><div className="panel"><div className="panel-top"><div><h3>Weight check-in</h3><p>Weigh under similar conditions when possible.</p></div></div><form className="stack-form" onSubmit={e=>{e.preventDefault();addRecord('weight',{kg:Number(form.kg),date:form.date||today(),note:form.weightNote||''});}}><label className="field">Weight (kg)<input required type="number" min="20" max="350" step="0.1" value={form.kg||''} onChange={e=>setForm({...form,kg:e.target.value})} placeholder="e.g. 55.4"/></label><label className="field">Date<input type="date" value={form.date||today()} onChange={e=>setForm({...form,date:e.target.value})}/></label><label className="field">Note (optional)<input value={form.weightNote||''} onChange={e=>setForm({...form,weightNote:e.target.value})} placeholder="Sleep, appetite, energy…"/></label><button className="btn btn-primary" type="submit"><Plus size={16}/> Save check-in</button></form></div><div className="panel"><div className="panel-top"><div><h3>Weight history</h3><p>Your records over time</p></div></div>{sorted.length? <div className="record-list">{[...sorted].reverse().map(r=><div className="record-row" key={r.id}><div className="record-icon"><Activity size={17}/></div><div className="record-main"><strong>{r.kg} kg</strong><span>{r.date}{r.note?` · ${r.note}`:''}</span></div><button className="delete-task" onClick={()=>deleteRecord('weight',r.id)} aria-label="Delete entry"><Trash2 size={15}/></button></div>)}</div>:<Empty title="Your baseline starts here" text="Add a weight check-in to begin tracking."/>}</div></div><div className="panel"><div className="panel-top"><div><h3>Movement checklist</h3><p>Use your daily missions to keep it realistic.</p></div></div><div className="habit-tips"><div><Dumbbell size={18}/><strong>Strength</strong><span>Bodyweight training with gradual progression.</span></div><div><Heart size={18}/><strong>Nutrition</strong><span>Regular meals, calorie-dense foods and enough protein.</span></div><div><Activity size={18}/><strong>Recovery</strong><span>Sleep, rest days and steady—not punishing—progress.</span></div></div></div></>;
}
function MoneyPage({data,form,setForm,addRecord,deleteRecord,update}) {
  const [kind,setKind]=useState('income'); const key=kind==='income'?'income':'expenses'; const records=[...data.income.map(x=>({...x,kind:'income'})),...data.expenses.map(x=>({...x,kind:'expenses'}))].sort((a,b)=>b.date.localeCompare(a.date));
  const income=data.income.reduce((s,x)=>s+Number(x.amount||0),0),expenses=data.expenses.reduce((s,x)=>s+Number(x.amount||0),0),currency=data.settings.currency||'KES';
  return <><PageHeader eyebrow="MONEY / INDEPENDENCE" title="Give every shilling a job." description="Track cash flow, build savings, and make decisions from real numbers." icon={Wallet}/><div className="stats-grid"><Stat label="TOTAL INCOME" value={money(income,currency)} note="All logged income" icon={ArrowDownRight} tone="green"/><Stat label="TOTAL EXPENSES" value={money(expenses,currency)} note="All logged expenses" icon={ArrowUpRight} tone="orange"/><Stat label="NET CASH FLOW" value={money(income-expenses,currency)} note="Income minus expenses" icon={TrendingUp} tone="green"/><Stat label="SAVINGS TARGET" value={money(data.goals.savingsTarget)} note="Edit in settings" icon={Target}/></div><div className="two-col"><div className="panel"><div className="panel-top"><div><h3>Log a transaction</h3><p>Keep it quick; update as money moves.</p></div></div><div className="segmented"><button className={kind==='income'?'selected':''} onClick={()=>setKind('income')}>Income</button><button className={kind==='expenses'?'selected':''} onClick={()=>setKind('expenses')}>Expense</button></div><form className="stack-form" onSubmit={e=>{e.preventDefault();addRecord(key,{amount:Number(form.amount),category:form.moneyCategory||'Other',description:form.description||'',date:form.date||today()});}}><label className="field">Amount (KES)<input required type="number" min="1" step="1" value={form.amount||''} onChange={e=>setForm({...form,amount:e.target.value})} placeholder="e.g. 500"/></label><label className="field">Category<input value={form.moneyCategory||''} onChange={e=>setForm({...form,moneyCategory:e.target.value})} placeholder={kind==='income'?'Work, sales, delivery…':'Food, fare, rent…'}/></label><label className="field">Description<input value={form.description||''} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Optional details"/></label><label className="field">Date<input type="date" value={form.date||today()} onChange={e=>setForm({...form,date:e.target.value})}/></label><button className="btn btn-primary" type="submit"><Plus size={16}/> Save {kind==='income'?'income':'expense'}</button></form></div><div className="panel"><div className="panel-top"><div><h3>Cash-flow snapshot</h3><p>All-time totals from your entries</p></div></div><div className="cashflow"><div><span>Income</span><strong className="positive">{money(income,currency)}</strong></div><div><span>Expenses</span><strong className="negative">{money(expenses,currency)}</strong></div><div className="cashflow-total"><span>Net balance</span><strong>{money(income-expenses,currency)}</strong></div></div><div className="note-box"><Shield size={17}/><span>This is a personal log, not a bank balance. Add transactions consistently and keep backups.</span></div></div></div><div className="panel"><div className="panel-top"><div><h3>Recent transactions</h3><p>Your financial activity log</p></div><span className="counter-pill">{records.length} entries</span></div>{records.length?<div className="record-list">{records.map(r=><div className="record-row" key={r.id}><div className={`record-icon ${r.kind==='income'?'income-icon':'expense-icon'}`}>{r.kind==='income'?<ArrowDownRight size={17}/>:<ArrowUpRight size={17}/>}</div><div className="record-main"><strong>{r.description||r.category||'Transaction'}</strong><span>{r.date} · {r.category}</span></div><strong className={r.kind==='income'?'positive':'negative'}>{r.kind==='income'?'+':'−'}{money(r.amount,currency)}</strong><button className="delete-task" onClick={()=>deleteRecord(r.kind,r.id)} aria-label="Delete transaction"><Trash2 size={15}/></button></div>)}</div>:<Empty title="No transactions yet" text="Log your first income or expense to start seeing your cash flow."/>}</div></>;
}
function TradingPage({data,form,setForm,addRecord,deleteRecord}) {
  const trades=[...data.trades].sort((a,b)=>b.date.localeCompare(a.date)); const closed=trades.filter(t=>t.status==='Closed'); const wins=closed.filter(t=>Number(t.pnl)>0).length; const pnl=closed.reduce((s,t)=>s+Number(t.pnl||0),0);
  return <><PageHeader eyebrow="TRADING / EXECUTION" title="Process over profit." description="Journal your setups and risk. A disciplined no-trade day can be a win." icon={TrendingUp}/><div className="stats-grid"><Stat label="CLOSED TRADES" value={closed.length} note="Logged closed positions" icon={BarChart3}/><Stat label="WIN RATE" value={closed.length?`${Math.round(wins/closed.length*100)}%`:'—'} note="Only from logged closed trades" icon={Target} tone="green"/><Stat label="REALIZED P/L" value={money(pnl,'USD')} note="Uses USD as a simple display format" icon={TrendingUp} tone={pnl>=0?'green':'orange'}/><Stat label="OPEN POSITIONS" value={trades.filter(t=>t.status==='Open').length} note="Journal only; not broker-connected" icon={Activity}/></div><div className="two-col"><div className="panel"><div className="panel-top"><div><h3>Log a trade</h3><p>Capture the plan, risk and lesson.</p></div></div><form className="stack-form" onSubmit={e=>{e.preventDefault();addRecord('trades',{symbol:form.symbol||'ETHUSD',direction:form.direction||'Long',setup:form.setup||'',entry:form.entry||'',exit:form.exit||'',risk:form.risk||'',pnl:Number(form.pnl||0),status:form.status||'Closed',lesson:form.lesson||'',date:form.date||today()});}}><div className="form-grid"><label className="field">Symbol<input value={form.symbol||''} onChange={e=>setForm({...form,symbol:e.target.value})} placeholder="ETHUSD / XAUUSD"/></label><label className="field">Direction<select value={form.direction||'Long'} onChange={e=>setForm({...form,direction:e.target.value})}><option>Long</option><option>Short</option></select></label><label className="field wide">Setup / reason<input value={form.setup||''} onChange={e=>setForm({...form,setup:e.target.value})} placeholder="Liquidity sweep, IFVG, confirmation…"/></label><label className="field">Entry<input value={form.entry||''} onChange={e=>setForm({...form,entry:e.target.value})} placeholder="Price"/></label><label className="field">Exit<input value={form.exit||''} onChange={e=>setForm({...form,exit:e.target.value})} placeholder="Price"/></label><label className="field">Risk (USD)<input type="number" min="0" step="0.01" value={form.risk||''} onChange={e=>setForm({...form,risk:e.target.value})} placeholder="0.50"/></label><label className="field">P/L (USD)<input type="number" step="0.01" value={form.pnl||''} onChange={e=>setForm({...form,pnl:e.target.value})} placeholder="-0.25 or 0.40"/></label><label className="field">Status<select value={form.status||'Closed'} onChange={e=>setForm({...form,status:e.target.value})}><option>Closed</option><option>Open</option></select></label><label className="field">Date<input type="date" value={form.date||today()} onChange={e=>setForm({...form,date:e.target.value})}/></label><label className="field wide">Lesson / execution notes<textarea rows="3" value={form.lesson||''} onChange={e=>setForm({...form,lesson:e.target.value})} placeholder="Did I follow my plan? What can I improve?"/></label></div><button className="btn btn-primary" type="submit"><Plus size={16}/> Save trade journal</button></form></div><div className="panel"><div className="panel-top"><div><h3>Trading rules</h3><p>Keep the process in control.</p></div></div><div className="rules-list"><div><CheckCircle2 size={17}/><span>Define invalidation and risk before entry.</span></div><div><CheckCircle2 size={17}/><span>Do not force a trade to hit a daily money target.</span></div><div><CheckCircle2 size={17}/><span>Record missed trades and no-trade days honestly.</span></div><div><CheckCircle2 size={17}/><span>Review a meaningful sample before changing a strategy.</span></div></div><div className="note-box"><Shield size={17}/><span>Journal only. This app does not connect to your broker, place orders or verify live P/L. Confirm amounts and currency before relying on your records.</span></div></div></div><div className="panel"><div className="panel-top"><div><h3>Trade history</h3><p>Use lessons to improve execution quality.</p></div><span className="counter-pill">{trades.length} trades</span></div>{trades.length?<div className="record-list">{trades.map(t=><div className="trade-record" key={t.id}><div className="trade-head"><div><strong>{t.symbol}</strong><span className={`category-tag ${t.direction==='Long'?'cat-body':'cat-money'}`}>{t.direction}</span><span className="muted-small">{t.date} · {t.status}</span></div><strong className={Number(t.pnl)>=0?'positive':'negative'}>{Number(t.pnl)>=0?'+':''}${Number(t.pnl||0).toFixed(2)}</strong><button className="delete-task" onClick={()=>deleteRecord('trades',t.id)} aria-label="Delete trade"><Trash2 size={15}/></button></div>{t.setup&&<p className="trade-setup">{t.setup}</p>}{t.lesson&&<p className="trade-lesson">Lesson: {t.lesson}</p>}</div>)}</div>:<Empty title="No trades journaled" text="Start with your next trade—or log a no-trade review in your reflection."/>}</div></>;
}
function JournalPage({data,update,selectedDate,setSelectedDate}) {
  const entry=data.journal[selectedDate]||{win:'',challenge:'',lesson:'',tomorrow:''};
  function change(field,value){update({journal:{...data.journal,[selectedDate]:{...entry,[field]:value}}});}
  const prompts=[['win','What did I do well today?','Even small wins count.'],['challenge','What challenged me?','Be honest without being harsh.'],['lesson','What did I learn about myself?','Turn experience into information.'],['tomorrow','What is tomorrow’s main mission?','Choose one clear, achievable priority.']];
  return <><PageHeader eyebrow="REFLECTION / RESET" title="Review. Learn. Return." description="A few honest lines can turn a difficult day into useful data." icon={BookOpen}/><div className="journal-date panel"><div><CalendarDays size={18}/><span>REFLECTION DATE</span></div><input type="date" value={selectedDate} onChange={e=>setSelectedDate(e.target.value)}/></div><div className="journal-grid">{prompts.map(([key,label,hint],i)=><div className="panel journal-card" key={key}><div className="journal-number">0{i+1}</div><label className="field"><span>{label}</span><textarea rows="4" value={entry[key]||''} onChange={e=>change(key,e.target.value)} placeholder={hint}/></label></div>)}</div><div className="journal-save"><span><Cloud size={15}/> {supabaseConfiguredText()}</span><span>Saved automatically on this device{selectedDate===today()?' · Today':''}</span></div><div className="panel reflection-quote"><Moon size={19}/><div><strong>Remember</strong><p>You are allowed to have a difficult day. The goal is not to win every hour; it is to keep returning to what matters.</p></div></div></>;
}
function supabaseConfiguredText(){return 'Autosave enabled';}
function SettingsPage({data,update,exportData,exportCsv,supabase,user,signOut,authMode,setAuthMode,email,setEmail,password,setPassword,submitAuth,authLoading,syncState,setNotice}) {
  return <><PageHeader eyebrow="YOUR SYSTEM / YOUR RULES" title="Make the system yours." description="Tune your goals, protect your data and keep your records portable." icon={Settings}/><div className="two-col"><div className="panel"><div className="panel-top"><div><h3>Personal targets</h3><p>Targets are guide rails, not judgments.</p></div></div><form className="stack-form" onSubmit={e=>{e.preventDefault();setNotice('Targets updated.');}}><label className="field">Savings target (KES)<input type="number" min="0" value={data.goals.savingsTarget} onChange={e=>update({goals:{...data.goals,savingsTarget:Number(e.target.value)}})}/></label><label className="field">Weight target (kg)<input type="number" min="20" max="350" step="0.1" value={data.goals.weightTarget} onChange={e=>update({goals:{...data.goals,weightTarget:Number(e.target.value)}})}/></label><label className="field">Transformation milestone<input type="date" value={data.goals.transformationEnd} onChange={e=>update({goals:{...data.goals,transformationEnd:e.target.value}})}/></label><label className="field">Display currency<select value={data.settings.currency} onChange={e=>update({settings:{...data.settings,currency:e.target.value}})}><option value="KES">KES — Kenyan shilling</option><option value="USD">USD — US dollar</option><option value="GBP">GBP — British pound</option></select></label></form></div><div className="panel"><div className="panel-top"><div><h3>Cloud sync & account</h3><p>Private access across your devices.</p></div><div className="stat-icon green"><Cloud size={17}/></div></div>{!supabase?<><div className="setup-warning"><CloudOff size={19}/><div><strong>Local mode is active</strong><p>Add your Supabase project URL and publishable/anon key in Vercel environment variables to enable cloud accounts and syncing.</p></div></div><p className="muted-small">Until then, your data is saved only in this browser. Export a backup before changing devices or clearing site data.</p></>:user?<><div className="account-card"><div className="avatar large">{(user.email||'K').slice(0,1).toUpperCase()}</div><div><strong>{user.email}</strong><span>{syncState}</span></div></div><button className="btn btn-secondary full-btn" onClick={signOut}><LogOut size={16}/> Sign out</button></>:<><div className="setup-warning"><Shield size={19}/><div><strong>Sign in to sync</strong><p>Your entries are private to your account when database policies are configured correctly.</p></div></div><form className="stack-form" onSubmit={submitAuth}><label className="field">Email<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label><label className="field">Password<input required minLength="6" type="password" autoComplete={authMode==='signup'?'new-password':'current-password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 6 characters"/></label><button className="btn btn-primary full-btn" type="submit" disabled={authLoading}>{authLoading?<RefreshCw size={16} className="spin"/>:<LogIn size={16}/>} {authLoading?'Please wait…':authMode==='signup'?'Create account':'Sign in'}</button></form><button className="text-link auth-toggle" onClick={()=>setAuthMode(authMode==='signup'?'signin':'signup')}>{authMode==='signup'?'Already have an account? Sign in':'New here? Create an account'}</button></>}</div></div><div className="panel"><div className="panel-top"><div><h3>Backup & portability</h3><p>Keep a copy of your data you control.</p></div><Download size={20}/></div><div className="backup-actions"><div><strong>Full JSON backup</strong><span>Tasks, logs, settings and history. Useful for restoring or moving data.</span><button className="btn btn-secondary" onClick={exportData}><Download size={15}/> Export JSON backup</button></div><div><strong>CSV spreadsheet export</strong><span>Open your daily task records in Excel, Google Sheets or Python/pandas.</span><button className="btn btn-secondary" onClick={exportCsv}><Download size={15}/> Export CSV</button></div></div></div><div className="panel"><div className="panel-top"><div><h3>About Growth OS</h3><p>Personal use · built to stay lightweight</p></div><Shield size={20}/></div><div className="about-grid"><div><span>VERSION</span><strong>1.0.0</strong></div><div><span>HOSTING</span><strong>Vercel-ready</strong></div><div><span>DESIGN</span><strong>Dark / Emerald</strong></div><div><span>DATA</span><strong>{user?'Cloud + local cache':'Local browser'}</strong></div></div><p className="muted-small">Avoid entering bank passwords, broker credentials or other secrets. This app is a personal tracker, not a financial institution or medical tool.</p></div></>;
}

createRoot(document.getElementById('root')).render(<App/>);
