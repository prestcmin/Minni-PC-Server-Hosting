import { useEffect, useState } from "react";

import "./App.css";

import CreateServerForm from "./components/CreateServerForm";
import ServerList from "./components/ServerList";
import ServerDetails from "./components/ServerDetails";
import LoginForm from "./components/LoginForm";
import MetricHistoryChart from "./components/MetricHistoryChart";

import {
  getCurrentUser,
  getServerMetricHistory,
  getServerMetrics,
  listServers,
  logout,
  removeServer,
  restartServer,
  startServer,
  stopServer,
} from "./services/api";

function Sidebar({ currentView, onNavigate, isAdmin }) {
  return (
    <aside className="sidebar">
      <div className="brand">HOST</div>

      <nav>
        <button
          className={
            currentView === "dashboard" ? "nav-item active" : "nav-item"
          }
          onClick={() => onNavigate("dashboard")}
        >
          Dashboard
        </button>

        <button
          className={currentView === "servers" ? "nav-item active" : "nav-item"}
          onClick={() => onNavigate("servers")}
        >
          Servers
        </button>

        {isAdmin && (
          <button
            className={
              currentView === "create" ? "nav-item active" : "nav-item"
            }
            onClick={() => onNavigate("create")}
          >
            Create Server
          </button>
        )}

        <button
          className={
            currentView === "settings" ? "nav-item active" : "nav-item"
          }
          onClick={() => onNavigate("settings")}
        >
          Settings
        </button>
      </nav>
    </aside>
  );
}

function formatBytes(bytes) {
  if (!bytes) {
    return "0 B";
  }

  const units = ["B", "KB", "MB", "GB", "TB"];

  let value = bytes;
  let unitIndex = 0;

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }

  return `${value.toFixed(1)} ${units[unitIndex]}`;
}

const METRIC_HISTORY_LIMIT = 30;

const EMPTY_METRIC_HISTORY = {
  cpuPercent: [],
  memoryPercent: [],
};

function appendMetricHistory(history, serverList, metricMap) {
  const availableMetrics = serverList
    .map((server) => metricMap[server.server_name])
    .filter(Boolean);

  if (availableMetrics.length === 0) {
    return history;
  }

  const totalCpuPercent = availableMetrics.reduce(
    (total, metrics) => total + (metrics.cpu_percent || 0),
    0,
  );

  const totalMemoryUsageBytes = availableMetrics.reduce(
    (total, metrics) => total + (metrics.memory_usage_bytes || 0),
    0,
  );

  const totalMemoryLimitBytes = availableMetrics.reduce(
    (total, metrics) => total + (metrics.memory_limit_bytes || 0),
    0,
  );

  const totalMemoryPercent =
    totalMemoryLimitBytes > 0
      ? (totalMemoryUsageBytes / totalMemoryLimitBytes) * 100
      : 0;

  return {
    cpuPercent: [...history.cpuPercent, totalCpuPercent].slice(
      -METRIC_HISTORY_LIMIT,
    ),

    memoryPercent: [...history.memoryPercent, totalMemoryPercent].slice(
      -METRIC_HISTORY_LIMIT,
    ),
  };
}

function aggregateSavedHistory(historyEntries) {
  const histories = historyEntries
    .map((entry) => entry?.samples || [])
    .filter((samples) => samples.length > 0);

  if (histories.length === 0) {
    return EMPTY_METRIC_HISTORY;
  }

  const sampleCount = Math.max(...histories.map((samples) => samples.length));

  const cpuPercent = [];
  const memoryPercent = [];

  for (let index = 0; index < sampleCount; index += 1) {
    const samplesAtIndex = histories
      .map((samples) => samples[index])
      .filter(Boolean);

    if (samplesAtIndex.length === 0) {
      continue;
    }

    const totalCpu = samplesAtIndex.reduce(
      (total, sample) => total + (sample.cpu_percent || 0),
      0,
    );

    const totalMemoryUsage = samplesAtIndex.reduce(
      (total, sample) => total + (sample.memory_usage_bytes || 0),
      0,
    );

    const totalMemoryLimit = samplesAtIndex.reduce(
      (total, sample) => total + (sample.memory_limit_bytes || 0),
      0,
    );

    const totalMemoryPercent =
      totalMemoryLimit > 0 ? (totalMemoryUsage / totalMemoryLimit) * 100 : 0;

    cpuPercent.push(totalCpu);
    memoryPercent.push(totalMemoryPercent);
  }

  return {
    cpuPercent: cpuPercent.slice(-METRIC_HISTORY_LIMIT),
    memoryPercent: memoryPercent.slice(-METRIC_HISTORY_LIMIT),
  };
}

