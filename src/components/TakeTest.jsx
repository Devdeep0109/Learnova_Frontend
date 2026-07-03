import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation, useParams, useNavigate } from "react-router-dom";
import axios from "axios";

const getGeneratedOptions = (question) => [
    question.optionA ?? question.options?.[0],
    question.optionB ?? question.options?.[1],
    question.optionC ?? question.options?.[2],
    question.optionD ?? question.options?.[3],
];

const getGeneratedCorrectValue = (question) => {
    const options = getGeneratedOptions(question);
    const raw = question.correctOption
        ?? question.correctAnswer
        ?? question.correctAnswerText
        ?? question.answer
        ?? question.correct
        ?? question.correct_option
        ?? question.correct_answer;

    if (raw === null || raw === undefined || raw === "") return "";

    const value = typeof raw === "object"
        ? raw.value ?? raw.text ?? raw.answer ?? raw.option ?? raw.key
        : raw;
    const normalized = String(value).trim();
    const compact = normalized.toUpperCase().replace(/[^A-Z0-9]/g, "");
    const optionIndexByKey = {
        A: 0, OPTIONA: 0, OPTA: 0, 1: 0,
        B: 1, OPTIONB: 1, OPTB: 1, 2: 1,
        C: 2, OPTIONC: 2, OPTC: 2, 3: 2,
        D: 3, OPTIOND: 3, OPTD: 3, 4: 3,
    };

    if (optionIndexByKey[compact] !== undefined) {
        return options[optionIndexByKey[compact]] || "";
    }

    const prefixedKey = normalized.match(/^\s*([A-D])[\s).:-]/i)?.[1]?.toUpperCase();
    if (prefixedKey && optionIndexByKey[prefixedKey] !== undefined) {
        return options[optionIndexByKey[prefixedKey]] || "";
    }

    const matchedOption = options.find((option) =>
        option !== undefined && String(option).trim().toLowerCase() === normalized.toLowerCase()
    );

    return matchedOption ?? normalized;
};

const normalizeGeneratedQuestion = (question, index) => ({
    questionId: question.questionId ?? question.id ?? `generated-${index}`,
    questionText: question.questionText ?? question.question,
    optionA: getGeneratedOptions(question)[0],
    optionB: getGeneratedOptions(question)[1],
    optionC: getGeneratedOptions(question)[2],
    optionD: getGeneratedOptions(question)[3],
    correctOption: getGeneratedCorrectValue(question) ?? question.correctOption,
    explanation: question.explanation || question.explaination || question.correctExplanation || "",
});

const getSelectedOptionKey = (question, selectedValue) => {
    const options = [
        { key: "A", value: question.optionA },
        { key: "B", value: question.optionB },
        { key: "C", value: question.optionC },
        { key: "D", value: question.optionD },
    ];

    return options.find((option) => option.value === selectedValue)?.key || selectedValue;
};

const saveSelfResult = ({ testData, answers, score }) => {
    const attempt = {
        attemptId: `self-${Date.now()}`,
        testTitle: testData.testTitle,
        score,
        totalQuestions: testData.questions.length,
        durationMinutes: testData.durationMinutes,
        endTime: new Date().toISOString(),
        answers: testData.questions.map((q) => ({
            questionId: q.questionId,
            questionText: q.questionText,
            optionA: q.optionA,
            optionB: q.optionB,
            optionC: q.optionC,
            optionD: q.optionD,
            selectedOption: answers[q.questionId] || "",
            correctOption: q.correctOption,
            correct: answers[q.questionId] === q.correctOption,
            explanation: q.explanation,
        })),
    };

    const existing = JSON.parse(localStorage.getItem("selfResults") || "[]");
    localStorage.setItem("selfResults", JSON.stringify([attempt, ...existing]));
};

