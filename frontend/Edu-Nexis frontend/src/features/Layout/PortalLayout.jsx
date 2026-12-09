import { useState, useEffect, useRef } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import EduNexisLogo from './EduNexisLogo';
import './PortalTheme.css';

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/', icon: '⚡' },
  { label: 'Govt. Hub', to: '/government', icon: '🏛️' },
  { label: 'Private Roles', to: '/private-jobs', icon: '💼' },
  { label: 'Higher Ed', to: '/higher-education', icon: '🎓' },
  { label: 'Grants & Courses', to: '/scholarships-courses', icon: '✨' }
];

const PAGE_META = {
  '/government': {
    title: 'Government Jobs & Examinations Hub',
    subtitle: 'Central & State Engineering Services, PSUs, and UPSC/GATE Notifications',
    tags: ['ISRO', 'GATE', 'UPSC', 'DRDO', 'SSC JE', 'PSU']
  },
  '/private-jobs': {
    title: 'Private Sector Roles & Internships',
    subtitle: 'Curated Software Engineering, AI/ML, and Product Roles',
    tags: ['Python', 'React', 'Full Stack', 'Internship', 'Java', 'Backend']
  },
  '/higher-education': {
    title: 'Higher Education & Study Abroad',
    subtitle: 'M.Tech, MS, MBA & Global University Admissions',
    tags: ['M.Tech', 'IIT', 'MS in US', 'GRE', 'DAAD', 'Research']
  },
  '/scholarships-courses': {
    title: 'Scholarships, Grants & Skill Bridging',
    subtitle: 'Merit Fellowships and Industry Certification Pathways',
    tags: ['AICTE', 'Fellowship', 'Cloud', 'AI/ML', 'Merit Grant', 'Python']
  }
};

const QUICK_ROUTES = [
  { title: 'Government Jobs & PSU Hub', category: 'Govt. Hub', route: '/government?tab=Job' },
  { title: 'National Competitive Examinations', category: 'Govt. Exams', route: '/government?tab=Exam' },
  { title: 'Private Tech Roles & Internships', category: 'Private Roles', route: '/private-jobs' },
  { title: 'Indian & Global Higher Education', category: 'Higher Ed', route: '/higher-education' },
  { title: 'Scholarships & Bridging Courses', category: 'Grants & Courses', route: '/scholarships-courses' }
];

export default function PortalLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const searchRef = useRef(null);
  const contentRef = useRef(null);

  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);

  const username = localStorage.getItem('username') || 'Citizen User';
  const meta = PAGE_META[location.pathname] || {
    title: 'EDU-NEXIS Opportunity Portal',
    subtitle: 'AI Multi-Agent Career & Opportunity Discovery',
    tags: ['Python', 'ISRO', 'GATE', 'Internship', 'Scholarship']
  };

  // Sync top-right search query into the active page's built-in search box automatically
  const applySearchToPage = (value) => {
    setSearchQuery(value);
    if (!contentRef.current) return;
    const pageSearchInput = contentRef.current.querySelector('.search-input, input[type="text"]');
    if (pageSearchInput) {
      const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value'
      )?.set;
      nativeInputValueSetter?.call(pageSearchInput, value);
      pageSearchInput.dispatchEvent(new Event('input', { bubbles: true }));
    }
  };

  // Reset top search input when switching routes
  useEffect(() => {
    setSearchQuery('');
    setShowDropdown(false);
  }, [location.pathname]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const filteredPortals = searchQuery.trim()
    ? QUICK_ROUTES.filter(
        (r) =>
          r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          r.category.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : QUICK_ROUTES;

  return (
    <div className="portal-shell-wrapper">
      <div className="portal-shell-grid">
        {/* Collapsible Left-Hand Side Menu Bar */}
        <aside className={`portal-sidebar ${isSidebarOpen ? '' : 'collapsed'}`}>
          <div>
            <div className="portal-sidebar-top">
              <Link to="/" className="portal-brand">
                <EduNexisLogo size={42} />
                {isSidebarOpen && (
                  <div className="portal-brand-text">
                    <h2>EDU-NEXIS</h2>
                    <span>Opportunity Navigator</span>
                  </div>
                )}
              </Link>

              <button
                type="button"
                className="portal-toggle-btn"
                onClick={() => setIsSidebarOpen((prev) => !prev)}
                title={isSidebarOpen ? 'Collapse Sidebar' : 'Expand Sidebar'}
              >
                {isSidebarOpen ? '«' : '☰'}
              </button>
            </div>

            {isSidebarOpen && <div className="portal-nav-label">Navigation Menu</div>}
            <nav className="portal-nav-list">
              {NAV_ITEMS.map((item) => {
                const isActive = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    title={item.label}
                    className={`portal-nav-link ${isActive ? 'active' : ''}`}
                  >
                    <span className="portal-nav-icon">{item.icon}</span>
                    {isSidebarOpen && <span>{item.label}</span>}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="portal-sidebar-footer">
            <Link to="/" title={username} className="portal-user-pill">
              <span className="portal-avatar">{username.charAt(0).toUpperCase()}</span>
              {isSidebarOpen && (
                <div style={{ overflow: 'hidden' }}>
                  <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {username}
                  </div>
                  <div style={{ fontSize: '0.68rem', color: '#c4b5fd', fontWeight: 500 }}>
                    Back to AI Dashboard
                  </div>
                </div>
              )}
            </Link>
          </div>
        </aside>

        {/* Right Workspace */}
        <div className="portal-workspace">
          <header className="portal-topbar">
            <div className="portal-topbar-left">
              <button
                type="button"
                className="portal-toggle-btn"
                onClick={() => setIsSidebarOpen((prev) => !prev)}
                title={isSidebarOpen ? 'Close Menu Bar' : 'Open Menu Bar'}
              >
                ☰
              </button>
              <div>
                <h1 className="portal-topbar-title">{meta.title}</h1>
                <p className="portal-topbar-sub">{meta.subtitle}</p>
              </div>
            </div>

            {/* Small Search Bar with Dropdown on Top-Right Corner */}
            <div className="portal-search-wrap" ref={searchRef}>
              <div className="portal-search-box">
                <span className="portal-search-icon">🔍</span>
                <input
                  type="text"
                  className="portal-search-input"
                  placeholder="Quick search & jump..."
                  value={searchQuery}
                  onFocus={() => setShowDropdown(true)}
                  onChange={(e) => {
                    applySearchToPage(e.target.value);
                    setShowDropdown(true);
                  }}
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="portal-search-clear"
                    onClick={() => applySearchToPage('')}
                    title="Clear search"
                  >
                    ✕
                  </button>
                )}
              </div>

              {showDropdown && (
                <div className="portal-search-dropdown">
                  <div className="portal-dropdown-heading">
                    <span>Filter Keywords</span>
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => applySearchToPage('')}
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

                  <div className="portal-chip-row">
                    {meta.tags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        className="portal-chip"
                        onClick={() => applySearchToPage(tag)}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>

                  <div className="portal-dropdown-heading">
                    <span>Jump to Portal</span>
                  </div>

                  <div className="portal-jump-list">
                    {filteredPortals.map((p) => (
                      <button
                        key={p.route}
                        type="button"
                        className="portal-jump-item"
                        onClick={() => {
                          setShowDropdown(false);
                          navigate(p.route);
                        }}
                      >
                        <span>{p.title}</span>
                        <span style={{ fontSize: '0.7rem', color: '#e879f9' }}>{p.category} &rarr;</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </header>

          <div className="portal-content-body" ref={contentRef}>
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}