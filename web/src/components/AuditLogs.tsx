import { useState, useEffect } from 'react';
import './AuditLogs.css';

interface LogEntry {
  ts: string;
  action: string;
  path?: string;
  tool?: string;
  name?: string;
  error?: string;
  [key: string]: any;
}

interface SearchCriteria {
  action?: string;
  path?: string;
  tool?: string;
}

const AuditLogs = () => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [limit, setLimit] = useState(50);
  const [searchCriteria, setSearchCriteria] = useState<SearchCriteria>({});
  const [isSearching, setIsSearching] = useState(false);

  const fetchLogs = async () => {
    setLoading(true);
    setError(null);
    setIsSearching(false);
    try {
      const response = await fetch(`http://localhost:8787/mcp/logs?limit=${limit}`);
      if (!response.ok) {
        throw new Error(`Error fetching logs: ${response.statusText}`);
      }
      const data = await response.json();
      setLogs(data.logs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
      console.error('Error fetching logs:', err);
    } finally {
      setLoading(false);
    }
  };
  
  const searchLogs = async () => {
    setLoading(true);
    setError(null);
    setIsSearching(true);
    try {
      // Filter out empty criteria
      const criteria = Object.fromEntries(
        Object.entries(searchCriteria).filter(([_, value]) => value !== '')
      );
      
      const response = await fetch('http://localhost:8787/mcp/logs/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          criteria,
          limit
        })
      });
      
      if (!response.ok) {
        throw new Error(`Error searching logs: ${response.statusText}`);
      }
      
      const data = await response.json();
      setLogs(data.logs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
      console.error('Error searching logs:', err);
    } finally {
      setLoading(false);
    }
  };
  
  const clearSearch = () => {
    setSearchCriteria({});
    fetchLogs();
  };

  useEffect(() => {
    // Fetch logs on component mount
    fetchLogs();

    // Set up auto-refresh if enabled
    let intervalId: number | undefined;
    if (autoRefresh && !isSearching) {
      intervalId = window.setInterval(fetchLogs, 5000); // Refresh every 5 seconds
    }

    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [autoRefresh, isSearching, limit]);

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleString();
  };

  return (
    <div className="audit-logs">
      <div className="audit-logs-header">
        <h3>Audit Logs {isSearching ? '(Search Results)' : ''}</h3>
        <div className="audit-logs-controls">
          <button onClick={fetchLogs} disabled={loading}>
            {loading ? 'Loading...' : 'Refresh'}
          </button>
          <label>
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              disabled={isSearching}
            />
            Auto-refresh
          </label>
          <label>
            Limit:
            <select 
              value={limit} 
              onChange={(e) => setLimit(Number(e.target.value))}
              disabled={loading}
            >
              <option value="10">10</option>
              <option value="25">25</option>
              <option value="50">50</option>
              <option value="100">100</option>
              <option value="500">500</option>
            </select>
          </label>
        </div>
      </div>

      {/* Search Form */}
      <div className="search-form">
        <h4>Search Logs</h4>
        <div className="search-inputs">
          <div className="search-field">
            <label>Action:</label>
            <input
              type="text"
              value={searchCriteria.action || ''}
              onChange={(e) => setSearchCriteria({...searchCriteria, action: e.target.value})}
              placeholder="e.g. greeting"
            />
          </div>
          <div className="search-field">
            <label>Path:</label>
            <input
              type="text"
              value={searchCriteria.path || ''}
              onChange={(e) => setSearchCriteria({...searchCriteria, path: e.target.value})}
              placeholder="e.g. /mcp/hello"
            />
          </div>
          <div className="search-field">
            <label>Tool:</label>
            <input
              type="text"
              value={searchCriteria.tool || ''}
              onChange={(e) => setSearchCriteria({...searchCriteria, tool: e.target.value})}
              placeholder="e.g. hello"
            />
          </div>
        </div>
        <div className="search-buttons">
          <button onClick={searchLogs} disabled={loading}>
            {loading ? 'Searching...' : 'Search'}
          </button>
          <button onClick={clearSearch} disabled={loading}>
            Clear Search
          </button>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="logs-container">
        {logs.length === 0 ? (
          <p>No logs available</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Action</th>
                <th>Path</th>
                <th>Tool</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log, index) => (
                <tr key={index}>
                  <td>{formatTimestamp(log.ts)}</td>
                  <td>{log.action}</td>
                  <td>{log.path || '-'}</td>
                  <td>{log.tool || '-'}</td>
                  <td>
                    {Object.entries(log)
                      .filter(([key]) => !['ts', 'action', 'path', 'tool'].includes(key))
                      .map(([key, value]) => (
                        <div key={key}>
                          <strong>{key}:</strong> {JSON.stringify(value)}
                        </div>
                      ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default AuditLogs;