const getJoinTokenFromPath = (value = "") => {
    const input = decodeURIComponent(value).trim();
    const joinMatch = input.match(/(?:^|\/)join\/([^/?#]+)/i);
    return joinMatch?.[1] || input.split("/").filter(Boolean).pop() || "";
};

const TakeTest = () => {
    const params = useParams(); // routes: /join/:token, /join/*, or /test/:testId/attempt
    const token = params.token || getJoinTokenFromPath(params["*"]);
    const { testId } = params;
    const location = useLocation();
    const navigate = useNavigate();
    const selfTestState = location.state?.selfTest ? location.state.testData : null;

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
                navigate(`/login?redirect=${token ? `/join/${token}` : `/test/${testId}/attempt`}`);
                return;
            }
            if (selfTestState) {
                setTestData({
                    testTitle: selfTestState.testTitle || "Generated Test",
                    durationMinutes: selfTestState.durationMinutes || 30,
                    questions: (selfTestState.questions || []).map(normalizeGeneratedQuestion),
                });
                setTimeLeft((selfTestState.durationMinutes || 30) * 60);
                setPhase("ready");
                return;
            }

            if (!token) {
                setErrorMsg("This test attempt was opened without generated test data.");
                setPhase("error");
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
    }, [token, testId, selfTestState, navigate]);

    /* ── COUNTDOWN TIMER ── */
    const handleSubmit = useCallback(async (auto = false) => {
        if (phase !== "active" && !auto) return;
        clearInterval(timerRef.current);
        setPhase("submitting");

        try {
            if (selfTestState) {
                const questions = testData?.questions || [];
                const score = questions.reduce((sum, q) => (
                    answers[q.questionId] === q.correctOption ? sum + 1 : sum
                ), 0);

                saveSelfResult({ testData, answers, score });
                setResult({ score, selfReview: true });
                setPhase("done");
                return;
            }

            const jwtToken = localStorage.getItem("token");
            const keyedAnswers = Object.fromEntries(
                Object.entries(answers).map(([questionId, selectedValue]) => {
                    const question = testData?.questions?.find((q) => String(q.questionId) === String(questionId));
                    return [questionId, question ? getSelectedOptionKey(question, selectedValue) : selectedValue];
                })
            );
            const answersPayload = { answers: keyedAnswers };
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
    }, [phase, answers, selfTestState, testData]);

    const hasTimer = timeLeft !== null;

    useEffect(() => {
        if (phase !== "active" || !hasTimer) return;

        timerRef.current = setInterval(() => {
            setTimeLeft((t) => {
                if (t <= 1) { clearInterval(timerRef.current); handleSubmit(true); return 0; }
                return t - 1;
            });
        }, 1000);

        return () => clearInterval(timerRef.current);
    }, [phase, hasTimer, handleSubmit]);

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
                <div className="bg-white rounded-3xl shadow-2xl p-12 max-w-3xl w-full text-center">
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

                    {result.selfReview && (
                        <div className="text-left space-y-4 mb-8">
                            <h3 className="text-xl font-bold text-slate-900">Review Answers</h3>
                            {testData.questions.map((q, index) => {
                                const selected = answers[q.questionId];
                                const isCorrect = selected === q.correctOption;
                                const options = [
                                    { key: "A", value: q.optionA },
                                    { key: "B", value: q.optionB },
                                    { key: "C", value: q.optionC },
                                    { key: "D", value: q.optionD },
                                ];
                                const correctOption = options.find((option) => option.value === q.correctOption);

                                return (
                                    <div key={q.questionId} className="border border-slate-200 rounded-2xl p-5 bg-slate-50">
                                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">
                                            Question {index + 1} · {isCorrect ? "Correct" : selected ? "Wrong" : "Skipped"}
                                        </p>
                                        <p className="font-semibold text-slate-900 mb-3">{q.questionText}</p>
                                        <div className="space-y-2">
                                            {options.map(({ key, value }) => {
                                                const isRightOption = value === q.correctOption;
                                                const isSelected = value === selected;
                                                return (
                                                    <div
                                                        key={key}
                                                        className={`flex items-center gap-3 rounded-xl border p-3 text-sm font-medium ${
                                                            isRightOption
                                                                ? "bg-green-50 border-green-300 text-green-800"
                                                                : isSelected
                                                                    ? "bg-red-50 border-red-300 text-red-800"
                                                                    : "bg-white border-slate-200 text-slate-600"
                                                        }`}
                                                    >
                                                        <span className="w-6 h-6 rounded-full bg-white border border-current flex items-center justify-center text-xs font-bold shrink-0">
                                                            {key}
                                                        </span>
                                                        <span className="flex-1">{value}</span>
                                                        {isRightOption && <span className="text-xs font-bold">Correct answer</span>}
                                                        {isSelected && !isRightOption && <span className="text-xs font-bold">Your answer</span>}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                        <div className="mt-4 bg-green-50 border border-green-100 rounded-xl p-4">
                                            <p className="text-xs font-bold text-green-600 uppercase tracking-wider mb-1">Correct answer</p>
                                            <p className="text-sm font-semibold text-slate-800">
                                                {correctOption ? `${correctOption.key}. ` : ""}{q.correctOption || "Not available"}
                                            </p>
                                        </div>
                                        {q.explanation && (
                                            <div className="mt-3 bg-blue-50 border border-blue-100 rounded-xl p-4">
                                                <p className="text-xs font-bold text-blue-600 uppercase tracking-wider mb-1">Explanation</p>
                                                <p className="text-sm text-slate-700 leading-relaxed">{q.explanation}</p>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}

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
