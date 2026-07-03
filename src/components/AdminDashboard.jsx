import { useEffect, useState } from "react";
import axios from "axios";

const AdminDashboard = () => {
    const [tests, setTests] = useState([]);
    const [selectedTest, setSelectedTest] = useState(null);
    const [attempts, setAttempts] = useState([]);

    useEffect(() => {
        const fetchTests = async () => {
            const token = localStorage.getItem("token");

            const res = await axios.get("http://localhost:8080/api/admin/tests", {
                headers: { Authorization: `Bearer ${token}` }
            });

            setTests(res.data);
        };

        fetchTests();
    }, []);

    const loadAttempts = async (testId) => {
        const token = localStorage.getItem("token");

        const res = await axios.get(
            `http://localhost:8080/api/admin/tests/${testId}/attempts`,
            { headers: { Authorization: `Bearer ${token}` } }
        );

        setAttempts(res.data);
        setSelectedTest(testId);
    };

    return (
        <div className="space-y-6">
            <h2 className="text-3xl font-bold text-slate-900">Admin Dashboard</h2>

            {/* TEST LIST */}
            <div className="space-y-3">
                {tests.map(t => (
                    <div
                        key={t.testId}
                        onClick={() => loadAttempts(t.testId)}
                        className="bg-white p-5 rounded-xl shadow border cursor-pointer hover:shadow-lg"
                    >
                        <p className="font-bold">{t.title}</p>
                        <p className="text-sm text-slate-500">
                            Created by: {t.createdBy}
                        </p>
                        <p className="text-sm">Attempts: {t.totalAttempts}</p>
                    </div>
                ))}
            </div>

            {/* ATTEMPTS */}
            {selectedTest && (
                <div className="mt-6">
                    <h3 className="text-xl font-bold mb-3">Attempts</h3>

                    {attempts.map((a, i) => (
                        <div key={i} className="p-3 border rounded-lg mb-2">
                            <p>{a.studentEmail}</p>
                            <p>Score: {a.score}</p>
                            <p className="text-xs text-slate-400">
                                Attempt #{a.attemptNumber}
                            </p>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default AdminDashboard;