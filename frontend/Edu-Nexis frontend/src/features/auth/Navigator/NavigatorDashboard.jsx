import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import EduNexisLogo from '../../layout/EduNexisLogo';
import './NavigatorDashboard.css';

const DOMAINS = [
  { id: 'all', name: 'All Streams' },
  { id: 'govt_jobs', name: 'Government Jobs', route: '/government?tab=Job' },
  { id: 'govt_exams', name: 'Govt. Examinations', route: '/government?tab=Exam' },
  { id: 'private_roles', name: 'Private Sector Roles', route: '/private-jobs' },
  { id: 'higher_ed', name: 'Higher Education', route: '/higher-education?tab=India' },
  { id: 'study_abroad', name: 'Study Abroad', route: '/higher-education?tab=Abroad' },
  { id: 'scholarships', name: 'Scholarships & Grants', route: '/scholarships-courses?tab=Scholarship' },
  { id: 'bridging_courses', name: 'Skill Bridging Courses', route: '/scholarships-courses?tab=Course' }
];

const SIDEBAR_ITEMS = [
  { label: 'Dashboard', to: '/', icon: '⚡', active: true },
  { label: 'Govt. Hub', to: '/government', icon: '🏛️', active: false },
  { label: 'Private Roles', to: '/private-jobs', icon: '💼', active: false },
  { label: 'Higher Ed', to: '/higher-education', icon: '🎓', active: false },
  { label: 'Grants & Courses', to: '/scholarships-courses', icon: '✨', active: false }
];

const QUICK_SEARCH_TAGS = ['Python', 'ISRO', 'GATE', 'Internship', 'Scholarship', 'React'];

const FALLBACK_PATHWAYS = [
  {
    id: 'isro-sc',
    domain_id: 'govt_jobs',
    domain: 'GOVERNMENT JOBS',
    matchScore: '94% Match',
    title: 'ISRO Scientist / Engineer SC',
    criteria: 'Eligible (B.Tech First Class)',
    description: 'Direct entry via ICRB written test based on core engineering syllabus.',
    deadline: 'Application closes Nov 15',
    route: '/government?tab=Job',
    matched_skills: ['Python'],
    missing_skills: ['C++', 'Algorithms'],
    ai_roadmap_tip: 'Start FastAPI backend on port 8000 to compute live personalized rankings.'
  }
];

const PYTHON_API_BASE = import.meta.env.VITE_PYTHON_API_BASE || "http://127.0.0.1:8000";

