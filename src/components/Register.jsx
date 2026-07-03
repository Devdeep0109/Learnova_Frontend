// src/components/Register.jsx
import { useState } from 'react';
import { register } from '../services/authService';
import { useNavigate } from 'react-router-dom';

const Register = () => {
    const [formData, setFormData] = useState({
        email: '',
        password: '',
        role: 'STUDENT'
    });
    const [alert, setAlert] = useState(null);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setAlert(null);
        try {
            await register(formData);
            setAlert({
                type: 'success',
                message: 'Registration successful! Redirecting you to login...'
            });
            setTimeout(() => navigate('/login'), 900);
        } catch (err) {
            const serverMessage = typeof err.response?.data === 'string'
                ? err.response.data
                : err.response?.data?.message;
            const isExistingEmail = err.response?.status === 409
                || /already|exist|duplicate/i.test(serverMessage || '');

            setAlert({
                type: 'error',
                message: isExistingEmail
                    ? 'This email is already registered. Please log in or use a different email.'
                    : serverMessage || 'Registration failed. Please check your details and try again.'
            });
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-linear-to-r from-[#c9d6ff] to-[#e2e2e2] font-sans p-4">
            <div className="bg-white p-10 rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.1)] w-full max-w-md border border-white/20">
                
                <div className="text-center mb-10">
                    <h2 className="text-4xl font-bold text-slate-900 tracking-tight mb-2">Learnova</h2>
                    <p className="text-slate-500 font-medium">Create your professional account</p>
                </div>
                
                <form onSubmit={handleSubmit} className="space-y-6">
                    {alert && (
                        <div
                            className={`rounded-2xl border px-4 py-3 text-sm font-semibold ${
                                alert.type === 'success'
                                    ? 'bg-green-50 border-green-200 text-green-700'
                                    : 'bg-red-50 border-red-200 text-red-700'
                            }`}
                            role="alert"
                        >
                            {alert.message}
                        </div>
                    )}

                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-2">Email Address</label>
                        <input 
                            type="email" 
                            required
                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-slate-400 focus:border-transparent outline-none transition-all placeholder:text-slate-400"
                            placeholder="you@example.com"
                            onChange={(e) => {
                                setAlert(null);
                                setFormData({...formData, email: e.target.value});
                            }}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-2">Password</label>
                        <input 
                            type="password" 
                            required
                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-slate-400 focus:border-transparent outline-none transition-all"
                            placeholder="••••••••"
                            onChange={(e) => {
                                setAlert(null);
                                setFormData({...formData, password: e.target.value});
                            }}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-2">Select Role</label>
                        <select 
                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-slate-400 outline-none cursor-pointer text-slate-600 font-medium"
                            onChange={(e) => {
                                setAlert(null);
                                setFormData({...formData, role: e.target.value});
                            }}
                        >
                            <option value="STUDENT">Student</option>
                            <option value="SELF_USER">Self User</option>
                            <option value="FACULTY">Faculty</option>
                        </select>
                    </div>

                    <button className="w-full bg-slate-900 hover:bg-black text-white font-bold py-4 rounded-2xl transition-all shadow-xl hover:shadow-2xl active:scale-[0.98]">
                        Get Started
                    </button>

                    <p className="text-center text-sm font-medium text-slate-500 mt-4">
                        Joined us before?{' '}
                        <button 
                            type="button"
                            onClick={() => navigate('/login')} 
                            className="text-slate-900 font-bold hover:underline"
                        >
                            Log in
                        </button>
                    </p>
                </form>
            </div>
        </div>
    );
};

export default Register;
