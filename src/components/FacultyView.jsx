import { useEffect, useMemo, useState } from "react";
import axios from "axios";

const API_BASE = "http://localhost:8080/api/faculty";

const authHeaders = () => ({
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const fmtDate = (value) => {
    if (!value) return "Not set";
    const date = Array.isArray(value)
        ? new Date(value[0], value[1] - 1, value[2], value[3] || 0, value[4] || 0, value[5] || 0)
        : new Date(value);

    if (Number.isNaN(date.getTime())) return "Not set";

    return date.toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

const pct = (score, total) => {
    if (!total) return 0;
    return Math.round((Number(score || 0) / Number(total)) * 100);
};

const scoreTone = (percent) => {
    if (percent >= 80) return "text-green-600 bg-green-50 border-green-100";
    if (percent >= 50) return "text-blue-600 bg-blue-50 border-blue-100";
    return "text-red-600 bg-red-50 border-red-100";
};

const statusTone = (status) => {
    const normalized = String(status || "").toUpperCase();
    if (normalized === "ACTIVE" || normalized === "PUBLISHED") return "bg-green-50 text-green-700 border-green-100";
    if (normalized === "EXPIRED" || normalized === "CLOSED") return "bg-slate-100 text-slate-600 border-slate-200";
    if (normalized === "UPCOMING") return "bg-blue-50 text-blue-700 border-blue-100";
    return "bg-slate-50 text-slate-600 border-slate-200";
};

const FacultyView = () => {
    const [sessions, setSessions] = useState([]);
    const [selectedSessionId, setSelectedSessionId] = useState(null);
    const [details, setDetails] = useState(null);
    const [loadingSessions, setLoadingSessions] = useState(true);
    const [loadingDetails, setLoadingDetails] = useState(false);
    const [sessionsError, setSessionsError] = useState("");
    const [detailsError, setDetailsError] = useState("");
    const [emailStatus, setEmailStatus] = useState("");
    const [sendingEmail, setSendingEmail] = useState(false);

    useEffect(() => {
        const loadSessions = async () => {
            try {
                const res = await axios.get(`${API_BASE}/sessions`, authHeaders());
                const nextSessions = Array.isArray(res.data) ? res.data : [];
                setSessions(nextSessions);
                setSessionsError("");

            } catch (err) {
                console.error("Failed to load faculty sessions:", err);
                setSessions([]);
                setSessionsError("Could not load published sessions.");
            } finally {
                setLoadingSessions(false);
            }
        };

        loadSessions();
    }, []);

    useEffect(() => {
        if (!selectedSessionId) {
            setDetails(null);
            return;
        }

        const loadDetails = async () => {
            setLoadingDetails(true);
            setDetailsError("");
            setEmailStatus("");
            setDetails(null);

            try {
                const res = await axios.get(
                    `${API_BASE}/sessions/${selectedSessionId}/results`,
                    authHeaders()
                );
                setDetails(res.data);
            } catch (err) {
                console.error("Failed to load session results:", err);
                setDetails(null);
                setDetailsError("Could not load results for this session.");
            } finally {
                setLoadingDetails(false);
            }
        };

        loadDetails();
    }, [selectedSessionId]);

    const selectedSession = useMemo(
        () => sessions.find((session) => session.sessionId === selectedSessionId),
        [sessions, selectedSessionId]
    );

    const stats = details?.statistics;
    const students = details?.students || [];

    const sendReport = async () => {
        if (!selectedSessionId) return;

        setSendingEmail(true);
        setEmailStatus("");

        try {
            const res = await axios.get(`${API_BASE}/test-email/${selectedSessionId}`, authHeaders());
            setEmailStatus(res.data || "Report sent successfully.");
            setDetails((current) => current ? { ...current, reportSent: true } : current);
        } catch (err) {
            console.error("Failed to send session report:", err);
            setEmailStatus("Could not send report email.");
        } finally {
            setSendingEmail(false);
        }
    };

    return (
        <section className="space-y-6">
            <header>
                <h2 className="text-3xl font-bold text-slate-900">Faculty Dashboard</h2>
                <p className="text-slate-500 mt-1">
                    Published test sessions, participation, and student scores.
                </p>
            </header>

            {loadingSessions && (
                <div className="bg-white p-5 rounded-xl shadow border text-slate-500">
                    Loading published sessions...
                </div>
            )}

            {!loadingSessions && sessionsError && (
                <div className="bg-red-50 border border-red-200 text-red-700 p-5 rounded-xl font-medium">
                    {sessionsError}
                </div>
            )}

            {!loadingSessions && !sessionsError && sessions.length === 0 && (
                <div className="bg-white p-6 rounded-xl shadow border text-slate-500">
                    No published sessions yet.
                </div>
            )}

            {!loadingSessions && !sessionsError && sessions.length > 0 && (
                <div className="space-y-6">
                    <div className="grid sm:grid-cols-2 gap-4">
                        {sessions.map((session) => {
                            const active = session.sessionId === selectedSessionId;
                            return (
                                <button
                                    key={session.sessionId}
                                    type="button"
                                    onClick={() => setSelectedSessionId(session.sessionId)}
                                    className={`w-full bg-white p-5 rounded-xl shadow border text-left transition-all active:scale-[0.99] ${
                                        active
                                            ? "border-slate-900 ring-2 ring-slate-900/10"
                                            : "border-slate-100 hover:border-slate-300 hover:shadow-lg"
                                    }`}
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <p className="font-bold text-slate-900 truncate">{session.testTitle}</p>
                                            <p className="text-xs text-slate-400 mt-1">Session #{session.sessionId}</p>
                                        </div>
                                        {session.status && (
                                            <span className={`text-[11px] font-bold px-2 py-1 rounded-full border ${statusTone(session.status)}`}>
                                                {session.status}
                                            </span>
                                        )}
                                    </div>
                                    <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                                        <div>
                                            <p className="text-xs font-semibold text-slate-400 uppercase">Students</p>
                                            <p className="font-bold text-slate-800">{session.studentsAttempted ?? 0}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs font-semibold text-slate-400 uppercase">Test ID</p>
                                            <p className="font-bold text-slate-800">{session.testId}</p>
                                        </div>
                                    </div>
                                    <p className="text-xs text-slate-500 mt-4">
                                        {fmtDate(session.availableFrom)} - {fmtDate(session.availableUntil)}
                                    </p>
                                    <span className="mt-4 inline-flex bg-slate-900 text-white px-4 py-2 rounded-xl text-sm font-bold">
                                        {active ? "Dashboard Open" : "View Dashboard"}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    {!selectedSessionId && (
                        <div className="bg-white rounded-xl shadow border border-slate-100 p-8 text-center">
                            <p className="font-bold text-slate-900">Select a test session</p>
                            <p className="text-sm text-slate-500 mt-1">Click View Dashboard to see statistics and student scores.</p>
                        </div>
                    )}

                    {selectedSessionId && (
                    <div className="bg-white rounded-xl shadow border border-slate-100 overflow-hidden">
                        <div className="p-6 border-b border-slate-100">
                            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                                <div>
                                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                                        Session Results
                                    </p>
                                    <h3 className="text-2xl font-bold text-slate-900 mt-1">
                                        {details?.testTitle || selectedSession?.testTitle || "Selected session"}
                                    </h3>
                                    <p className="text-sm text-slate-500 mt-1">
                                        {fmtDate(details?.availableFrom || selectedSession?.availableFrom)} - {fmtDate(details?.availableUntil || selectedSession?.availableUntil)}
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={sendReport}
                                    disabled={sendingEmail || loadingDetails}
                                    className="bg-slate-900 text-white px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-black transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {sendingEmail ? "Sending..." : details?.reportSent ? "Resend Report" : "Email Report"}
                                </button>
                            </div>

                            {emailStatus && (
                                <p className={`mt-3 text-sm font-semibold ${emailStatus.includes("Could not") ? "text-red-600" : "text-green-600"}`}>
                                    {emailStatus}
                                </p>
                            )}
                        </div>

                        {loadingDetails && (
                            <div className="p-6 text-slate-500">Loading student scores...</div>
                        )}

                        {!loadingDetails && detailsError && (
                            <div className="m-6 bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl font-medium">
                                {detailsError}
                            </div>
                        )}

                        {!loadingDetails && !detailsError && details && (
                            <div className="p-6 space-y-6">
                                <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
                                    {[
                                        { label: "Attempted", value: stats?.studentsAttempted ?? students.length },
                                        { label: "Average", value: stats?.averageScore?.toFixed ? stats.averageScore.toFixed(1) : (stats?.averageScore ?? 0) },
                                        { label: "Highest", value: stats?.highestScore ?? 0 },
                                        { label: "Lowest", value: stats?.lowestScore ?? 0 },
                                        { label: "Questions", value: stats?.totalQuestions ?? 0 },
                                        { label: "Marks", value: stats?.totalMarks ?? 0 },
                                    ].map(({ label, value }) => (
                                        <div key={label} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                                            <p className="text-2xl font-black text-slate-900">{value}</p>
                                            <p className="text-xs font-semibold text-slate-500 uppercase mt-1">{label}</p>
                                        </div>
                                    ))}
                                </div>

                                <div className="rounded-xl border border-slate-100 overflow-x-auto">
                                    <div className="min-w-[620px]">
                                        <div className="grid grid-cols-[1.5fr_0.7fr_0.7fr_0.9fr] gap-3 bg-slate-50 px-4 py-3 text-xs font-bold text-slate-500 uppercase">
                                            <span>Student</span>
                                            <span>Score</span>
                                            <span>Attempt</span>
                                            <span>Submitted</span>
                                        </div>

                                        {students.length === 0 && (
                                            <p className="px-4 py-6 text-slate-500">No students have attempted this session yet.</p>
                                        )}

                                        {students.map((student) => {
                                            const total = student.totalMarks ?? stats?.totalMarks ?? stats?.totalQuestions;
                                            const percent = pct(student.score, total);
                                            return (
                                                <div
                                                    key={`${student.studentId}-${student.attemptNumber}-${student.submittedAt}`}
                                                    className="grid grid-cols-[1.5fr_0.7fr_0.7fr_0.9fr] gap-3 px-4 py-4 border-t border-slate-100 items-center text-sm"
                                                >
                                                    <div className="min-w-0">
                                                        <p className="font-semibold text-slate-900 truncate">{student.studentEmail}</p>
                                                        <p className="text-xs text-slate-400">ID: {student.studentId}</p>
                                                    </div>
                                                    <div>
                                                        <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-bold ${scoreTone(percent)}`}>
                                                            {student.score ?? 0}/{total ?? 0}
                                                        </span>
                                                    </div>
                                                    <p className="font-semibold text-slate-700">#{student.attemptNumber}</p>
                                                    <p className="text-xs text-slate-500">{fmtDate(student.submittedAt)}</p>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                    )}
                </div>
            )}
        </section>
    );
};

export default FacultyView;
