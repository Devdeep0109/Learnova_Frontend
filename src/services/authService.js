import axios from 'axios';

const API_URL = 'http://localhost:8080/auth';

export const register = async (userData) => {
    // userData matches RegisterRequestDto: { email, password, role }
    const response = await axios.post(`${API_URL}/register`, userData);
    return response.data;
};

export const login = async (loginData) => {
    // loginData matches LoginRequestDto: { email, password }
    const response = await axios.post(`${API_URL}/login`, loginData);
    if (response.data.token) {
        localStorage.setItem('token', response.data.token);
    }
    return response.data;
};