function Dashboard({
  servers,
  metricsByServer = {},
  metricsLoading = false,
  metricHistory = EMPTY_METRIC_HISTORY,
  onNavigate,
  isAdmin = false,
}) {
  const runningServers = servers.filter(
    (server) => server.status === "running",
  );

  const availableMetrics = servers
    .map((server) => metricsByServer[server.server_name])
    .filter(Boolean);

  const totalCpuPercent = availableMetrics.reduce(
    (total, metrics) => total + (metrics.cpu_percent || 0),
    0,
  );

  const totalMemoryUsageBytes = availableMetrics.reduce(
    (total, metrics) => total + (metrics.memory_usage_bytes || 0),
    0,
  );

  const totalMemoryLimitBytes = availableMetrics.reduce(
    (total, metrics) => total + (metrics.memory_limit_bytes || 0),
    0,
  );

  const totalMemoryPercent =
    totalMemoryLimitBytes > 0
      ? (totalMemoryUsageBytes / totalMemoryLimitBytes) * 100
      : null;

  const totalNetworkRxBytes = availableMetrics.reduce(
    (total, metrics) => total + (metrics.network_rx_bytes || 0),
    0,
  );

  const totalNetworkTxBytes = availableMetrics.reduce(
    (total, metrics) => total + (metrics.network_tx_bytes || 0),
    0,
  );

  return (
    <>
      <div className="page-header">
        <div>
          <p className="eyebrow">SERVER MANAGEMENT</p>
          <h2>Welcome back</h2>
          <p className="page-description">
            Manage your game servers from one place.
          </p>
        </div>

        {isAdmin && (
          <button
            className="primary-button"
            onClick={() => onNavigate("create")}
          >
            + Create a new server
          </button>
        )}
      </div>

      <section className="summary-grid">
        <article className="summary-card">
          <span>Active servers</span>
          <strong>{runningServers.length}</strong>
        </article>

        <article className="summary-card">
          <span>Total servers</span>
          <strong>{servers.length}</strong>
        </article>

        <article className="summary-card">
          <span>Players online</span>
          <strong>—</strong>
        </article>
      </section>

      <section className="dashboard-panel">
        <div className="panel-header">
          <div>
            <h3>Resource usage</h3>
            <p>
              {availableMetrics.length > 0
                ? `Aggregated across ${availableMetrics.length} server${
                    availableMetrics.length === 1 ? "" : "s"
                  }.`
                : "Deploy a server to view live resource usage."}
            </p>
          </div>

          <span>Last 24 hours</span>
        </div>

        {metricsLoading ? (
          <p className="loading-message">Loading live metrics...</p>
        ) : availableMetrics.length > 0 ? (
          <div className="metric-grid">
            <article className="metric-card">
              <span>Total CPU usage</span>

              <strong>{totalCpuPercent.toFixed(1)}%</strong>
            </article>

            <article className="metric-card">
              <span>Total memory usage</span>

              <strong>{formatBytes(totalMemoryUsageBytes)}</strong>

              <small>
                {totalMemoryPercent === null
                  ? "—"
                  : `${totalMemoryPercent.toFixed(1)}% of allocated memory`}
              </small>
            </article>

            <article className="metric-card">
              <span>Network traffic</span>

              <strong>
                {formatBytes(totalNetworkRxBytes + totalNetworkTxBytes)}
              </strong>

              <small>
                ↓ {formatBytes(totalNetworkRxBytes)}
                {" · "}↑ {formatBytes(totalNetworkTxBytes)}
              </small>
            </article>
          </div>
        ) : (
          <p className="empty-state">
            Metrics are unavailable for all servers.
          </p>
        )}
      </section>

      <section className="dashboard-panel">
        <div className="panel-header">
          <div>
            <h3>Usage history</h3>
            <p>Recent aggregated resource measurements.</p>
          </div>

          <span>Last {METRIC_HISTORY_LIMIT} samples</span>
        </div>

        <div className="metric-chart-grid">
          <MetricHistoryChart
            title="CPU usage"
            values={metricHistory.cpuPercent}
            color="#38bdf8"
            unit="%"
          />

          <MetricHistoryChart
            title="Memory usage"
            values={metricHistory.memoryPercent}
            color="#a78bfa"
            unit="%"
            maxValue={100}
          />
        </div>
      </section>

      <section className="dashboard-panel">
        <div className="panel-header">
          <div>
            <h3>Recent servers</h3>
            <p>Your most recently managed servers.</p>
          </div>

          <button className="text-button" onClick={() => onNavigate("servers")}>
            View all
          </button>
        </div>

        {servers.length === 0 ? (
          <div className="empty-state">
            <h3>No servers deployed</h3>
            <p>Create your first server to get started.</p>
          </div>
        ) : (
          servers.slice(0, 2).map((server) => (
            <div className="server-row" key={server.server_name}>
              <span className="server-status">
                {server.status || "unknown"}
              </span>

              <div>
                <h4>{server.server_name}</h4>
                <p>
                  {server.game} · Port {server.port_number}
                </p>
              </div>

              <button
                className="secondary-button"
                onClick={() => onNavigate("servers")}
              >
                Open
              </button>
            </div>
          ))
        )}
      </section>
    </>
  );
}