export default function NavigatorDashboard() {
  const navigate = useNavigate();
  const searchRef = useRef(null);

  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [selectedDomain, setSelectedDomain] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);

  const [profile, setProfile] = useState({
    degree: '',
    cgpa: '',
    age: '',
    skills: '',
    goal: ''
  });

  // Account Profile State (initialized from localStorage for instant 0ms modal open)
  const [userAccount, setUserAccount] = useState({
    username: localStorage.getItem('username') || 'Guest Citizen',
    email: localStorage.getItem('user_email') || '',
    registered_at: '',
    last_login_at: ''
  });
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');

  const [pathways, setPathways] = useState(FALLBACK_PATHWAYS);
  const [overallSkillGaps, setOverallSkillGaps] = useState([]);
  const [loading, setLoading] = useState(false);
  const [aiStatus, setAiStatus] = useState('Connecting...');
  const [syncingAgent, setSyncingAgent] = useState(false);
  const [agentMessage, setAgentMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Close search dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowSearchDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchUserProfile = async (silent = false) => {
    const token = localStorage.getItem('token');
    if (!token) {
      if (!silent) setProfileError('Not signed in. Please log in to view your verified profile.');
      return;
    }

    const hasCachedData = Boolean(userAccount.username && userAccount.username !== 'Guest Citizen');
    if (!silent && !hasCachedData) {
      setLoadingProfile(true);
    }
    setProfileError('');

    try {
      const res = await fetch(`${PYTHON_API_BASE}/api/v1/auth/profile`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Unable to load profile');
      }

      setUserAccount({
        username: data.username,
        email: data.email,
        registered_at: data.registered_at || '',
        last_login_at: data.last_login_at || ''
      });
      localStorage.setItem('username', data.username);
      if (data.email) localStorage.setItem('user_email', data.email);
    } catch (err) {
      if (!silent && !hasCachedData) {
        setProfileError(err.message || 'Failed to fetch user profile.');
      }
    } finally {
      setLoadingProfile(false);
    }
  };

  const handleOpenProfile = () => {
    const token = localStorage.getItem('token');
    const cachedUsername = localStorage.getItem('username');
    const cachedEmail = localStorage.getItem('user_email');

    if (token && cachedUsername) {
      setUserAccount((prev) => ({
        ...prev,
        username: cachedUsername,
        email: prev.email || cachedEmail || ''
      }));
      setLoadingProfile(false);
      setProfileError('');
      setShowProfileModal(true);
      fetchUserProfile(true);
      return;
    }

    setShowProfileModal(true);
    fetchUserProfile(false);
  };

  const fetchMatchedPathways = async (currentProfile) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const skillsArray = (currentProfile?.skills || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const response = await fetch(`${PYTHON_API_BASE}/api/v1/ai/match`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          degree: currentProfile.degree,
          cgpa: parseFloat(currentProfile.cgpa) || 0,
          age: parseInt(currentProfile.age, 10) || 21,
          skills: skillsArray,
          goal: currentProfile.goal
        })
      });

      if (!response.ok) {
        throw new Error(`AI Service returned status ${response.status}`);
      }

      const data = await response.json();
      setPathways(data.top_matches || []);
      setOverallSkillGaps(data.overall_skill_gaps || []);
      setAiStatus('AI Engine Online');
    } catch (err) {
      console.error('AI Match Error:', err);
      setAiStatus('Offline (Fallback Mode)');
      setErrorMsg('Could not reach FastAPI on port 8000. Showing cached pathways.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;

    fetch(`${PYTHON_API_BASE}/`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (isMounted && data) {
          setAiStatus(`AI Engine Online (${data.loaded_opportunities ?? 'Live'} Opportunities)`);
        }
      })
      .catch(() => {
        if (isMounted) {
          setAiStatus('Offline (Fallback Mode)');
        }
      });

    const token = localStorage.getItem('token');
    if (token) {
      (async () => {
        try {
          const res = await fetch(`${PYTHON_API_BASE}/api/v1/auth/profile`, {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          });
          if (!res.ok) return;
          const data = await res.json();
          if (isMounted) {
            setUserAccount({
              username: data.username,
              email: data.email,
              registered_at: data.registered_at || '',
              last_login_at: data.last_login_at || '',
            });
            localStorage.setItem('username', data.username);
            if (data.email) localStorage.setItem('user_email', data.email);
          }
        } catch {
          // Silent background sync
        }
      })();
    }

    return () => {
      isMounted = false;
    };
  }, []);

  const handleRunDiscoveryAgent = async () => {
    setSyncingAgent(true);
    setAgentMessage('');
    try {
      const skillsArray = profile.skills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch(`${PYTHON_API_BASE}/api/v1/ai/agent/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          degree: profile.degree.trim() || 'B.Tech Computer Science / Information Technology',
          cgpa: parseFloat(profile.cgpa) || 8.0,
          age: parseInt(profile.age, 10) || 22,
          skills: skillsArray.length > 0 ? skillsArray : ['Python', 'Java', 'SQL'],
          goal: profile.goal.trim() || 'Software Engineer or Technical Officer',
        }),
      });

      const data = await res.json();
      setAiStatus(`AI Engine Online (${data.total_opportunities} Opportunities)`);
      setAgentMessage(
        data.newly_discovered > 0
          ? `AI Agent discovered ${data.newly_discovered} new opportunities!`
          : `Feeds checked (${data.pipeline_mode}): ${data.total_opportunities} opportunities up to date.`
      );
      await fetchMatchedPathways(profile);
    } catch {
      setAgentMessage('AI Discovery Agent offline.');
    } finally {
      setSyncingAgent(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setProfile((prev) => ({ ...prev, [name]: value }));
  };

  const handleDomainFilter = (domainId) => {
    setSelectedDomain(domainId);
  };

  const handleRunNavigator = (e) => {
    e.preventDefault();
    if (!profile.degree.trim()) {
      setErrorMsg('Please specify your Degree & Major to compute personalized match rankings.');
      return;
    }
    fetchMatchedPathways(profile);
  };

  const isLoggedIn = Boolean(localStorage.getItem('token'));
  const activeDomainMeta = DOMAINS.find((d) => d.id === selectedDomain);
  const normalizedQuery = searchQuery.trim().toLowerCase();

  // Live search matches across all pathways (used by search dropdown)
  const searchDropdownMatches = normalizedQuery
    ? pathways.filter((item) => {
        const haystack = [
          item.title,
          item.domain,
          item.criteria,
          item.description,
          ...(item.matched_skills || []),
          ...(item.missing_skills || [])
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(normalizedQuery);
      })
    : pathways.slice(0, 4);

  // Filter main pathway cards by selected domain AND search query
  const displayedPathways = pathways.filter((item) => {
    const matchesDomain = selectedDomain === 'all' || item.domain_id === selectedDomain;
    if (!matchesDomain) return false;
    if (!normalizedQuery) return true;

    const haystack = [
      item.title,
      item.domain,
      item.criteria,
      item.description,
      ...(item.matched_skills || []),
      ...(item.missing_skills || [])
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });

  return (
    <div className="navigator-wrapper">
      <div className="app-shell">
        {/* Left-Hand Side Menu Bar (Openable & Collapsible) */}
        <aside className={`left-sidebar ${isSidebarOpen ? '' : 'collapsed'}`}>
          <div>
            <div className="sidebar-top-row">
              <div className="sidebar-brand">
                <EduNexisLogo size={42} />
                {isSidebarOpen && (
                  <div>
                    <h2>EDU-NEXIS</h2>
                    <span>Opportunity Navigator</span>
                  </div>
                )}
              </div>

              <button
                type="button"
                className="sidebar-toggle-btn"
                onClick={() => setIsSidebarOpen((prev) => !prev)}
                title={isSidebarOpen ? 'Collapse Sidebar' : 'Expand Sidebar'}
                aria-label={isSidebarOpen ? 'Collapse Sidebar' : 'Expand Sidebar'}
              >
                {isSidebarOpen ? '«' : '☰'}
              </button>
            </div>

            {isSidebarOpen && <div className="sidebar-section-label">Navigation Menu</div>}
            <nav className="sidebar-nav">
              {SIDEBAR_ITEMS.map((nav) => (
                <Link
                  key={nav.to}
                  to={nav.to}
                  title={nav.label}
                  className={`sidebar-link ${nav.active ? 'active' : ''}`}
                >
                  <span className="sidebar-icon">{nav.icon}</span>
                  {isSidebarOpen && <span>{nav.label}</span>}
                </Link>
              ))}
            </nav>

            {isSidebarOpen && (
              <div className="sidebar-section-label" style={{ marginTop: '24px' }}>
                Quick Stream Filter
              </div>
            )}
            <div className="sidebar-nav" style={{ marginTop: isSidebarOpen ? '0' : '16px' }}>
              {DOMAINS.slice(0, 5).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  title={d.name}
                  onClick={() => handleDomainFilter(d.id)}
                  className={`sidebar-link ${selectedDomain === d.id ? 'active' : ''}`}
                  style={{
                    background: selectedDomain === d.id ? undefined : 'transparent',
                    textAlign: 'left',
                    cursor: 'pointer',
                    fontFamily: 'inherit'
                  }}
                >
                  <span className="sidebar-icon">◈</span>
                  {isSidebarOpen && <span>{d.name}</span>}
                </button>
              ))}
            </div>
          </div>

          <div className="sidebar-footer">
            <button
              type="button"
              onClick={handleOpenProfile}
              title={isLoggedIn ? userAccount.username : 'Guest Profile'}
              className="sidebar-profile-btn"
            >
              <span className="avatar-circle">
                {(userAccount.username || 'G').charAt(0).toUpperCase()}
              </span>
              {isSidebarOpen && (
                <div style={{ textAlign: 'left', overflow: 'hidden' }}>
                  <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {isLoggedIn ? userAccount.username : 'Guest Profile'}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#c4b5fd', fontWeight: 500 }}>
                    View Registry &amp; Account
                  </div>
                </div>
              )}
            </button>
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="navigator-main">
          <header className="top-header-bar">
            <div className="header-left-group">
              <button
                type="button"
                className="sidebar-toggle-btn"
                onClick={() => setIsSidebarOpen((prev) => !prev)}
                title={isSidebarOpen ? 'Close Menu Bar' : 'Open Menu Bar'}
              >
                ☰
              </button>
              <div className="header-title-block">
                <h1>EDU-NEXIS Navigator</h1>
                <p>AI Multi-Agent Career &amp; Opportunity Discovery</p>
              </div>
            </div>

            <div className="top-right-controls">
              <div className="status-pill">
                <span className="status-dot"></span>
                <span>{aiStatus}</span>
                <button
                  type="button"
                  onClick={handleRunDiscoveryAgent}
                  disabled={syncingAgent}
                  className="sync-agent-btn"
                >
                  {syncingAgent ? 'Syncing...' : 'Sync AI Agent'}
                </button>
              </div>

              {/* Search Bar with Live Dropdown on Top-Right Corner */}
              <div className="top-search-wrapper" ref={searchRef}>
                <div className="top-search-box">
                  <span className="top-search-icon">🔍</span>
                  <input
                    type="text"
                    className="top-search-input"
                    placeholder="Search roles, exams, skills..."
                    value={searchQuery}
                    onFocus={() => setShowSearchDropdown(true)}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setShowSearchDropdown(true);
                    }}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      className="top-search-clear"
                      onClick={() => {
                        setSearchQuery('');
                        setShowSearchDropdown(false);
                      }}
                      title="Clear search"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {showSearchDropdown && (
                  <div className="search-dropdown-menu">
                    <div className="search-dropdown-header">
                      <span>Quick Keywords</span>
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: '#f0abfc',
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          Clear
                        </button>
                      )}
                    </div>

                    <div className="search-quick-chips" style={{ marginBottom: '10px' }}>
                      {QUICK_SEARCH_TAGS.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          className="search-chip"
                          onClick={() => setSearchQuery(tag)}
                        >
                          {tag}
                        </button>
                      ))}
                    </div>

                    <div className="search-dropdown-header">
                      <span>
                        {normalizedQuery
                          ? `Matching Opportunities (${searchDropdownMatches.length})`
                          : 'Suggested Pathways'}
                      </span>
                    </div>

                    <div className="search-dropdown-list">
                      {searchDropdownMatches.length === 0 ? (
                        <div style={{ padding: '12px', fontSize: '0.8rem', color: '#c4b5fd', textAlign: 'center' }}>
                          No pathways found for &quot;{searchQuery}&quot;
                        </div>
                      ) : (
                        searchDropdownMatches.slice(0, 5).map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            className="search-dropdown-item"
                            onClick={() => {
                              setShowSearchDropdown(false);
                              if (item.route) navigate(item.route);
                            }}
                          >
                            <div className="search-item-top">
                              <span className="search-item-domain">{item.domain}</span>
                              <span className="search-item-score">{item.matchScore}</span>
                            </div>
                            <div className="search-item-title">{item.title}</div>
                            <div className="search-item-sub">{item.criteria}</div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          {agentMessage && (
            <div
              style={{
                marginBottom: '18px',
                padding: '10px 14px',
                borderRadius: '10px',
                background: 'rgba(168, 85, 247, 0.16)',
                border: '1px solid rgba(192, 132, 252, 0.4)',
                color: '#f3e8ff',
                fontSize: '0.84rem'
              }}
            >
              {agentMessage}
            </div>
          )}

          {/* User Profile Modal */}
          {showProfileModal && (
            <div
              onClick={() => setShowProfileModal(false)}
              style={{
                position: 'fixed',
                inset: 0,
                backgroundColor: 'rgba(9, 5, 23, 0.78)',
                backdropFilter: 'blur(6px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 1000,
                padding: '16px'
              }}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                style={{
                  width: '100%',
                  maxWidth: '420px',
                  background: 'linear-gradient(160deg, #1e1042 0%, #110829 100%)',
                  border: '1px solid rgba(192, 132, 252, 0.4)',
                  borderRadius: '18px',
                  padding: '24px',
                  color: '#faf5ff',
                  boxShadow: '0 20px 44px rgba(0, 0, 0, 0.65)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
                  <div>
                    <span style={{ fontSize: '0.7rem', letterSpacing: '0.08em', color: '#e879f9', fontWeight: 700 }}>
                      VERIFIED CITIZEN REGISTRY
                    </span>
                    <h3 style={{ margin: '4px 0 0', fontSize: '1.2rem' }}>User Profile</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowProfileModal(false)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#c4b5fd',
                      fontSize: '1.25rem',
                      cursor: 'pointer'
                    }}
                  >
                    ✕
                  </button>
                </div>

                {loadingProfile ? (
                  <p style={{ color: '#c4b5fd', fontSize: '0.9rem' }}>Fetching profile from UserService...</p>
                ) : profileError ? (
                  <div style={{ marginBottom: '16px' }}>
                    <p style={{ color: '#f87171', fontSize: '0.88rem', marginBottom: '14px' }}>{profileError}</p>
                    <button
                      type="button"
                      onClick={() => navigate('/login')}
                      style={{
                        width: '100%',
                        padding: '10px',
                        borderRadius: '10px',
                        background: 'linear-gradient(135deg, #9333ea, #6366f1)',
                        color: '#fff',
                        fontWeight: 600,
                        border: 'none',
                        cursor: 'pointer'
                      }}
                    >
                      Sign In to Account
                    </button>
                  </div>
                ) : (
                  <div>
                    <div
                      style={{
                        backgroundColor: 'rgba(15, 8, 36, 0.8)',
                        border: '1px solid rgba(168, 85, 247, 0.25)',
                        borderRadius: '12px',
                        padding: '16px',
                        marginBottom: '18px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px'
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '0.72rem', color: '#c4b5fd', fontWeight: 600 }}>USERNAME</div>
                        <div style={{ fontSize: '0.98rem', fontWeight: 600, color: '#faf5ff', marginTop: '2px' }}>
                          {userAccount.username}
                        </div>
                      </div>

                      <div>
                        <div style={{ fontSize: '0.72rem', color: '#c4b5fd', fontWeight: 600 }}>EMAIL ADDRESS</div>
                        <div style={{ fontSize: '0.95rem', color: '#e879f9', marginTop: '2px' }}>
                          {userAccount.email || 'Not available'}
                        </div>
                      </div>

                      {userAccount.last_login_at && (
                        <div>
                          <div style={{ fontSize: '0.72rem', color: '#c4b5fd', fontWeight: 600 }}>LAST AUTHENTICATED</div>
                          <div style={{ fontSize: '0.82rem', color: '#e9d5ff', marginTop: '2px' }}>
                            {new Date(userAccount.last_login_at).toLocaleString()}
                          </div>
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: '10px' }}>
                      <button
                        type="button"
                        onClick={() => setShowProfileModal(false)}
                        style={{
                          flex: 1,
                          padding: '10px',
                          borderRadius: '10px',
                          background: 'rgba(168, 85, 247, 0.16)',
                          color: '#f3e8ff',
                          fontWeight: 600,
                          border: '1px solid rgba(168, 85, 247, 0.35)',
                          cursor: 'pointer'
                        }}
                      >
                        Close
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowProfileModal(false);
                          navigate('/logout');
                        }}
                        style={{
                          flex: 1,
                          padding: '10px',
                          borderRadius: '10px',
                          background: 'rgba(239, 68, 68, 0.18)',
                          color: '#fca5a5',
                          fontWeight: 600,
                          border: '1px solid rgba(239, 68, 68, 0.45)',
                          cursor: 'pointer'
                        }}
                      >
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="dashboard-grid">
            <aside className="intake-panel">
              <h2>Student Profile Intake</h2>
              <p className="panel-subtitle">
                Provide your credentials to map against all 7 opportunity streams.
              </p>

              <form onSubmit={handleRunNavigator} className="intake-form">
                <div className="form-group">
                  <label>DEGREE &amp; MAJOR</label>
                  <input
                    type="text"
                    name="degree"
                    placeholder="e.g. B.Tech Computer Science"
                    value={profile.degree}
                    onChange={handleInputChange}
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>CGPA / PERCENTAGE</label>
                    <input
                      type="number"
                      step="0.01"
                      name="cgpa"
                      placeholder="e.g. 8.5"
                      value={profile.cgpa}
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="form-group">
                    <label>AGE</label>
                    <input
                      type="number"
                      name="age"
                      placeholder="e.g. 21"
                      value={profile.age}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>SKILLS (COMMA-SEPARATED)</label>
                  <input
                    type="text"
                    name="skills"
                    placeholder="e.g. Python, SQL, React"
                    value={profile.skills}
                    onChange={handleInputChange}
                  />
                </div>

                <div className="form-group">
                  <label>CAREER GOAL / TARGET</label>
                  <textarea
                    name="goal"
                    rows="3"
                    placeholder="e.g. Software engineer or technical research officer"
                    value={profile.goal}
                    onChange={handleInputChange}
                  />
                </div>

                <button type="submit" className="run-btn" disabled={loading}>
                  {loading ? 'Analyzing Profile...' : 'Run Opportunity Navigator'}
                </button>
              </form>

              {overallSkillGaps.length > 0 && (
                <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid rgba(168, 85, 247, 0.22)' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#d8b4fe', marginBottom: '8px' }}>
                    TOP DETECTED SKILL GAPS
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {overallSkillGaps.map((gap) => (
                      <span
                        key={gap}
                        style={{
                          fontSize: '0.75rem',
                          padding: '3px 9px',
                          borderRadius: '999px',
                          backgroundColor: 'rgba(245, 158, 11, 0.14)',
                          color: '#fbbf24',
                          border: '1px solid rgba(245, 158, 11, 0.3)'
                        }}
                      >
                        + {gap}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </aside>

            <main className="results-panel">
              {/* Opportunity Stream Filter Pills */}
              <div className="domain-bar">
                {DOMAINS.map((domain) => (
                  <button
                    key={domain.id}
                    type="button"
                    className={`domain-pill ${selectedDomain === domain.id ? 'active' : ''}`}
                    onClick={() => handleDomainFilter(domain.id)}
                  >
                    {domain.name}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <h2 className="section-title">
                    Top AI-Matched Pathways ({displayedPathways.length})
                  </h2>
                  {selectedDomain !== 'all' && activeDomainMeta?.route && (
                    <button
                      type="button"
                      className="view-hub-link"
                      onClick={() => navigate(activeDomainMeta.route)}
                    >
                      Open {activeDomainMeta.name} Portal &rarr;
                    </button>
                  )}
                </div>
                {errorMsg && (
                  <span style={{ fontSize: '0.8rem', color: '#f87171' }}>{errorMsg}</span>
                )}
              </div>

              <div className="pathway-list">
                {displayedPathways.length === 0 ? (
                  <div
                    style={{
                      padding: '36px 20px',
                      textAlign: 'center',
                      color: '#c4b5fd',
                      backgroundColor: 'var(--bg-card)',
                      borderRadius: '16px',
                      border: '1px solid var(--border-card)'
                    }}
                  >
                    <p style={{ margin: '0 0 12px 0', fontSize: '0.92rem' }}>
                      No opportunities match your current filter or search query.
                    </p>
                    <button
                      type="button"
                      className="view-hub-link"
                      onClick={() => {
                        setSelectedDomain('all');
                        setSearchQuery('');
                      }}
                    >
                      Reset Filters &amp; Search
                    </button>
                  </div>
                ) : (
                  displayedPathways.map((item) => (
                    <div key={item.id} className="pathway-card">
                      <div className="pathway-top">
                        <span className="pathway-domain">{item.domain}</span>
                        <span className="pathway-match">{item.matchScore}</span>
                      </div>
                      <h3>{item.title}</h3>
                      <p className="pathway-criteria">
                        <strong>Criteria:</strong> {item.criteria}
                      </p>
                      <p className="pathway-desc">{item.description}</p>

                      {((item.matched_skills && item.matched_skills.length > 0) ||
                        (item.missing_skills && item.missing_skills.length > 0)) && (
                        <div className="pathway-skills-block">
                          {item.matched_skills && item.matched_skills.length > 0 && (
                            <div className="skills-group">
                              <span className="skills-label">Matched:</span>
                              {item.matched_skills.map((skill) => (
                                <span key={skill} className="skill-tag-matched">
                                  ✓ {skill}
                                </span>
                              ))}
                            </div>
                          )}
                          {item.missing_skills && item.missing_skills.length > 0 && (
                            <div className="skills-group">
                              <span className="skills-label">Bridge Gap:</span>
                              {item.missing_skills.map((gap) => (
                                <span key={gap} className="skill-tag-missing">
                                  + {gap}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {item.ai_roadmap_tip && (
                        <p
                          style={{
                            fontSize: '0.8rem',
                            color: '#e9d5ff',
                            backgroundColor: 'rgba(168, 85, 247, 0.14)',
                            border: '1px solid rgba(192, 132, 252, 0.25)',
                            padding: '8px 12px',
                            borderRadius: '8px',
                            marginBottom: '14px'
                          }}
                        >
                          <strong>AI Guidance:</strong> {item.ai_roadmap_tip}
                        </p>
                      )}

                      <div className="pathway-footer">
                        <span className="pathway-deadline">{item.deadline}</span>
                        <button
                          type="button"
                          className="explore-link"
                          onClick={() => navigate(item.route)}
                        >
                          Explore Pathway &rarr;
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </main>
          </div>
        </div>
      </div>
    </div>
  );
}