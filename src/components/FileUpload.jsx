import { useState } from 'react';
import axios from 'axios';

const FileUpload = ({ onUploadSuccess }) => {
    const [file, setFile] = useState(null);
    const [isUploading, setIsUploading] = useState(false);

    const handleFileChange = (e) => {
        setFile(e.target.files[0]);
    };

    const handleUpload = async (e) => {
        e.preventDefault();
        if (!file) return alert("Please select a file first!");

        const formData = new FormData();
        formData.append('file', file);

        setIsUploading(true);
        try {
            const token = localStorage.getItem('token');
            const response = await axios.post('http://localhost:8080/api/documents/upload', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                    'Authorization': `Bearer ${token}`
                }
            });
            
            // Extract from the DocumentUploadResponse object
            const docId = response.data.documentId;
            setFile(null);
            onUploadSuccess(docId);
        } catch (err) {
            alert("Upload failed: " + (err.response?.data || "Server Error"));
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <div className="bg-white p-10 rounded-3xl shadow-xl border border-slate-100">
            <div 
                className="border-2 border-dashed border-slate-200 rounded-2xl p-12 text-center hover:bg-slate-50 transition-all cursor-pointer"
                onClick={() => document.getElementById('file-input').click()}
            >
                <input id="file-input" type="file" hidden onChange={handleFileChange} />
                <div className="text-slate-400 mb-4">
                    <svg className="w-12 h-12 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                </div>
                <p className="text-slate-600 font-semibold">
                    {file ? file.name : "Click to upload PDF or Word Document"}
                </p>
            </div>
            <button 
                onClick={handleUpload}
                disabled={isUploading || !file}
                className="w-full mt-6 bg-slate-900 text-white font-bold py-4 rounded-2xl disabled:bg-slate-300 transition-all shadow-lg"
            >
                {isUploading ? "Processing Document..." : "Confirm & Upload"}
            </button>
        </div>
    );
};

export default FileUpload;