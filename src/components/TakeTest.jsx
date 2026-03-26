import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";

const TakeTest = () => {
    const { token } = useParams(); // route: /join/:token
    const navigate = useNavigate();

    const [phase, setPhase] = useState("loading"); // loading | ready | active | submitting | done | error
    const [testData, setTestData] = useState(null);  // StartTestResponse
    const [answers, setAnswers] = useState({});       // { questionId: selectedOption }
    const [result, setResult] = useState(null);       // SubmitTestResponse
    const [errorMsg, setErrorMsg] = useState("");
    const [timeLeft, setTimeLeft] = useState(null);   // seconds
    const [currentQ, setCurrentQ] = useState(0);

    const timerRef = useRef(null);
    const attemptIdRef = useRef(null);

    /* ── START TEST ── */
    useEffect(() => {
        const startTest = async () => {
            const jwtToken = localStorage.getItem("token");
            if (!jwtToken) {
                // Not logged in — send to login with redirect
                navigate(`/login?redirect=/join/${token}`);
                return;
            }
            try {
                const res = await axios.get(
                    `http://localhost:8080/api/test/join/${token}`,
                    { headers: { Authorization: `Bearer ${jwtToken}` } }
                );
                setTestData(res.data);
                attemptIdRef.current = res.data.attemptId;
                setTimeLeft(res.data.durationMinutes * 60);
                setPhase("ready");
            } catch (err) {
                const msg = err.response?.data?.message || err.response?.data || "Failed to load test.";
                setErrorMsg(msg);
                setPhase("error");
            }
        };
        startTest();
    }, [token, navigate]);

    /* ── COUNTDOWN TIMER ── */
    const handleSubmit = useCallback(async (auto = false) => {
        if (phase !== "active" && !auto) return;
        clearInterval(timerRef.current);
        setPhase("submitting");

        try {
            const jwtToken = localStorage.getItem("token");
            // Build { questionId: selectedOption } map
            const answersPayload = { answers };
            const res = await axios.post(
                `http://localhost:8080/api/test/submit/${attemptIdRef.current}`,
                answersPayload,
                { headers: { Authorization: `Bearer ${jwtToken}` } }
            );
            setResult(res.data);
            setPhase("done");
        } catch (err) {
            setErrorMsg(err.response?.data?.message || "Submission failed.");
            setPhase("error");
        }
    }, [phase, answers]);

    useEffect(() => {
        if (phase !== "active" || timeLeft === null) return;
        if (timeLeft <= 0) { handleSubmit(true); return; }

        timerRef.current = setInterval(() => {
            setTimeLeft((t) => {
                if (t <= 1) { clearInterval(timerRef.current); handleSubmit(true); return 0; }
                return t - 1;
            });
        }, 1000);

        return () => clearInterval(timerRef.current);
    }, [phase, timeLeft === null]); // only restart when phase changes to active

    const startExam = () => setPhase("active");

    const formatTime = (sec) => {
        const m = Math.floor(sec / 60).toString().padStart(2, "0");
        const s = (sec % 60).toString().padStart(2, "0");
        return `${m}:${s}`;
    };

    const answered = Object.keys(answers).length;
    const total = testData?.questions?.length || 0;
    const progress = total > 0 ? (answered / total) * 100 : 0;
    const isUrgent = timeLeft !== null && timeLeft < 60;

    /* ── ERROR ── */
    if (phase === "error") return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 p-4">
            <div className="bg-white rounded-3xl shadow-xl p-12 text-center max-w-md w-full">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                </div>
                <h2 className="text-2xl font-bold text-slate-900 mb-2">Cannot Join Test</h2>
                <p className="text-slate-500 mb-6">{errorMsg}</p>
                <button onClick={() => navigate("/dashboard")}
                    className="bg-slate-900 text-white px-8 py-3 rounded-xl font-bold hover:bg-black transition-all">
                    Back to Dashboard
                </button>
            </div>
        </div>
    );

    /* ── LOADING ── */
    if (phase === "loading") return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200">
            <div className="text-center space-y-4">
                <div className="w-12 h-12 border-4 border-slate-900 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-slate-600 font-semibold">Loading your test...</p>
            </div>
        </div>
    );

    /* ── READY (lobby) ── */
    if (phase === "ready") return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#c9d6ff] to-[#e2e2e2] p-4">
            <div className="bg-white rounded-3xl shadow-2xl p-12 max-w-lg w-full text-center">
                <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-6">
                    <svg className="w-10 h-10 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                </div>
                <h1 className="text-3xl font-bold text-slate-900 mb-2">{testData.testTitle}</h1>
                <div className="flex items-center justify-center gap-6 my-6 text-slate-600">
                    <div className="text-center">
                        <p className="text-2xl font-bold text-slate-900">{total}</p>
                        <p className="text-sm font-medium">Questions</p>
                    </div>
                    <div className="w-px h-8 bg-slate-200" />
                    <div className="text-center">
                        <p className="text-2xl font-bold text-slate-900">{testData.durationMinutes}</p>
                        <p className="text-sm font-medium">Minutes</p>
                    </div>
                </div>
                <p className="text-slate-500 text-sm mb-8">Once you start, the timer will begin. Make sure you're ready!</p>
                <button onClick={startExam}
                    className="w-full bg-slate-900 text-white py-4 rounded-2xl font-bold text-lg hover:bg-black transition-all shadow-xl active:scale-[0.98]">
                    Start Test →
                </button>
            </div>
        </div>
    );

    /* ── SUBMITTING ── */
    if (phase === "submitting") return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200">
            <div className="text-center space-y-4">
                <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-slate-700 font-semibold text-lg">Submitting your answers...</p>
            </div>
        </div>
    );

    /* ── DONE — RESULT ── */
    if (phase === "done" && result) {
        const pct = total > 0 ? Math.round((result.score / total) * 100) : 0;
        const grade = pct >= 80 ? { label: "Excellent!", color: "text-green-600", bg: "bg-green-50" }
                    : pct >= 60 ? { label: "Good Job!", color: "text-blue-600", bg: "bg-blue-50" }
                    : { label: "Keep Practicing", color: "text-orange-500", bg: "bg-orange-50" };
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#c9d6ff] to-[#e2e2e2] p-4">
                <div className="bg-white rounded-3xl shadow-2xl p-12 max-w-md w-full text-center">
                    <div className={`w-24 h-24 ${grade.bg} rounded-full flex items-center justify-center mx-auto mb-6`}>
                        <span className={`text-4xl font-black ${grade.color}`}>{pct}%</span>
                    </div>
                    <h2 className={`text-2xl font-bold mb-1 ${grade.color}`}>{grade.label}</h2>
                    <p className="text-slate-500 mb-6">Test submitted successfully</p>

                    <div className="bg-slate-50 rounded-2xl p-6 mb-8">
                        <div className="flex justify-between items-center mb-2">
                            <span className="text-slate-600 font-medium">Score</span>
                            <span className="font-bold text-slate-900 text-lg">{result.score} / {total}</span>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-3">
                            <div
                                className="h-3 rounded-full bg-slate-900 transition-all duration-700"
                                style={{ width: `${pct}%` }}
                            />
                        </div>
                    </div>

                    <button onClick={() => navigate("/dashboard")}
                        className="w-full bg-slate-900 text-white py-4 rounded-2xl font-bold hover:bg-black transition-all">
                        Back to Dashboard
                    </button>
                </div>
            </div>
        );
    }

    /* ── ACTIVE TEST ── */
    const q = testData.questions[currentQ];

    return (
        <div className="min-h-screen bg-gradient-to-br from-[#c9d6ff] to-[#e2e2e2] font-sans">
            {/* Sticky header with timer */}
            <div className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200 shadow-sm">
                <div className="max-w-3xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                        <h1 className="font-bold text-slate-900 truncate text-sm sm:text-base">{testData.testTitle}</h1>
                    </div>

                    {/* Progress */}
                    <div className="hidden sm:flex items-center gap-2 flex-1 max-w-xs mx-4">
                        <div className="flex-1 bg-slate-200 rounded-full h-2">
                            <div className="h-2 rounded-full bg-slate-900 transition-all" style={{ width: `${progress}%` }} />
                        </div>
                        <span className="text-xs font-bold text-slate-500 whitespace-nowrap">{answered}/{total}</span>
                    </div>

                    {/* Timer */}
                    <div className={`flex items-center gap-2 px-4 py-1.5 rounded-xl font-mono font-bold text-lg
                        ${isUrgent ? "bg-red-100 text-red-600 animate-pulse" : "bg-slate-100 text-slate-900"}`}>
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {formatTime(timeLeft)}
                    </div>
                </div>
            </div>

            <main className="max-w-3xl mx-auto px-6 py-10 space-y-6">
                {/* Question nav dots */}
                <div className="flex flex-wrap gap-2">
                    {testData.questions.map((_, i) => (
                        <button
                            key={i}
                            onClick={() => setCurrentQ(i)}
                            className={`w-9 h-9 rounded-lg text-xs font-bold transition-all
                                ${i === currentQ
                                    ? "bg-slate-900 text-white shadow-lg scale-110"
                                    : answers[testData.questions[i].questionId]
                                        ? "bg-green-500 text-white"
                                        : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
                                }`}
                        >
                            {i + 1}
                        </button>
                    ))}
                </div>

                {/* Question card */}
                <div className="bg-white rounded-3xl shadow-lg border border-slate-100 overflow-hidden">
                    <div className="bg-slate-900 px-8 py-5">
                        <p className="text-slate-400 text-xs font-semibold uppercase tracking-widest mb-1">
                            Question {currentQ + 1} of {total}
                        </p>
                        <p className="text-white font-semibold text-lg leading-relaxed">{q.questionText}</p>
                    </div>

                    <div className="p-6 space-y-3">
                        {[
                            { key: "A", value: q.optionA },
                            { key: "B", value: q.optionB },
                            { key: "C", value: q.optionC },
                            { key: "D", value: q.optionD },
                        ].map(({ key, value }) => {
                            const isSelected = answers[q.questionId] === value;
                            return (
                                <button
                                    key={key}
                                    onClick={() => setAnswers({ ...answers, [q.questionId]: value })}
                                    className={`w-full text-left p-4 rounded-2xl border-2 font-medium transition-all flex items-center gap-4
                                        ${isSelected
                                            ? "border-slate-900 bg-slate-900 text-white shadow-md"
                                            : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-400 hover:bg-white"
                                        }`}
                                >
                                    <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0
                                        ${isSelected ? "bg-white text-slate-900" : "bg-slate-200 text-slate-600"}`}>
                                        {key}
                                    </span>
                                    {value}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Navigation */}
                <div className="flex items-center justify-between gap-4">
                    <button
                        onClick={() => setCurrentQ((p) => Math.max(0, p - 1))}
                        disabled={currentQ === 0}
                        className="px-6 py-3 rounded-xl font-bold border border-slate-300 text-slate-700 hover:bg-white transition-all disabled:opacity-30"
                    >
                        ← Previous
                    </button>

                    {currentQ < total - 1 ? (
                        <button
                            onClick={() => setCurrentQ((p) => Math.min(total - 1, p + 1))}
                            className="px-6 py-3 rounded-xl font-bold bg-white border border-slate-300 text-slate-900 hover:bg-slate-50 transition-all"
                        >
                            Next →
                        </button>
                    ) : (
                        <button
                            onClick={() => handleSubmit(false)}
                            className="px-8 py-3 rounded-xl font-bold bg-slate-900 text-white hover:bg-black transition-all shadow-lg"
                        >
                            Submit Test ✓
                        </button>
                    )}
                </div>

                {/* Submit button always visible at bottom if all answered */}
                {answered === total && currentQ < total - 1 && (
                    <div className="flex justify-center pt-2">
                        <button
                            onClick={() => handleSubmit(false)}
                            className="px-10 py-3.5 rounded-xl font-bold bg-green-600 text-white hover:bg-green-700 transition-all shadow-lg"
                        >
                            All answered — Submit Test ✓
                        </button>
                    </div>
                )}
            </main>
        </div>
    );
};

export default TakeTest;