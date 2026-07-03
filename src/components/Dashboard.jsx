import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import FileUpload from './FileUpload';
import TestGenerator from './TestGenerator';
import FacultyView from './FacultyView';
import AdminDashboard from './AdminDashboard';

const normalizeRole = (role) => role === 'TEACHER' ? 'FACULTY' : role;

const getCorrectOptionValue = (answer) => {
    const raw = answer.correctOption
        ?? answer.correctAnswer
        ?? answer.correctAnswerText
        ?? answer.answer
        ?? answer.correct
        ?? answer.correct_option
        ?? answer.correct_answer;
    const optionByKey = {
        A: answer.optionA,
        B: answer.optionB,
        C: answer.optionC,
        D: answer.optionD,
        OPTIONA: answer.optionA,
        OPTIONB: answer.optionB,
        OPTIONC: answer.optionC,
        OPTIOND: answer.optionD,
        OPTA: answer.optionA,
        OPTB: answer.optionB,
        OPTC: answer.optionC,
        OPTD: answer.optionD,
        1: answer.optionA,
        2: answer.optionB,
        3: answer.optionC,
        4: answer.optionD,
    };

    if (raw === null || raw === undefined || raw === '') return '';

    const value = typeof raw === 'object'
        ? raw.value ?? raw.text ?? raw.answer ?? raw.option ?? raw.key
        : raw;
    const normalized = String(value).trim();
    const compact = normalized.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const prefixedKey = normalized.match(/^\s*([A-D])[\s).:-]/i)?.[1]?.toUpperCase();
    const options = [answer.optionA, answer.optionB, answer.optionC, answer.optionD];
    const matchedOption = options.find((option) =>
        option !== undefined && String(option).trim().toLowerCase() === normalized.toLowerCase()
    );

    return optionByKey[compact] ?? optionByKey[prefixedKey] ?? matchedOption ?? normalized;
};

const getCorrectOptionKey = (answer) => {
    const correctValue = getCorrectOptionValue(answer);
    if (correctValue === answer.optionA) return 'A';
    if (correctValue === answer.optionB) return 'B';
    if (correctValue === answer.optionC) return 'C';
    if (correctValue === answer.optionD) return 'D';
    return '';
};

const getSelectedOptionValue = (answer) => {
    const selected = answer.selectedOption;
    const optionByKey = {
        A: answer.optionA,
        B: answer.optionB,
        C: answer.optionC,
        D: answer.optionD,
        OPTIONA: answer.optionA,
        OPTIONB: answer.optionB,
        OPTIONC: answer.optionC,
        OPTIOND: answer.optionD,
        OPTA: answer.optionA,
        OPTB: answer.optionB,
        OPTC: answer.optionC,
        OPTD: answer.optionD,
        1: answer.optionA,
        2: answer.optionB,
        3: answer.optionC,
        4: answer.optionD,
    };

    if (selected === null || selected === undefined || selected === '') return '';

    const normalized = String(selected).trim();
    const compact = normalized.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const prefixedKey = normalized.match(/^\s*([A-D])[\s).:-]/i)?.[1]?.toUpperCase();
    const options = [answer.optionA, answer.optionB, answer.optionC, answer.optionD];
    const matchedOption = options.find((option) =>
        option !== undefined && String(option).trim().toLowerCase() === normalized.toLowerCase()
    );

    return optionByKey[compact] ?? optionByKey[prefixedKey] ?? matchedOption ?? normalized;
};

const getExplanation = (item) => item.explanation || item.explaination || item.correctExplanation || '';

const getSelfResults = () => JSON.parse(localStorage.getItem('selfResults') || '[]');

