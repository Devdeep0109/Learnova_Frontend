import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const getCorrectGeneratedValue = (question) => {
    const options = [
        question.optionA ?? question.options?.[0],
        question.optionB ?? question.options?.[1],
        question.optionC ?? question.options?.[2],
        question.optionD ?? question.options?.[3],
    ];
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

/* ─────────────────────────────────────────
   PUBLISH MODAL  (Google Meet-style popup)
───────────────────────────────────────── */
const PublishModal = ({ testId, onClose }) => {
    const [config, setConfig] = useState({ availableFrom: "", availableUntil: "", studentAccessLimit: 30 });
    const [result, setResult] = useState(null);
    const [publishing, setPublishing] = useState(false);
    const [copied, setCopied] = useState(false);

    const handlePublish = async () => {
        setPublishing(true);
        try {
            const token = localStorage.getItem("token");
            const maxParticipants = Math.max(1, Number(config.studentAccessLimit) || 1);
            const res = await axios.post(
                `http://localhost:8080/api/test/${testId}/publish`,
                {
                    availableFrom: config.availableFrom || null,
                    availableUntil: config.availableUntil || null,
                    maxParticipants,
                },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            // Build the FRONTEND join link from the token
            const frontendLink = `${window.location.origin}/join/${res.data.accessToken}`;
            setResult({ ...res.data, shareLink: frontendLink });
        } catch (err) {
            alert("Failed to publish: " + (err.response?.data?.message || "Server error"));
        } finally {
            setPublishing(false);
        }
    };

    const handleCopy = () => {
        navigator.clipboard.writeText(result.shareLink);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: "rgba(0,0,0,0.45)", backdropFilter: "blur(4px)" }}
            onClick={(e) => e.target === e.currentTarget && onClose()}
        >
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden">
                {/* Header */}
                <div className="bg-slate-900 px-8 py-6 flex items-center justify-between">
                    <div>
                        <h2 className="text-white text-xl font-bold tracking-tight">Publish Test</h2>
                        <p className="text-slate-400 text-sm mt-0.5">Generate a shareable access link</p>
                    </div>
                    <button onClick={onClose} className="text-slate-400 hover:text-white w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/10 transition-all">
                        ✕
                    </button>
                </div>

                <div className="p-8 space-y-5">
                    {!result ? (
                        <>
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-2">
                                    Available From <span className="text-slate-400 font-normal">(optional)</span>
                                </label>
                                <input
                                    type="datetime-local"
                                    className="w-full p-3 border border-slate-200 rounded-xl bg-slate-50 outline-none focus:ring-2 focus:ring-slate-400 text-sm"
                                    onChange={(e) => setConfig({ ...config, availableFrom: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-2">
                                    Available Until <span className="text-slate-400 font-normal">(optional)</span>
                                </label>
                                <input
                                    type="datetime-local"
                                    className="w-full p-3 border border-slate-200 rounded-xl bg-slate-50 outline-none focus:ring-2 focus:ring-slate-400 text-sm"
                                    onChange={(e) => setConfig({ ...config, availableUntil: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-2">No. of Students to Give Access</label>
                                <input
                                    type="number"
                                    min={1}
                                    max={500}
                                    value={config.studentAccessLimit}
                                    className="w-full p-3 border border-slate-200 rounded-xl bg-slate-50 outline-none focus:ring-2 focus:ring-slate-400 text-sm font-medium"
                                    onChange={(e) => setConfig({ ...config, studentAccessLimit: e.target.value })}
                                />
                            </div>
                            <button
                                onClick={handlePublish}
                                disabled={publishing}
                                className="w-full bg-slate-900 text-white py-3.5 rounded-xl font-bold hover:bg-black transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {publishing ? (
                                    <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Publishing...</>
                                ) : "Generate Link →"}
                            </button>
                        </>
                    ) : (
                        <div className="space-y-5">
                            <div className="flex items-center justify-center w-14 h-14 bg-green-100 rounded-full mx-auto">
                                <svg className="w-7 h-7 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                                </svg>
                            </div>
                            <p className="text-center font-bold text-slate-900 text-lg">Test Published!</p>

                            {/* Share link */}
                            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Share Link</p>
                                <p className="text-sm font-mono text-slate-800 break-all leading-relaxed">{result.shareLink}</p>
                            </div>

                            {/* Token pill */}
                            <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
                                <p className="text-xs font-semibold text-blue-500 uppercase tracking-wider mb-1">Access Token</p>
                                <p className="font-mono font-bold text-slate-900 text-xl tracking-widest">{result.accessToken}</p>
                            </div>

                            <button
                                onClick={handleCopy}
                                className={`w-full py-3.5 rounded-xl font-bold transition-all flex items-center justify-center gap-2
                                    ${copied ? "bg-green-500 text-white" : "bg-slate-900 text-white hover:bg-black"}`}
                            >
                                {copied ? "✓ Copied to Clipboard!" : "Copy Link"}
                            </button>
                            <button onClick={onClose} className="w-full py-3 rounded-xl font-semibold text-slate-400 hover:text-slate-900 transition-colors text-sm">
                                Done
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

/* ─────────────────────────────────────────
   MAIN COMPONENT
───────────────────────────────────────── */
const TestGenerator = ({ documentId,role }) => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState(null);
    const [questions, setQuestions] = useState([]);
    const [testId, setTestId] = useState(null);
    const [attemptCount, setAttemptCount] = useState(0);
    const [showPublishModal, setShowPublishModal] = useState(false);

    const intervalRef = useRef(null);

    const [formData, setFormData] = useState({
        numberOfQuestions: 10,
        focusTopic: "",
        difficulty: "MEDIUM",
        title: "",
        durationMinutes: 30,
    });

    const isTeacher = role === "FACULTY" || role === "TEACHER";
    const showAnswers = isTeacher;

    const fetchQuestions = async (id) => {
        try {
            const token = localStorage.getItem("token");
            const res = await axios.get(
                `http://localhost:8080/api/test/${id}/questions`,
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setQuestions(res.data);
            setLoading(false);
        } catch {
            setLoading(false);
            setStatus("FAILED");
        }
    };

    useEffect(() => {
        if (!loading || !testId) return;
        intervalRef.current = setInterval(async () => {
            setAttemptCount((prev) => {
                if (prev >= 60) { clearInterval(intervalRef.current); setStatus("FAILED"); setLoading(false); return prev; }
                return prev + 1;
            });
            try {
                const token = localStorage.getItem("token");
                const res = await axios.get(
                    `http://localhost:8080/api/test/${testId}/status`,
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                const s = typeof res.data === "string" ? res.data : res.data.status;
                setStatus(s);
                if (s === "READY") { clearInterval(intervalRef.current); fetchQuestions(testId); }
                if (s === "FAILED") { clearInterval(intervalRef.current); setLoading(false); }
            } catch (err) { console.error("Polling error:", err); }
        }, 3000);
        return () => clearInterval(intervalRef.current);
    }, [loading, testId]);

    useEffect(() => {
        if (role !== "SELF_USER" || status !== "READY" || !testId || questions.length === 0) return;

        navigate(`/test/${testId}/attempt`, {
            state: {
                selfTest: true,
                testData: {
                    testId,
                    testTitle: formData.title,
                    durationMinutes: formData.durationMinutes,
                    questions,
                },
            },
        });
    }, [role, status, testId, questions, formData.title, formData.durationMinutes, navigate]);

    const handleGenerate = async (e) => {
        e.preventDefault();
        try {
            setLoading(true); setStatus("CREATED"); setAttemptCount(0);
            const token = localStorage.getItem("token");
            const res = await axios.post(
                "http://localhost:8080/api/test/generate",
                { ...formData, documentId: Number(documentId) },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setTestId(res.data.testId);
        } catch (err) {
            alert("Generation failed: " + (err.response?.data || "Server error"));
            setLoading(false);
        }
    };

    /* FAILED */
    if (status === "FAILED") return (
        <div className="bg-white p-20 rounded-3xl shadow-xl text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
            </div>
            <h3 className="text-2xl font-bold text-red-600 mb-2">Generation Failed</h3>
            <p className="text-slate-500 mb-6">Something went wrong. Please try again.</p>
            <button onClick={() => { setStatus(null); setLoading(false); setAttemptCount(0); setTestId(null); }}
                className="bg-slate-900 text-white px-8 py-3 rounded-xl font-bold hover:bg-black transition-all">
                Try Again
            </button>
        </div>
    );

    /* LOADING */
    if (loading) {
        const label = { CREATED: "Initialising...", GENERATING: "AI is crafting questions..." }[status] || status;
        return (
            <div className="bg-white p-20 rounded-3xl shadow-xl text-center space-y-6">
                <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
                <h3 className="text-2xl font-bold text-slate-900">{label}</h3>
                <p className="text-slate-500">This usually takes 10–30 seconds.</p>
                <div className="text-sm text-slate-400">
                    Status: <span className="font-bold text-blue-600">{status}</span>
                    <span className="mx-2">·</span>Attempt {attemptCount}/60
                </div>
            </div>
        );
    }

    /* READY — QUESTIONS */
    if (status === "READY" && questions.length > 0  && role !== "SELF_USER") return (
        <>
            {showPublishModal && <PublishModal testId={testId} onClose={() => setShowPublishModal(false)} />}

            <div className="space-y-6">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div>
                        <h2 className="text-3xl font-bold text-slate-900">{formData.title}</h2>
                        <p className="text-slate-500 mt-1">{questions.length} questions · {formData.durationMinutes} min · {formData.difficulty}</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="bg-green-100 text-green-700 text-sm font-bold px-4 py-2 rounded-full">✓ Ready</span>
                        {role === "FACULTY" ? (
                            <button
                                onClick={() => setShowPublishModal(true)}
                                className="flex items-center gap-2 bg-slate-900 text-white px-5 py-2.5 rounded-xl font-bold text-sm hover:bg-black transition-all shadow-lg active:scale-[0.98]"
                            >
                                Publish & Share
                            </button>
                        ) : (
                            <button
                                onClick={() => alert("Start Test feature coming next")}
                                className="flex items-center gap-2 bg-green-600 text-white px-5 py-2.5 rounded-xl font-bold text-sm hover:bg-green-700 transition-all shadow-lg active:scale-[0.98]"
                            >
                                Start Test
                            </button>
                        )}
                    </div>
                </div>

                {questions.map((q, index) => (
                    <div key={index} className="bg-white p-6 rounded-2xl shadow-md border border-slate-100">
                        <p className="font-bold text-slate-900 mb-4">{index + 1}. {q.question}</p>
                        <div className="space-y-2">
                            {q.options.map((opt, i) => {
                                const isCorrect = showAnswers && opt === getCorrectGeneratedValue(q);
                                return (
                                    <div key={i} className={`p-3 border rounded-xl text-sm font-medium flex items-center gap-3
                                        ${isCorrect ? "bg-green-50 border-green-300 text-green-800" : "bg-slate-50 border-slate-200 text-slate-700"}`}>
                                        <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0
                                            ${isCorrect ? "bg-green-500 text-white" : "bg-slate-200 text-slate-600"}`}>
                                            {["A", "B", "C", "D"][i]}
                                        </span>
                                        {opt}
                                        {isCorrect && (
                                            <span className="ml-auto text-xs font-bold text-green-600 bg-green-100 px-2 py-0.5 rounded-full">
                                                Correct answer
                                            </span>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                        {showAnswers && (q.explanation || q.explaination) && (
                            <div className="mt-4 bg-blue-50 border border-blue-100 rounded-xl p-4">
                                <p className="text-xs font-bold text-blue-600 uppercase tracking-wider mb-1">Explanation</p>
                                <p className="text-sm text-slate-700 leading-relaxed">{q.explanation || q.explaination}</p>
                            </div>
                        )}
                        {q.difficulty && <p className="text-xs text-slate-400 mt-3 font-medium uppercase tracking-wide">Difficulty: {q.difficulty}</p>}
                    </div>
                ))}
            </div>
        </>
    );

    /* FORM */
    return (
        <form onSubmit={handleGenerate} className="bg-white p-10 rounded-3xl shadow-xl space-y-6">
            <div>
                <h3 className="text-2xl font-bold text-slate-900">Test Configuration</h3>
                <p className="text-slate-500 text-sm mt-1">Document ID: <span className="font-mono font-bold">{documentId}</span></p>
            </div>
            <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Test Title</label>
                <input required placeholder="e.g. Chapter 5 – Photosynthesis Quiz"
                    className="w-full p-4 border border-slate-200 rounded-xl bg-slate-50 outline-none focus:ring-2 focus:ring-slate-400"
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })} />
            </div>
            <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Focus Topic <span className="text-slate-400 font-normal">(optional)</span></label>
                <input placeholder="e.g. SaaS, IaaS; PaaS | cloud deployment"
                    className="w-full p-4 border border-slate-200 rounded-xl bg-slate-50 outline-none focus:ring-2 focus:ring-slate-400"
                    onChange={(e) => setFormData({ ...formData, focusTopic: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">No. of Questions</label>
                    <input type="number" min={1} max={50} value={formData.numberOfQuestions}
                        className="w-full p-4 border border-slate-200 rounded-xl bg-slate-50 outline-none focus:ring-2 focus:ring-slate-400"
                        onChange={(e) => setFormData({ ...formData, numberOfQuestions: parseInt(e.target.value) })} />
                </div>
                <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Difficulty</label>
                    <select value={formData.difficulty}
                        className="w-full p-4 border border-slate-200 rounded-xl bg-slate-50 outline-none focus:ring-2 focus:ring-slate-400"
                        onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}>
                        <option value="EASY">Easy</option>
                        <option value="MEDIUM">Medium</option>
                        <option value="HARD">Hard</option>
                    </select>
                </div>
            </div>
            <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Duration (minutes)</label>
                <input type="number" min={5} max={180} value={formData.durationMinutes}
                    className="w-full p-4 border border-slate-200 rounded-xl bg-slate-50 outline-none focus:ring-2 focus:ring-slate-400"
                    onChange={(e) => setFormData({ ...formData, durationMinutes: parseInt(e.target.value) })} />
            </div>
            <button type="submit" className="w-full bg-slate-900 text-white py-4 rounded-xl font-bold text-lg hover:bg-black transition-all shadow-lg active:scale-[0.98]">
                Generate Test ✦
            </button>
        </form>
    );
};

export default TestGenerator;