function App() {
  const [currentView, setCurrentView] = useState("dashboard");
  const [servers, setServers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeActions, setActiveActions] = useState({});
  const [metricsByServer, setMetricsByServer] = useState({});
  const [metricsLoading, setMetricsLoading] = useState(false);
  const [metricHistory, setMetricHistory] = useState(EMPTY_METRIC_HISTORY);
  const [selectedServer, setSelectedServer] = useState(null);
  const [user, setUser] = useState(null);
  const isAdmin = user?.role === "admin";
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState("");

  async function loadMetricHistory(serverList) {
    if (serverList.length === 0) {
      setMetricHistory(EMPTY_METRIC_HISTORY);
      return;
    }

    const historyEntries = await Promise.all(
      serverList.map(async (server) => {
        try {
          return await getServerMetricHistory(server, METRIC_HISTORY_LIMIT);
        } catch {
          return null;
        }
      }),
    );

    setMetricHistory(aggregateSavedHistory(historyEntries));
  }

  async function loadMetrics(serverList) {
    if (serverList.length === 0) {
      setMetricsByServer({});
      return;
    }

    setMetricsLoading(true);

    const metricEntries = await Promise.all(
      serverList.map(async (server) => {
        try {
          const metrics = await getServerMetrics(server);

          return [server.server_name, metrics];
        } catch {
          return [server.server_name, null];
        }
      }),
    );

    const nextMetricsByServer = Object.fromEntries(metricEntries);

    setMetricsByServer(nextMetricsByServer);

    setMetricHistory((currentHistory) =>
      appendMetricHistory(currentHistory, serverList, nextMetricsByServer),
    );

    setMetricsLoading(false);
  }

  async function refreshServers() {
    setError("");
    setLoading(true);

    try {
      const result = await listServers();
      setServers(result);
      await loadMetricHistory(result);
      await loadMetrics(result);
    } catch (requestError) {
      if (requestError.status === 401) {
        setUser(null);
        return;
      }

      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!user || servers.length === 0) {
      return undefined;
    }

    const interval = window.setInterval(() => {
      loadMetrics(servers);
    }, 30000);

    return () => {
      window.clearInterval(interval);
    };
  }, [user, servers]);

  useEffect(() => {
    let cancelled = false;

    async function restoreSession() {
      try {
        const currentUser = await getCurrentUser();

        if (!cancelled) {
          setUser(currentUser);
        }
      } catch (requestError) {
        if (!cancelled && requestError.status !== 401) {
          setAuthError(requestError.message);
        }
      } finally {
        if (!cancelled) {
          setAuthLoading(false);
        }
      }
    }

    restoreSession();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (user) {
      refreshServers();
    }
  }, [user]);

  async function performAction(server, actionFunction) {
    setError("");

    try {
      await actionFunction(server);
      await refreshServers();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function handleAction(action, server) {
    const actionKey = `${server.server_name}-${action}`;

    setActiveActions((current) => ({
      ...current,
      [actionKey]: true,
    }));

    try {
      if (action === "start") {
        await startServer(server);
      }

      if (action === "stop") {
        await stopServer(server);
      }

      if (action === "restart") {
        await restartServer(server);
      }

      if (action === "remove") {
        await removeServer(server);
      }

      await refreshServers();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setActiveActions((current) => ({
        ...current,
        [actionKey]: false,
      }));
    }
  }

  async function handleRemove(server) {
    const confirmed = window.confirm(`Remove ${server.server_name}?`);

    if (!confirmed) {
      return;
    }

    await performAction(server, removeServer);
  }

  function handleCreated(server) {
    setServers((current) => [
      ...current,
      {
        ...server,
        status: "running",
      },
    ]);

    setCurrentView("servers");
  }

  async function handleLogout() {
    try {
      await logout();
    } finally {
      setUser(null);
      setServers([]);
      setSelectedServer(null);
      setCurrentView("dashboard");
    }
  }

  if (authLoading) {
    return (
      <main className="login-page">
        <p className="loading-message">Checking session...</p>
      </main>
    );
  }

  if (!user) {
    return (
      <LoginForm
        onLogin={(authenticatedUser) => {
          setAuthError("");
          setUser(authenticatedUser);
        }}
        initialError={authError}
      />
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <h1>Minni-PC Server Hosting</h1>

        <div className="topbar-actions">
          <span className="connection-status">Backend connected</span>

          <span className="user-label">Signed in as {user.username}</span>

          <button className="logout-button" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </header>

      <div className="app-body">
        <Sidebar
          currentView={currentView}
          onNavigate={setCurrentView}
          isAdmin={isAdmin}
        />

        <main className="main-content">
          {error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}

          {currentView === "dashboard" && (
            <Dashboard
              servers={servers}
              metricsByServer={metricsByServer}
              metricsLoading={metricsLoading}
              metricHistory={metricHistory}
              onNavigate={setCurrentView}
              isAdmin={isAdmin}
            />
          )}

          {currentView === "servers" && (
            <>
              <div className="page-header">
                <div>
                  <p className="eyebrow">SERVER MANAGEMENT</p>
                  <h2>Select a server</h2>
                  <p className="page-description">Choose a server to manage.</p>
                </div>

                {isAdmin && (
                  <button
                    className="primary-button"
                    onClick={() => setCurrentView("create")}
                  >
                    + New server
                  </button>
                )}
              </div>

              <section className="dashboard-panel">
                <div className="panel-header">
                  <h3>Available servers</h3>

                  <button className="text-button" onClick={refreshServers}>
                    Refresh
                  </button>
                </div>

                <ServerList
                  servers={servers}
                  loading={loading}
                  error={error}
                  onRefresh={refreshServers}
                  activeActions={activeActions}
                  isAdmin={isAdmin}
                  onOpen={(server) => {
                    setSelectedServer(server);
                    setCurrentView("details");
                  }}
                  onStart={(server) => handleAction("start", server)}
                  onStop={(server) => handleAction("stop", server)}
                  onRestart={(server) => handleAction("restart", server)}
                  onRemove={(server) => handleAction("remove", server)}
                />
              </section>
            </>
          )}

          {currentView === "create" && isAdmin && (
            <>
              <div className="page-header">
                <div>
                  <p className="eyebrow">SERVER SETUP</p>
                  <h2>Create a server</h2>
                  <p className="page-description">Step 1 of 2</p>
                </div>

                <button
                  className="secondary-button"
                  onClick={() => setCurrentView("dashboard")}
                >
                  Back
                </button>
              </div>

              <CreateServerForm
                onCreated={() => {
                  refreshServers();
                }}
              />
            </>
          )}

          {currentView === "details" && selectedServer && (
            <ServerDetails
              server={selectedServer}
              activeActions={activeActions}
              isAdmin={isAdmin}
              onAction={handleAction}
              onRemove={handleRemove}
              onBack={() => setCurrentView("servers")}
            />
          )}

          {currentView === "settings" && (
            <>
              <div className="page-header">
                <div>
                  <p className="eyebrow">CONFIGURATION</p>
                  <h2>Settings</h2>
                  <p className="page-description">
                    Application settings will be added later.
                  </p>
                </div>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