/* ─────────────────────────────────────────
   HELPERS
───────────────────────────────────────── */
const gradeInfo = (pct) => {
    if (pct >= 80) return { label: 'Excellent',     dot: 'bg-green-500',  text: 'text-green-600',  bar: 'bg-green-500',  badge: 'bg-green-100 text-green-700'  };
    if (pct >= 60) return { label: 'Good',           dot: 'bg-blue-500',   text: 'text-blue-600',   bar: 'bg-blue-500',   badge: 'bg-blue-100 text-blue-700'    };
    if (pct >= 40) return { label: 'Average',        dot: 'bg-yellow-500', text: 'text-yellow-600', bar: 'bg-yellow-500', badge: 'bg-yellow-100 text-yellow-700' };
    return           { label: 'Needs Practice', dot: 'bg-red-400',    text: 'text-red-500',    bar: 'bg-red-400',    badge: 'bg-red-100 text-red-600'      };
};

const fmt = (iso) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('en-IN', {
        day: 'numeric', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
    });
};

const duration = (start, end) => {
    if (!start || !end) return '—';
    const mins = Math.round((new Date(end) - new Date(start)) / 60000);
    return mins < 60 ? `${mins}m` : `${Math.floor(mins/60)}h ${mins%60}m`;
};

/* ─────────────────────────────────────────
   ANSWER REVIEW PANEL
───────────────────────────────────────── */
const ReviewPanel = ({ attemptId, onBack, initialData = null }) => {
    const [data, setData]       = useState(initialData);
    const [loading, setLoading] = useState(!initialData);
    const [filter, setFilter]   = useState('all'); // all | correct | wrong | skipped

    useEffect(() => {
        if (initialData) return;

        const load = async () => {
            try {
                const jwt = localStorage.getItem('token');
                const res = await axios.get(
                    `http://localhost:8080/api/test/attempts/${attemptId}/review`,
                    { headers: { Authorization: `Bearer ${jwt}` } }
                );
                setData(res.data);
            } catch (e) {
                console.error(e);
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [attemptId, initialData]);

    if (loading) return (
        <div className="flex items-center justify-center py-24">
            <div className="w-10 h-10 border-4 border-slate-900 border-t-transparent rounded-full animate-spin" />
        </div>
    );

    if (!data) return (
        <div className="text-center py-16 text-slate-400 font-medium">Failed to load review.</div>
    );

    const pct   = data.totalQuestions > 0 ? Math.round((data.score / data.totalQuestions) * 100) : 0;
    const grade = gradeInfo(pct);

    const isResolvedCorrect = (a) => {
        const selectedValue = getSelectedOptionValue(a);
        return Boolean(selectedValue) && selectedValue === getCorrectOptionValue(a);
    };

    const correct  = data.answers.filter(isResolvedCorrect).length;
    const wrong    = data.answers.filter(a => !isResolvedCorrect(a) && a.selectedOption).length;
    const skipped  = data.answers.filter(a => !a.selectedOption).length;

    const filtered = data.answers.filter(a => {
        if (filter === 'correct')  return isResolvedCorrect(a);
        if (filter === 'wrong')    return !isResolvedCorrect(a) && a.selectedOption;
        if (filter === 'skipped')  return !a.selectedOption;
        return true;
    });

    return (
        <div className="space-y-6">
            {/* Back */}
            <button onClick={onBack}
                className="flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-slate-900 transition-colors">
                ← Back to Results
            </button>

            {/* Header card */}
            <div className="bg-white rounded-3xl shadow-lg border border-slate-100 overflow-hidden">
                <div className="bg-slate-900 px-8 py-6">
                    <p className="text-slate-400 text-xs font-semibold uppercase tracking-widest mb-1">
                        Attempt #{data.attemptNumber} · {fmt(data.endTime)}
                    </p>
                    <h2 className="text-white text-2xl font-bold">{data.testTitle}</h2>
                </div>

                <div className="px-8 py-6 grid grid-cols-2 sm:grid-cols-4 gap-6">
                    {/* Score ring */}
                    <div className="col-span-2 sm:col-span-1 flex flex-col items-center justify-center">
                        <div className={`w-20 h-20 rounded-full flex items-center justify-center border-4
                            ${pct >= 60 ? 'border-green-400' : pct >= 40 ? 'border-yellow-400' : 'border-red-400'}`}>
                            <span className={`text-2xl font-black ${grade.text}`}>{pct}%</span>
                        </div>
                        <span className={`mt-2 text-xs font-bold px-3 py-1 rounded-full ${grade.badge}`}>{grade.label}</span>
                    </div>

                    <div className="text-center">
                        <p className="text-3xl font-black text-slate-900">{data.score}<span className="text-slate-400 text-base font-semibold">/{data.totalQuestions}</span></p>
                        <p className="text-xs font-semibold text-slate-500 mt-1 uppercase tracking-wide">Score</p>
                    </div>
                    <div className="text-center">
                        <p className="text-3xl font-black text-slate-900">{duration(data.startTime, data.endTime)}</p>
                        <p className="text-xs font-semibold text-slate-500 mt-1 uppercase tracking-wide">Time Taken</p>
                    </div>
                    <div className="text-center">
                        <p className="text-3xl font-black text-slate-900">{data.durationMinutes}m</p>
                        <p className="text-xs font-semibold text-slate-500 mt-1 uppercase tracking-wide">Allowed</p>
                    </div>
                </div>

                {/* Mini breakdown bar */}
                <div className="px-8 pb-6">
                    <div className="flex rounded-xl overflow-hidden h-3">
                        <div className="bg-green-400 transition-all" style={{ width: `${(correct/data.totalQuestions)*100}%` }} />
                        <div className="bg-red-400 transition-all"   style={{ width: `${(wrong/data.totalQuestions)*100}%` }} />
                        <div className="bg-slate-200 transition-all" style={{ width: `${(skipped/data.totalQuestions)*100}%` }} />
                    </div>
                    <div className="flex gap-4 mt-2 text-xs font-semibold">
                        <span className="text-green-600">✓ {correct} correct</span>
                        <span className="text-red-500">✗ {wrong} wrong</span>
                        <span className="text-slate-400">— {skipped} skipped</span>
                    </div>
                </div>
            </div>

            {/* Filter tabs */}
            <div className="flex gap-2 flex-wrap">
                {[
                    { key: 'all',     label: `All (${data.answers.length})` },
                    { key: 'correct', label: `Correct (${correct})` },
                    { key: 'wrong',   label: `Wrong (${wrong})` },
                    { key: 'skipped', label: `Skipped (${skipped})` },
                ].map(({ key, label }) => (
                    <button key={key} onClick={() => setFilter(key)}
                        className={`px-4 py-2 rounded-xl text-sm font-bold transition-all
                            ${filter === key
                                ? 'bg-slate-900 text-white shadow-md'
                                : 'bg-white text-slate-500 border border-slate-200 hover:border-slate-400'}`}>
                        {label}
                    </button>
                ))}
            </div>

            {/* Question cards */}
            <div className="space-y-4">
                {filtered.map((a) => {
                    const isSkipped = !a.selectedOption;
                    const correctValue = getCorrectOptionValue(a);
                    const correctKey = getCorrectOptionKey(a);
                    const selectedValue = getSelectedOptionValue(a);
                    const resolvedCorrect = Boolean(selectedValue) && selectedValue === correctValue;
                    const status = resolvedCorrect ? 'correct' : isSkipped ? 'skipped' : 'wrong';
                    const statusStyle = {
                        correct: { border: 'border-green-200', header: 'bg-green-50', icon: '✓', iconBg: 'bg-green-500', label: 'Correct' },
                        wrong:   { border: 'border-red-200',   header: 'bg-red-50',   icon: '✗', iconBg: 'bg-red-500',   label: 'Wrong'   },
                        skipped: { border: 'border-slate-200', header: 'bg-slate-50', icon: '—', iconBg: 'bg-slate-400', label: 'Skipped' },
                    }[status];

                    const options = [
                        { key: 'A', val: a.optionA },
                        { key: 'B', val: a.optionB },
                        { key: 'C', val: a.optionC },
                        { key: 'D', val: a.optionD },
                    ];
                    const explanation = getExplanation(a);

                    return (
                        <div key={a.questionId} className={`bg-white rounded-2xl border-2 ${statusStyle.border} overflow-hidden shadow-sm`}>
                            {/* Question header */}
                            <div className={`${statusStyle.header} px-6 py-4 flex items-start gap-3`}>
                                <span className={`${statusStyle.iconBg} text-white w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold shrink-0 mt-0.5`}>
                                    {statusStyle.icon}
                                </span>
                                <div className="flex-1">
                                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">
                                        Q{data.answers.indexOf(a) + 1} · {statusStyle.label}
                                    </p>
                                    <p className="font-semibold text-slate-900 leading-snug">{a.questionText}</p>
                                </div>
                            </div>

                            {/* Options */}
                            <div className="px-6 py-4 space-y-2">
                                {options.map(({ key, val }) => {
                                    const isCorrect  = val === correctValue;
                                    const isSelected = val === selectedValue;
                                    const isWrongPick = isSelected && !isCorrect;

                                    let style = 'bg-slate-50 border-slate-200 text-slate-600';
                                    let badge = null;

                                    if (isCorrect && isSelected) {
                                        style = 'bg-green-50 border-green-400 text-green-800';
                                        badge = <span className="ml-auto text-xs font-bold text-green-600 bg-green-100 px-2 py-0.5 rounded-full">Your answer ✓</span>;
                                    } else if (isCorrect) {
                                        style = 'bg-green-50 border-green-300 text-green-800';
                                        badge = <span className="ml-auto text-xs font-bold text-green-600 bg-green-100 px-2 py-0.5 rounded-full">Correct answer</span>;
                                    } else if (isWrongPick) {
                                        style = 'bg-red-50 border-red-400 text-red-800';
                                        badge = <span className="ml-auto text-xs font-bold text-red-600 bg-red-100 px-2 py-0.5 rounded-full">Your answer ✗</span>;
                                    }

                                    return (
                                        <div key={key} className={`flex items-center gap-3 p-3 border-2 rounded-xl text-sm font-medium transition-all ${style}`}>
                                            <span className="w-6 h-6 rounded-full bg-white/70 border border-current flex items-center justify-center text-xs font-bold shrink-0">
                                                {key}
                                            </span>
                                            <span className="flex-1">{val}</span>
                                            {badge}
                                        </div>
                                    );
                                })}

                                <div className="mt-4 bg-green-50 border border-green-100 rounded-xl p-4">
                                    <p className="text-xs font-bold text-green-600 uppercase tracking-wider mb-1">Correct answer</p>
                                    <p className="text-sm font-semibold text-slate-800">
                                        {correctKey ? `${correctKey}. ` : ''}{correctValue || 'Not available'}
                                    </p>
                                </div>

                                {explanation && (
                                    <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
                                        <p className="text-xs font-bold text-blue-600 uppercase tracking-wider mb-1">Explanation</p>
                                        <p className="text-sm text-slate-700 leading-relaxed">{explanation}</p>
                                    </div>
                                )}

                                {isSkipped && (
                                    <p className="text-xs font-semibold text-slate-400 pt-1">⚠ You skipped this question</p>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

/* ─────────────────────────────────────────
   RESULTS LIST
───────────────────────────────────────── */
const ResultsList = ({ onReview }) => {
    const [results, setResults]         = useState([]);
    const [loading, setLoading]         = useState(true);

    useEffect(() => {
        const load = async () => {
            try {
                const jwt = localStorage.getItem('token');
                const res = await axios.get('http://localhost:8080/api/test/my-results',
                    { headers: { Authorization: `Bearer ${jwt}` } });
                setResults(res.data);
            } catch (e) { console.error(e); }
            finally { setLoading(false); }
        };
        load();
    }, []);

    if (loading) return (
        <div className="flex items-center justify-center py-24">
            <div className="w-10 h-10 border-4 border-slate-900 border-t-transparent rounded-full animate-spin" />
        </div>
    );

    if (results.length === 0) return (
        <div className="bg-white rounded-3xl p-16 text-center shadow-md border border-slate-100">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
            </div>
            <p className="text-slate-700 font-bold text-lg">No results yet</p>
            <p className="text-slate-400 text-sm mt-1">Complete a test to see your performance here.</p>
        </div>
    );

    const avgPct = Math.round(results.reduce((s, r) =>
        s + (r.totalQuestions > 0 ? (r.score / r.totalQuestions) * 100 : 0), 0) / results.length);
    const bestPct = Math.round(Math.max(...results.map(r =>
        r.totalQuestions > 0 ? (r.score / r.totalQuestions) * 100 : 0)));

    return (
        <div className="space-y-6">
            {/* Stats row */}
            <div className="grid grid-cols-3 gap-4">
                {[
                    { label: 'Tests Taken', value: results.length },
                    { label: 'Avg Score',   value: avgPct + '%'   },
                    { label: 'Best Score',  value: bestPct + '%'  },
                ].map(({ label, value }) => (
                    <div key={label} className="bg-white rounded-2xl p-5 text-center shadow-md border border-slate-100">
                        <p className="text-3xl font-black text-slate-900">{value}</p>
                        <p className="text-xs font-semibold text-slate-500 mt-1 uppercase tracking-wide">{label}</p>
                    </div>
                ))}
            </div>

            {/* Result cards */}
            <div className="space-y-3">
                {results.map((r) => {
                    const pct   = r.totalQuestions > 0 ? Math.round((r.score / r.totalQuestions) * 100) : 0;
                    const grade = gradeInfo(pct);
                    return (
                        <button key={r.attemptId} onClick={() => onReview(r.attemptId)}
                            className="w-full bg-white rounded-2xl px-6 py-5 shadow-md border border-slate-100
                                       flex items-center gap-4 hover:shadow-lg hover:border-slate-300
                                       transition-all text-left group active:scale-[0.99]">

                            {/* colour dot */}
                            <div className={`w-3 h-3 rounded-full ${grade.dot} shrink-0`} />

                            {/* title + meta */}
                            <div className="flex-1 min-w-0">
                                <p className="font-bold text-slate-900 truncate group-hover:text-slate-700">{r.testTitle}</p>
                                <p className="text-xs text-slate-400 mt-0.5">
                                    {fmt(r.endTime)} · Attempt #{r.attemptNumber}
                                </p>
                            </div>

                            {/* progress bar (hidden on small screens) */}
                            <div className="hidden sm:block w-28">
                                <div className="w-full bg-slate-100 rounded-full h-2">
                                    <div className={`h-2 rounded-full ${grade.bar}`} style={{ width: `${pct}%` }} />
                                </div>
                            </div>

                            {/* score */}
                            <div className="text-right shrink-0">
                                <span className={`text-xl font-black ${grade.text}`}>{pct}%</span>
                                <p className="text-xs text-slate-400">{r.score}/{r.totalQuestions}</p>
                            </div>

                            {/* arrow */}
                            <svg className="w-4 h-4 text-slate-300 group-hover:text-slate-600 shrink-0 transition-colors"
                                fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

const SelfResultsList = ({ onReview }) => {
    const [results] = useState(getSelfResults);

    if (results.length === 0) return (
        <div className="bg-white rounded-3xl p-16 text-center shadow-md border border-slate-100">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
            </div>
            <p className="text-slate-700 font-bold text-lg">No results yet</p>
            <p className="text-slate-400 text-sm mt-1">Generate and complete a test to see it here.</p>
        </div>
    );

    const avgPct = Math.round(results.reduce((s, r) =>
        s + (r.totalQuestions > 0 ? (r.score / r.totalQuestions) * 100 : 0), 0) / results.length);
    const bestPct = Math.round(Math.max(...results.map(r =>
        r.totalQuestions > 0 ? (r.score / r.totalQuestions) * 100 : 0)));

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-3 gap-4">
                {[
                    { label: 'Tests Taken', value: results.length },
                    { label: 'Avg Score', value: avgPct + '%' },
                    { label: 'Best Score', value: bestPct + '%' },
                ].map(({ label, value }) => (
                    <div key={label} className="bg-white rounded-2xl p-5 text-center shadow-md border border-slate-100">
                        <p className="text-3xl font-black text-slate-900">{value}</p>
                        <p className="text-xs font-semibold text-slate-500 mt-1 uppercase tracking-wide">{label}</p>
                    </div>
                ))}
            </div>

            <div className="space-y-3">
                {results.map((r) => {
                    const pct = r.totalQuestions > 0 ? Math.round((r.score / r.totalQuestions) * 100) : 0;
                    const grade = gradeInfo(pct);
                    return (
                        <button key={r.attemptId} onClick={() => onReview(r)}
                            className="w-full bg-white rounded-2xl px-6 py-5 shadow-md border border-slate-100
                                       flex items-center gap-4 hover:shadow-lg hover:border-slate-300
                                       transition-all text-left group active:scale-[0.99]">
                            <div className={`w-3 h-3 rounded-full ${grade.dot} shrink-0`} />
                            <div className="flex-1 min-w-0">
                                <p className="font-bold text-slate-900 truncate group-hover:text-slate-700">{r.testTitle}</p>
                                <p className="text-xs text-slate-400 mt-0.5">{fmt(r.endTime)}</p>
                            </div>
                            <div className="text-right shrink-0">
                                <span className={`text-xl font-black ${grade.text}`}>{pct}%</span>
                                <p className="text-xs text-slate-400">{r.score}/{r.totalQuestions}</p>
                            </div>
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

/* ─────────────────────────────────────────
   STUDENT VIEW  (tab layout)
───────────────────────────────────────── */
const StudentView = () => {
    const navigate = useNavigate();
    const [tab, setTab]           = useState('join');   // 'join' | 'results'
    const [token, setToken]       = useState('');
    const [joinError, setJoinError] = useState('');
    const [reviewId, setReviewId] = useState(null);     // if set → show review panel

    const handleJoin = () => {
        const input = token.trim();
        let t = input;

        try {
            const parsedUrl = new URL(input);
            const parts = parsedUrl.pathname.split('/').filter(Boolean);
            const joinIndex = parts.findIndex((part) => part.toLowerCase() === 'join');
            if (joinIndex >= 0) t = parts[joinIndex + 1] || '';
        } catch {
            const joinMatch = input.match(/(?:^|\/)join\/([^/?#]+)/i);
            t = joinMatch?.[1] || input;
        }

        if (!t) { setJoinError('Please enter a token.'); return; }
        navigate(`/join/${encodeURIComponent(t)}`);
    };

    // If reviewing, show review panel inside results tab
    if (tab === 'results' && reviewId) {
        return (
            <div>
                {/* Tab bar */}
                <TabBar tab={tab} setTab={(t) => { setTab(t); setReviewId(null); }} />
                <div className="mt-6">
                    <ReviewPanel attemptId={reviewId} onBack={() => setReviewId(null)} />
                </div>
            </div>
        );
    }

    return (
        <div>
            <TabBar tab={tab} setTab={(t) => { setTab(t); setReviewId(null); }} />

            <div className="mt-6">
                {tab === 'join' && (
                    <div className="bg-white rounded-3xl shadow-lg border border-slate-100 p-10">
                        <div className="max-w-lg mx-auto text-center">
                            <div className="w-20 h-20 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-6">
                                <svg className="w-10 h-10 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                                        d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                                </svg>
                            </div>
                            <h2 className="text-2xl font-bold text-slate-900 mb-2">Join a Test</h2>
                            <p className="text-slate-500 mb-8">Enter the access token given by your instructor to begin.</p>
                            <div className="flex gap-3">
                                <input
                                    type="text"
                                    value={token}
                                    placeholder="Paste token here…"
                                    className="flex-1 px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none
                                               focus:ring-2 focus:ring-slate-400 font-mono font-bold tracking-widest uppercase
                                               placeholder:normal-case placeholder:font-normal placeholder:tracking-normal text-slate-900"
                                    onChange={(e) => { setToken(e.target.value); setJoinError(''); }}
                                    onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
                                />
                                <button onClick={handleJoin}
                                    className="bg-slate-900 text-white px-7 py-4 rounded-2xl font-bold hover:bg-black
                                               transition-all shadow-lg active:scale-[0.98]">
                                    Join →
                                </button>
                            </div>
                            {joinError && <p className="mt-3 text-sm font-medium text-red-500">{joinError}</p>}
                        </div>
                    </div>
                )}

                {tab === 'results' && (
                    <ResultsList onReview={(id) => setReviewId(id)} />
                )}
            </div>
        </div>
    );
};

/* ─────────────────────────────────────────
   TAB BAR
───────────────────────────────────────── */
const TabBar = ({ tab, setTab }) => (
    <div className="flex gap-1 bg-white p-1.5 rounded-2xl shadow-md border border-slate-100 w-fit">
        {[
            { key: 'join',    label: 'Join Test',  icon: (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
            )},
            { key: 'results', label: 'My Results', icon: (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
            )},
        ].map(({ key, label, icon }) => (
            <button key={key} onClick={() => setTab(key)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all
                    ${tab === key
                        ? 'bg-slate-900 text-white shadow-md'
                        : 'text-slate-500 hover:text-slate-900'}`}>
                {icon}{label}
            </button>
        ))}
    </div>
);

/* ─────────────────────────────────────────
   MAIN DASHBOARD
───────────────────────────────────────── */
const SelfTabBar = ({ tab, setTab }) => (
    <div className="flex gap-1 bg-white p-1.5 rounded-2xl shadow-md border border-slate-100 w-fit">
        {[
            { key: 'create', label: 'Create Test' },
            { key: 'results', label: 'My Results' },
        ].map(({ key, label }) => (
            <button key={key} onClick={() => setTab(key)}
                className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all
                    ${tab === key
                        ? 'bg-slate-900 text-white shadow-md'
                        : 'text-slate-500 hover:text-slate-900'}`}>
                {label}
            </button>
        ))}
    </div>
);

const TestCreatorStudio = ({ role }) => {
    const [activeStep, setActiveStep] = useState('upload');
    const [documentId, setDocumentId] = useState(null);

    return (
        <div className="space-y-8">
            <header className="text-center mb-12">
                <h2 className="text-4xl font-bold text-slate-900 mb-3 tracking-tight">Test Creator Studio</h2>
                <p className="text-slate-500 font-medium text-lg">Turn your documents into AI-powered assessments.</p>
            </header>

            <div className="flex items-center justify-center gap-4 mb-10">
                <div className={`h-2 w-16 rounded-full ${activeStep === 'upload' ? 'bg-slate-900' : 'bg-slate-300'}`} />
                <div className={`h-2 w-16 rounded-full ${activeStep === 'generate' ? 'bg-slate-900' : 'bg-slate-300'}`} />
            </div>

            {activeStep === 'upload' ? (
                <FileUpload onUploadSuccess={(id) => { setDocumentId(id); setActiveStep('generate'); }} />
            ) : (
                <div>
                    <button onClick={() => setActiveStep('upload')}
                        className="mb-4 text-sm font-bold text-slate-500 hover:text-slate-900 flex items-center gap-2">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                        <span>Back to Upload</span>
                    </button>
                    <TestGenerator documentId={documentId} role={role}/>
                </div>
            )}
        </div>
    );
};

const SelfUserView = () => {
    const [tab, setTab] = useState('create');
    const [reviewData, setReviewData] = useState(null);

    if (tab === 'results' && reviewData) {
        return (
            <div>
                <SelfTabBar tab={tab} setTab={(t) => { setTab(t); setReviewData(null); }} />
                <div className="mt-6">
                    <ReviewPanel initialData={reviewData} onBack={() => setReviewData(null)} />
                </div>
            </div>
        );
    }

    return (
        <div>
            <SelfTabBar tab={tab} setTab={(t) => { setTab(t); setReviewData(null); }} />
            <div className="mt-6">
                {tab === 'create' && <TestCreatorStudio role="SELF_USER" />}
                {tab === 'results' && <SelfResultsList onReview={(result) => setReviewData(result)} />}
            </div>
        </div>
    );
};

const TeacherView = ({ role }) => {
    const [showResults, setShowResults] = useState(false);

    if (showResults) {
        return (
            <div className="space-y-6">
                <button
                    type="button"
                    onClick={() => setShowResults(false)}
                    className="bg-white text-slate-700 px-5 py-3 rounded-xl text-sm font-bold shadow-md border border-slate-100 hover:text-slate-900 hover:border-slate-300 transition-all"
                >
                    Back to Test Creation
                </button>
                <FacultyView />
            </div>
        );
    }

    return (
        <div className="space-y-8">
            <div className="flex justify-end">
                <button
                    type="button"
                    onClick={() => setShowResults(true)}
                    className="bg-slate-900 text-white px-6 py-3 rounded-xl text-sm font-bold shadow-lg hover:bg-black transition-all active:scale-[0.98]"
                >
                    View Test Results
                </button>
            </div>
            <TestCreatorStudio role={role} />
        </div>
    );
};

const Dashboard = () => {
    const navigate = useNavigate();
    const [user] = useState(() => {
        const storedUser = localStorage.getItem('user');
        return storedUser ? JSON.parse(storedUser) : null;
    });

    useEffect(() => {
        const token      = localStorage.getItem('token');
        if (!token || !user) { navigate('/login'); }
    }, [navigate, user]);

    const handleLogout = () => { localStorage.clear(); navigate('/login'); };

    if (!user) return null;

    const role = normalizeRole(user.role);
    const isTeacher = role === 'FACULTY';
    const isSelfUser = role === 'SELF_USER';
    const isKnownRole = ['STUDENT', 'FACULTY', 'SELF_USER', 'ADMIN'].includes(role);

    return (
        <div className="min-h-screen bg-gradient-to-br from-[#c9d6ff] to-[#e2e2e2] font-sans pb-20">
            {/* NAV */}
            <nav className="bg-white/80 backdrop-blur-md sticky top-0 z-50 border-b border-slate-200 shadow-sm">
                <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
                    <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Learnova</h1>
                    <div className="flex items-center gap-6">
                        <div className="text-right hidden sm:block">
                            <p className="text-sm font-bold text-slate-900">{user.email}</p>
                            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{user.role}</p>
                        </div>
                        <button onClick={handleLogout}
                            className="bg-slate-900 text-white px-5 py-2 rounded-xl text-sm font-bold hover:bg-black transition-all">
                            Logout
                        </button>
                    </div>
                </div>
            </nav>

            <main className="max-w-4xl mx-auto mt-12 px-6">

                {/* STUDENT */}
                {role === 'STUDENT' && <StudentView />}


                {role === 'ADMIN' && (
                    <AdminDashboard />
                )}
                {isTeacher && <TeacherView role={role} />}

                {isSelfUser && <SelfUserView />}

                {!isKnownRole && (
                    <div className="bg-white rounded-3xl p-10 text-center shadow-md border border-slate-100">
                        <h2 className="text-2xl font-bold text-slate-900 mb-2">Unsupported role</h2>
                        <p className="text-slate-500">
                            This account role ({user.role}) is not configured in the dashboard.
                        </p>
                    </div>
                )}
            </main>
        </div>
    );
};

export default Dashboard;

