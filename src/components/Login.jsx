import { useState,useEffect } from 'react';
import { login } from '../services/authService';
import { useNavigate } from 'react-router-dom';

const Login = () => {
    const [formData, setFormData] = useState({ email: '', password: '' });
    const navigate = useNavigate();

    

    useEffect(() => {
        if (localStorage.getItem('token')) {
            navigate('/dashboard');
        }
    }, [navigate]);

    // src/components/Login.jsx
    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const response = await login(formData); 
            // response should be: { token: "...", email: "...", role: "..." }
            
            localStorage.setItem('token', response.token);
            localStorage.setItem('user', JSON.stringify({
                email: response.email,
                role: response.role
            }));

            navigate('/dashboard');
        } catch (err) {
            alert("Login failed!");
        }
    };

        return (
            <div className="min-h-screen flex items-center justify-center bg-linear-to-r from-[#c9d6ff] to-[#e2e2e2] font-sans p-4">
                <div className="bg-white p-10 rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.1)] w-full max-w-md border border-white/20">
                    
                    <div className="text-center mb-10">
                        <h2 className="text-4xl font-bold text-slate-900 tracking-tight mb-2">Learnova</h2>
                        <p className="text-slate-500 font-medium">Welcome back! Please sign in.</p>
                    </div>
                    
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-2">Email Address</label>
                            <input 
                                type="email" 
                                required
                                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-slate-400 outline-none transition-all placeholder:text-slate-400"
                                placeholder="you@example.com"
                                onChange={(e) => setFormData({...formData, email: e.target.value})}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-2">Password</label>
                            <input 
                                type="password" 
                                required
                                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-slate-400 outline-none transition-all"
                                placeholder="••••••••"
                                onChange={(e) => setFormData({...formData, password: e.target.value})}
                            />
                        </div>

                        <button className="w-full bg-slate-900 hover:bg-black text-white font-bold py-4 rounded-2xl transition-all shadow-xl hover:shadow-2xl active:scale-[0.98]">
                            Sign In
                        </button>

                        <p className="text-center text-sm font-medium text-slate-500 mt-4">
                            Don't have an account?{' '}
                            <button 
                                type="button"
                                onClick={() => navigate('/register')} 
                                className="text-slate-900 font-bold hover:underline"
                            >
                                Create one
                            </button>
                        </p>
                    </form>
                </div>
            </div>
        );
    };

    export default Login;