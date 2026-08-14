import { NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import './App.css';
import { DataProvider, useData } from './data/DataProvider';
import { awaitingGate, isContested, isGateRole, visibleTo } from './lib/queries';
import Catalog from './pages/Catalog';
import ToolDetail from './pages/ToolDetail';
import RequestForm from './pages/RequestForm';
import MyRequests from './pages/MyRequests';
import Queue from './pages/Queue';
import Waiting from './pages/Waiting';
import RequestDetail from './pages/RequestDetail';
import Contested from './pages/Contested';
import Renewals from './pages/Renewals';
import Spend from './pages/Spend';
import CatalogAdmin from './pages/CatalogAdmin';
import { EmptyState } from './components/Bits';

export default function App() {
  return (
    <DataProvider>
      <Shell />
    </DataProvider>
  );
}

function Shell() {
  return (
    <div className="shell">
      <Masthead />
      <Nav />
      <main className="page">
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<Catalog />} />
          <Route path="/tool/:id" element={<ToolDetail />} />
          <Route path="/request" element={<RequestForm />} />
          <Route path="/my-requests" element={<MyRequests />} />
          <Route path="/queue" element={<Queue />} />
          <Route path="/waiting" element={<Waiting />} />
          <Route path="/request/:id" element={<RequestDetail />} />
          <Route path="/contested" element={<Contested />} />
          <Route path="/renewals" element={<Renewals />} />
          <Route path="/spend" element={<Spend />} />
          <Route path="/catalog-admin" element={<CatalogAdmin />} />
          <Route
            path="*"
            element={
              <EmptyState title="That page does not exist" action={{ to: '/', label: 'Back to the catalog' }}>
                The link may be out of date.
              </EmptyState>
            }
          />
        </Routes>
      </main>
      <Colophon />
      <a
        href="https://flingit.io"
        target="_blank"
        rel="noopener noreferrer"
        className="fling-badge"
      >
        <img src="/fling.svg" alt="" />
        Made with Fling
      </a>
    </div>
  );
}

function Masthead() {
  const { me, identities, previewAs, previewing, signedInAs } = useData();

  return (
    <header className="masthead">
      <div className="masthead__inner">
        <NavLink to="/" className="wordmark">
          <span className="wordmark__rule" aria-hidden="true" />
          <span>
            <span className="wordmark__name">Academic Software</span>
            <br />
            <span className="wordmark__sub">Woodward Academy</span>
          </span>
        </NavLink>

        <div className="whoami">
          <label htmlFor="preview-as">{previewing ? 'Previewing as' : 'Signed in as'}</label>
          <select
            id="preview-as"
            className="select"
            value={me.email}
            onChange={e => previewAs(e.target.value === signedInAs.email ? null : e.target.value)}
          >
            {identities.map(i => (
              <option key={i.email} value={i.email}>
                {i.label} — {i.role}
              </option>
            ))}
          </select>
        </div>
      </div>
    </header>
  );
}

function Nav() {
  const { snap, me } = useData();
  const decisions = snap?.decisions ?? [];
  const visible = snap ? visibleTo(snap.requests, me) : [];

  const myGate = isGateRole(me.role) ? me.role : null;
  const isAS = me.role === 'Academic Software';

  const waitingCount = myGate ? awaitingGate(visible, decisions, myGate).length : 0;
  const contestedCount = visible.filter(r => isContested(r, decisions)).length;
  const mineCount = visible.filter(
    r => r.email.toLowerCase() === me.email.toLowerCase(),
  ).length;

  return (
    <nav className="nav" aria-label="Main">
      <div className="nav__inner">
        <div className="nav__group">
          <Tab to="/" end>
            Find a tool
          </Tab>
          <Tab to="/request">Start a request</Tab>
          <Tab to="/my-requests" count={mineCount}>
            Your requests
          </Tab>
        </div>

        {myGate && (
          <>
            <span className="nav__divider" aria-hidden="true" />
            <div className="nav__group">
              <Tab to="/waiting" count={waitingCount}>
                Waiting on you
              </Tab>
              <Tab to="/queue">All requests</Tab>
              <Tab to="/contested" count={contestedCount}>
                Contested
              </Tab>
            </div>
          </>
        )}

        {isAS && (
          <>
            <span className="nav__divider" aria-hidden="true" />
            <div className="nav__group">
              <Tab to="/renewals">Renewals</Tab>
              <Tab to="/spend">Spend</Tab>
              <Tab to="/catalog-admin">Catalog</Tab>
            </div>
          </>
        )}
      </div>
    </nav>
  );
}

function Tab({
  to,
  children,
  count,
  end,
}: {
  to: string;
  children: React.ReactNode;
  count?: number;
  end?: boolean;
}) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => (isActive ? 'is-active' : '')}>
      {children}
      {typeof count === 'number' && count > 0 && <span className="nav__count">{count}</span>}
    </NavLink>
  );
}

function Colophon() {
  const { previewing, me } = useData();
  return (
    <footer className="colophon">
      {previewing
        ? `Previewing the app as ${me.label} (${me.role}). Switch back in the header.`
        : 'Academic Software · Woodward Academy'}
    </footer>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}
