import { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';
import type { Employee, Document } from '../types';

export default function ProfileHub() {
  const navigate = useNavigate();
  const location = useLocation();
  
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [activeTab, setActiveTab] = useState('Private Info'); // 'Private Info', 'Resume', 'Documents'
  const [isEditing, setIsEditing] = useState(false);
  const [currentUserRole, setCurrentUserRole] = useState('');
  const [currentUserId, setCurrentUserId] = useState('');

  // Documents state
  const [documents, setDocuments] = useState<Document[]>([]);
  const [newDocName, setNewDocName] = useState('');
  const [newDocSize, setNewDocSize] = useState('140 KB');
  const [uploadingDoc, setUploadingDoc] = useState(false);

  // Editing form states
  const [about, setAbout] = useState('');
  const [skills, setSkills] = useState('');
  const [interests, setInterests] = useState('');
  const [certifications, setCertifications] = useState('');
  const [mobile, setMobile] = useState('');
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyRelation, setEmergencyRelation] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');

  // Get employee ID from query params
  const queryParams = new URLSearchParams(location.search);
  const employeeId = queryParams.get('id');

  // Fix #18: Per-page <title>
  useEffect(() => {
    document.title = 'Employee Profile | HRPilot';
  }, []);

  const fetchProfile = useCallback(() => {
    const endpoint = employeeId ? `/employees/${employeeId}` : '/employees/me';
    api.get<Employee>(endpoint)
      .then((res) => {
        const emp = res.data;
        setEmployee(emp);
        setAbout(emp.about || '');
        setSkills(emp.skills || '');
        setInterests(emp.interests || '');
        setCertifications(emp.certifications || '');
        setMobile(emp.mobile || '');
        setEmergencyName(emp.emergencyContactName || '');
        setEmergencyRelation(emp.emergencyContactRelation || '');
        setEmergencyPhone(emp.emergencyContactPhone || '');
      })
      .catch((err) => {
        console.error(err);
        toast.error('Failed to load profile.');
      });
  }, [employeeId]);

  const fetchDocuments = useCallback(() => {
    const endpoint = employeeId ? `/employees/${employeeId}/documents` : '/employees/me/documents';
    api.get<Document[]>(endpoint)
      .then((res) => {
        setDocuments(res.data);
      })
      .catch((err) => {
        console.error(err);
      });
  }, [employeeId]);

  useEffect(() => {
    fetchProfile();
    fetchDocuments();
    setCurrentUserRole(localStorage.getItem('role') || 'EMPLOYEE');
    setCurrentUserId(localStorage.getItem('userId') || '');
  }, [employeeId, fetchProfile, fetchDocuments]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const endpoint = employeeId ? `/employees/${employeeId}` : '/employees/me';
      await api.put(endpoint, {
        about,
        skills,
        interests,
        certifications,
        mobile,
        emergencyContactName: emergencyName,
        emergencyContactRelation: emergencyRelation,
        emergencyContactPhone: emergencyPhone
      });
      setIsEditing(false);
      fetchProfile();
      toast.success('Profile updated successfully.');
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Update failed.');
    }
  };

  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocName.trim()) return;
    setUploadingDoc(true);

    try {
      const endpoint = employeeId ? `/employees/${employeeId}/documents` : '/employees/me/documents';
      await api.post(endpoint, {
        name: newDocName,
        fileSize: newDocSize || '140 KB',
      });
      setNewDocName('');
      fetchDocuments();
      toast.success('Document uploaded successfully.');
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Upload failed.');
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleDeleteDocument = async (docId: number) => {
    try {
      const endpoint = employeeId ? `/employees/${employeeId}/documents/${docId}` : `/employees/me/documents/${docId}`;
      await api.delete(endpoint);
      fetchDocuments();
      toast.success('Document deleted successfully.');
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to delete document.');
    }
  };

  if (!employee) {
    return (
      <div className="p-8 text-center text-slate-500">
        <span className="material-symbols-outlined text-4xl animate-spin">sync</span>
        <p className="mt-2 text-sm">Loading employee profile...</p>
      </div>
    );
  }

  const isMe = employee.userId.toString() === currentUserId;
  const canEdit = isMe || currentUserRole === 'ADMIN' || currentUserRole === 'HR';

  const defaultAvatar = "https://lh3.googleusercontent.com/aida-public/AB6AXuACjeyAEt00S-N0nI9-9AciSxQL3BQ7Ly1kOfQ4gtrVIDAZLliNX-_imQXtWmThrDuztQN7TtRoHQsj7Kfnhk5HK-Yd2PZykEU723cAOGfn63A2wFQeLrfehJWfBQyCnHkAhTFWEpnIAZp7-zQswDaHbli1cz2KCr4fN7eHAW8Ks3tJw-vJPXOeLaQjJlw2cVIbqqPWEuwQ7L4wlsiXtTOBhFi11vtV9snHkE7FvDAy_9HvAmfNiYMxZ3hkLwV7uTXF58oH5mrVsBY";

  return (
    <>
      <div className="h-10 bg-blue-50/30 backdrop-blur flex items-center px-8 border-b border-outline-variant text-sm">
        <span className="font-label-sm text-[10px] text-primary-container uppercase tracking-wider flex items-center gap-2 font-bold">
          <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
          System Mode: {isMe ? 'My Employee Profile' : 'Viewing Employee File'}
        </span>
      </div>
      
      <div className="max-w-[1440px] mx-auto p-8 space-y-6">
        
        {/* Profile Card Header */}
        <div className="bg-white border border-outline-variant rounded-xl p-8 mb-6 shadow-sm animate-fade-in">
          <div className="flex flex-col lg:flex-row gap-8 items-start">
            
            <div className="flex flex-col md:flex-row gap-6 items-center md:items-start flex-1 w-full">
              <div className="relative group">
                <div className="w-32 h-32 rounded-xl border-4 border-slate-50 shadow-sm overflow-hidden bg-slate-100 shrink-0">
                  <img 
                    className="w-full h-full object-cover" 
                    alt="Employee Avatar" 
                    src={employee.avatarUrl || defaultAvatar}
                  />
                </div>
              </div>
              <div className="flex-1 space-y-4 text-center md:text-left">
                <div>
                  <h1 className="font-display text-2xl font-black text-on-surface leading-tight">
                    {employee.firstName} {employee.lastName}
                  </h1>
                  <div className="flex items-center justify-center md:justify-start gap-2 mt-1 text-sm">
                    <span className="font-label-sm text-secondary uppercase font-bold text-[10px]">Employee ID:</span>
                    <span className="font-body-md font-bold text-primary">EMP-{employee.id}</span>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-8 text-sm">
                  <div className="space-y-0.5">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">Login ID / Email</p>
                    <p className="font-body-md text-slate-700 font-medium">{employee.user?.email || '—'}</p>
                    <div className="h-[1px] bg-slate-100 w-full"></div>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">Mobile Phone</p>
                    <p className="font-body-md text-slate-700 font-medium">{employee.mobile || '—'}</p>
                    <div className="h-[1px] bg-slate-100 w-full"></div>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Company Info Box */}
            <div className="w-full lg:w-[320px] bg-slate-50 rounded-xl p-5 border border-outline-variant text-sm">
              <div className="space-y-3.5">
                <div className="flex justify-between items-center pb-2 border-b border-slate-200/50">
                  <span className="text-secondary font-medium">Department</span>
                  <span className="font-bold text-slate-800">{employee.department || '—'}</span>
                </div>
                <div className="flex justify-between items-center pb-2 border-b border-slate-200/50">
                  <span className="text-secondary font-medium">Position</span>
                  <span className="font-bold text-slate-800">{employee.position || '—'}</span>
                </div>
                <div className="flex justify-between items-center pb-2 border-b border-slate-200/50">
                  <span className="text-secondary font-medium">Monthly Salary</span>
                  <span className="font-bold text-primary">₹ {employee.salary?.toLocaleString() || '0'}.00</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-secondary font-medium">Join Date</span>
                  <span className="font-bold text-slate-800">
                    {new Date(employee.joinDate).toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' })}
                  </span>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Tab Switcher Navigation */}
        <div className="flex items-center gap-8 mb-6 border-b border-outline-variant text-sm">
          <button 
            onClick={() => setActiveTab('Private Info')}
            className={`font-label-md py-3.5 transition-all font-bold ${
              activeTab === 'Private Info' 
                ? 'text-primary border-b-2 border-primary' 
                : 'text-secondary hover:text-primary border-b-2 border-transparent'
            }`}
          >
            Private Info
          </button>
          <button 
            onClick={() => setActiveTab('Resume')}
            className={`font-label-md py-3.5 transition-all font-bold ${
              activeTab === 'Resume' 
                ? 'text-primary border-b-2 border-primary' 
                : 'text-secondary hover:text-primary border-b-2 border-transparent'
            }`}
          >
            Resume Details
          </button>
          <button 
            onClick={() => setActiveTab('Documents')}
            className={`font-label-md py-3.5 transition-all font-bold ${
              activeTab === 'Documents' 
                ? 'text-primary border-b-2 border-primary' 
                : 'text-secondary hover:text-primary border-b-2 border-transparent'
            }`}
          >
            Documents
          </button>
          <button 
            onClick={() => navigate(`/payroll?id=${employee.id}`)}
            className="font-label-md py-3.5 text-secondary hover:text-primary transition-all font-bold"
          >
            Salary Info →
          </button>
          {canEdit && !isEditing && (
            <button 
              onClick={() => setIsEditing(true)}
              className="ml-auto px-4 py-1.5 bg-primary hover:bg-primary/95 text-white font-bold rounded-lg transition-all text-xs flex items-center gap-1.5 animate-fade-in"
            >
              <span className="material-symbols-outlined text-[16px]">edit</span>
              Edit Profile
            </button>
          )}
        </div>

        {/* Main Tab Content */}
        {!isEditing ? (
          <div className="grid grid-cols-12 gap-6">
            
            {/* TAB: PRIVATE INFO */}
            {activeTab === 'Private Info' && (
              <>
                {/* Emergency Contacts */}
                <div className="col-span-12 lg:col-span-8 bg-white border border-outline-variant rounded-xl p-6 shadow-sm space-y-6">
                  <div>
                    <h3 className="font-headline-md text-base font-bold text-enterprise-navy mb-1">Emergency Contact</h3>
                    <p className="text-xs text-secondary">Primary emergency details in personnel file.</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
                    <div className="bg-slate-50 p-4 border border-outline-variant rounded-xl">
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Contact Name</p>
                      <p className="font-bold text-slate-800 mt-1">{employee.emergencyContactName || 'Not Declared'}</p>
                    </div>
                    <div className="bg-slate-50 p-4 border border-outline-variant rounded-xl">
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Relationship</p>
                      <p className="font-bold text-slate-800 mt-1">{employee.emergencyContactRelation || 'Not Declared'}</p>
                    </div>
                    <div className="bg-slate-50 p-4 border border-outline-variant rounded-xl">
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Phone Number</p>
                      <p className="font-bold text-slate-800 mt-1">{employee.emergencyContactPhone || 'Not Declared'}</p>
                    </div>
                  </div>
                </div>

                {/* Legend / Access metadata */}
                <div className="col-span-12 lg:col-span-4 bg-white border border-outline-variant rounded-xl p-6 shadow-sm text-sm">
                  <h3 className="font-label-md font-bold text-on-surface mb-4">Organizational Unit</h3>
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-primary">
                        <span className="material-symbols-outlined">shield_person</span>
                      </div>
                      <div>
                        <p className="font-bold text-slate-800">Assigned Role</p>
                        <p className="text-xs text-secondary">{employee.user?.role || 'EMPLOYEE'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
                        <span className="material-symbols-outlined">event_available</span>
                      </div>
                      <div>
                        <p className="font-bold text-slate-800">Status</p>
                        <p className="text-xs text-secondary">Active Full-Time</p>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* TAB: RESUME */}
            {activeTab === 'Resume' && (
              <>
                <div className="col-span-12 lg:col-span-8 space-y-6">
                  {/* About Card */}
                  <div className="bg-white border border-outline-variant rounded-xl p-6 shadow-sm">
                    <h2 className="font-headline-md text-base font-bold text-on-surface mb-3">About</h2>
                    <p className="font-body-md text-slate-600 leading-relaxed">
                      {employee.about || 'Provide a brief summary of your skills and career experience in Edit mode.'}
                    </p>
                  </div>

                  {/* Skills & Hobbies Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white border border-outline-variant rounded-xl p-6 shadow-sm">
                      <h3 className="font-label-md font-bold text-on-surface mb-3">Core Skills</h3>
                      <div className="flex flex-wrap gap-2">
                        {employee.skills ? (
                          employee.skills.split(',').map((skill: string) => (
                            <span key={skill} className="bg-slate-50 px-3 py-1 rounded-full text-xs font-bold text-secondary border border-slate-200">
                              {skill.trim()}
                            </span>
                          ))
                        ) : (
                          <p className="text-xs text-slate-400 italic">No skills listed yet.</p>
                        )}
                      </div>
                    </div>
                    <div className="bg-white border border-outline-variant rounded-xl p-6 shadow-sm">
                      <h3 className="font-label-md font-bold text-on-surface mb-3">Interests &amp; Hobbies</h3>
                      <div className="flex flex-wrap gap-2">
                        {employee.interests ? (
                          employee.interests.split(',').map((int: string) => (
                            <span key={int} className="bg-slate-50 px-3 py-1 rounded-full text-xs font-bold text-secondary border border-slate-200">
                              {int.trim()}
                            </span>
                          ))
                        ) : (
                          <p className="text-xs text-slate-400 italic">No interests listed yet.</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Sidebar Resume Info */}
                <div className="col-span-12 lg:col-span-4 bg-white border border-outline-variant rounded-xl p-6 shadow-sm space-y-6 text-sm">
                  <div>
                    <h3 className="font-headline-md text-base font-bold text-on-surface">Certifications</h3>
                  </div>
                  <div className="space-y-4">
                    {employee.certifications ? (
                      employee.certifications.split(',').map((cert: string) => (
                        <div key={cert} className="flex items-start gap-4 p-3 rounded-lg border border-slate-100 hover:bg-slate-50 transition-colors group">
                          <div className="w-10 h-10 bg-slate-50 rounded flex items-center justify-center text-slate-400 group-hover:bg-primary group-hover:text-white transition-all shrink-0">
                            <span className="material-symbols-outlined">workspace_premium</span>
                          </div>
                          <div>
                            <p className="font-bold text-slate-800 leading-tight">{cert.trim()}</p>
                            <p className="text-[10px] text-secondary mt-1 uppercase tracking-wider">Certified Professional</p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-slate-400 italic">No certifications listed.</p>
                    )}
                  </div>
                </div>
              </>
            )}

            {/* TAB: DOCUMENTS (PDF SPECIFICATION FEATURE) */}
            {activeTab === 'Documents' && (
              <>
                <div className="col-span-12 lg:col-span-8 bg-white border border-outline-variant rounded-xl p-6 shadow-sm space-y-6">
                  <div>
                    <h3 className="font-headline-md text-base font-bold text-enterprise-navy mb-1">Personnel Documents</h3>
                    <p className="text-xs text-secondary">Upload, view, and manage certifications, NDA agreements, and tax declarations.</p>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {documents.length === 0 ? (
                      <div className="py-8 text-center text-slate-400">
                        <span className="material-symbols-outlined text-4xl opacity-30">folder_open</span>
                        <p className="text-xs mt-2">No documents uploaded to file.</p>
                      </div>
                    ) : (
                      documents.map((doc) => (
                        <div key={doc.id} className="flex items-center justify-between py-3.5 first:pt-0 last:pb-0 text-sm">
                          <div className="flex items-center gap-3.5">
                            <div className="w-10 h-10 bg-indigo-50 text-primary border border-indigo-100 rounded-lg flex items-center justify-center">
                              <span className="material-symbols-outlined">description</span>
                            </div>
                            <div>
                              <p className="font-semibold text-slate-800">{doc.name}</p>
                              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">
                                Size: {doc.fileSize} • Uploaded: {new Date(doc.uploadedAt).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => toast.success(`Mock download started for: ${doc.name}`)}
                              className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-500 hover:text-slate-800 transition-colors"
                              title="Download File"
                            >
                              <span className="material-symbols-outlined text-[18px]">download</span>
                            </button>
                            <button
                              onClick={() => handleDeleteDocument(doc.id)}
                              className="p-2 border border-rose-100 rounded-lg hover:bg-rose-50 text-rose-500 hover:text-rose-700 transition-colors"
                              title="Delete File"
                            >
                              <span className="material-symbols-outlined text-[18px]">delete</span>
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Upload Section */}
                <div className="col-span-12 lg:col-span-4 bg-white border border-outline-variant rounded-xl p-6 shadow-sm space-y-4">
                  <h4 className="font-label-md font-bold text-on-surface uppercase tracking-wider text-[11px]">Upload Document File</h4>
                  <form onSubmit={handleUploadDocument} className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-2">Document Title</label>
                      <input
                        type="text"
                        placeholder="e.g. NDA_Signed.pdf"
                        value={newDocName}
                        onChange={e => setNewDocName(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-primary outline-none focus:bg-white transition-all"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-2">Simulated File Size</label>
                      <select
                        value={newDocSize}
                        onChange={e => setNewDocSize(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-primary outline-none cursor-pointer focus:bg-white"
                      >
                        <option value="120 KB">Small PDF (120 KB)</option>
                        <option value="850 KB">Medium Document (850 KB)</option>
                        <option value="2.4 MB">Large File (2.4 MB)</option>
                      </select>
                    </div>

                    <button
                      type="submit"
                      disabled={uploadingDoc}
                      className="w-full bg-primary hover:bg-primary/95 text-white font-bold py-2.5 rounded-lg text-xs shadow-md transition-all flex justify-center items-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-[16px]">upload</span>
                      <span>{uploadingDoc ? 'Uploading...' : 'Upload Mock File'}</span>
                    </button>
                  </form>
                </div>
              </>
            )}

          </div>
        ) : (
          
          // PROFILE EDIT FORM
          <form onSubmit={handleUpdate} className="bg-white border border-outline-variant rounded-xl p-8 shadow-sm space-y-6 max-w-4xl text-sm">
            <h3 className="font-headline-md text-base font-bold text-on-surface border-b border-slate-100 pb-3 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">edit_note</span>
              Modify Employee Information
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-[11px] font-bold text-secondary mb-2 uppercase tracking-widest">Mobile Phone</label>
                <input 
                  className="w-full bg-white border border-outline-variant rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary"
                  type="text" value={mobile} onChange={e => setMobile(e.target.value)} placeholder="+1 (555) 123-4567"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-secondary mb-2 uppercase tracking-widest">About / Summary</label>
              <textarea 
                className="w-full bg-white border border-outline-variant rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary resize-none font-body-md"
                rows={4} value={about} onChange={e => setAbout(e.target.value)} placeholder="Introduce yourself..."
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-[11px] font-bold text-secondary mb-2 uppercase tracking-widest">Core Skills (comma-separated)</label>
                <input 
                  className="w-full bg-white border border-outline-variant rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary"
                  type="text" value={skills} onChange={e => setSkills(e.target.value)} placeholder="React, Node.js, Styling"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-secondary mb-2 uppercase tracking-widest">Interests (comma-separated)</label>
                <input 
                  className="w-full bg-white border border-outline-variant rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary"
                  type="text" value={interests} onChange={e => setInterests(e.target.value)} placeholder="Hiking, Music, Reading"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-secondary mb-2 uppercase tracking-widest">Certifications (comma-separated)</label>
                <input 
                  className="w-full bg-white border border-outline-variant rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary"
                  type="text" value={certifications} onChange={e => setCertifications(e.target.value)} placeholder="SHRM-CP, PMP"
                />
              </div>
            </div>

            <div className="border-t border-slate-100 pt-6">
              <h4 className="font-bold text-slate-800 mb-4 uppercase tracking-widest text-[11px]">Emergency Contact Information</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-[11px] font-bold text-secondary mb-2 uppercase tracking-widest">Contact Name</label>
                  <input 
                    className="w-full bg-white border border-outline-variant rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary"
                    type="text" value={emergencyName} onChange={e => setEmergencyName(e.target.value)} placeholder="Full Name"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-secondary mb-2 uppercase tracking-widest">Relationship</label>
                  <input 
                    className="w-full bg-white border border-outline-variant rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary"
                    type="text" value={emergencyRelation} onChange={e => setEmergencyRelation(e.target.value)} placeholder="e.g. Spouse"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-secondary mb-2 uppercase tracking-widest">Phone Number</label>
                  <input 
                    className="w-full bg-white border border-outline-variant rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary"
                    type="text" value={emergencyPhone} onChange={e => setEmergencyPhone(e.target.value)} placeholder="+1 (555) 000-0000"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-6 border-t border-slate-100">
              <button 
                type="button" 
                onClick={() => setIsEditing(false)}
                className="flex-1 px-4 py-2.5 border border-outline-variant rounded-lg font-bold text-slate-600 hover:bg-slate-50 transition-all"
              >
                Cancel
              </button>
              <button 
                type="submit"
                className="flex-1 px-4 py-2.5 bg-primary text-white rounded-lg font-bold hover:shadow-lg transition-all"
              >
                Save Profile Changes
              </button>
            </div>
          </form>
        )}

      </div>
    </>
  );
}
