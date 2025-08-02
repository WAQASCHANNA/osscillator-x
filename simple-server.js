const http = require('http');
const url = require('url');
const fs = require('fs');
const path = require('path');

// In-memory logs storage
const inMemoryLogs = [];

// Function to log actions
async function logAction(action) {
  const logEntry = {
    ts: new Date().toISOString(),
    ...action
  };
  
  console.log('LOG:', logEntry);
  
  // Store in memory
  inMemoryLogs.unshift(logEntry);
  if (inMemoryLogs.length > 1000) {
    inMemoryLogs.pop();
  }
  
  // Try to send to QLDB local simulator
  try {
    const response = await fetch('http://localhost:8080/ledger/osscillator-x-audit/table/actions/document', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(logEntry)
    });
    
    if (!response.ok) {
      console.error(`Error logging to QLDB: ${response.status} ${response.statusText}`);
    }
  } catch (e) {
    // Log error but continue if simulator is offline
    console.error('Failed to send log to QLDB simulator:', e);
  }
  
  return logEntry;
}

// Create HTTP server
const server = http.createServer(async (req, res) => {
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  // Handle OPTIONS request for CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }
  
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  
  // Root endpoint
  if (pathname === '/' && req.method === 'GET') {
    await logAction({ tool: 'root', method: 'GET' });
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('OSScillator-X MCP Router 🚀');
    return;
  }
  
  // Hello endpoint
  if (pathname === '/mcp/hello') {
    if (req.method === 'GET') {
      // Handle GET request
      await logAction({ tool: 'hello', method: 'GET' });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ greeting: 'Hello World!' }));
      return;
    } else if (req.method === 'POST') {
      // Handle POST request
      let body = '';
      req.on('data', chunk => {
        body += chunk.toString();
      });
      
      req.on('end', async () => {
        let data = {};
        try {
          data = JSON.parse(body);
        } catch (e) {
          console.error('Error parsing JSON:', e);
        }
        
        const name = data.name || 'World';
        await logAction({ tool: 'hello', name });
        
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ greeting: `Hello ${name}!` }));
      });
      return;
    }
  }
  
  // Time endpoint
  if (pathname === '/mcp/time' && req.method === 'POST') {
    const now = new Date().toISOString();
    await logAction({ tool: 'time', now });
    
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ now }));
    return;
  }
  
  // Get logs endpoint
  if (pathname === '/mcp/logs' && req.method === 'GET') {
    const limit = parseInt(parsedUrl.query.limit || '50', 10);
    
    try {
      // Try to fetch logs from QLDB local
      const response = await fetch('http://localhost:8080/ledger/osscillator-x-audit/table/actions');
      if (response.ok) {
        const data = await response.json();
        const logs = data.documents || [];
        
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ logs: logs.slice(0, limit) }));
      } else {
        // If QLDB local is not available, use in-memory logs
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ logs: inMemoryLogs.slice(0, limit) }));
      }
    } catch (error) {
      console.error('Error fetching logs from QLDB:', error);
      // If there's an error, use in-memory logs
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ logs: inMemoryLogs.slice(0, limit) }));
    }
    return;
  }
  
  // GitHub issue endpoint
  if (pathname === '/mcp/github-issue' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });
    
    req.on('end', async () => {
      let data = {};
      try {
        data = JSON.parse(body);
      } catch (e) {
        console.error('Error parsing JSON:', e);
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid JSON' }));
        return;
      }
      
      const { title = 'Auto-created issue', body: issueBody = '' } = data;
      
      // Mock GitHub issue creation since we don't have actual GitHub token
      const issueNumber = Math.floor(Math.random() * 1000) + 1;
      const issueUrl = `https://github.com/WAQASCHANNA/osscillator-x/issues/${issueNumber}`;
      
      await logAction({ tool: 'github-issue', issueNumber, title });
      
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ url: issueUrl }));
    });
    return;
  }
  
  // Search logs endpoint
  if (pathname === '/mcp/logs/search' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });
    
    req.on('end', async () => {
      let data = {};
      try {
        data = JSON.parse(body);
      } catch (e) {
        console.error('Error parsing JSON:', e);
      }
      
      const { criteria, limit = 50 } = data;
      
      try {
        // Try to fetch logs from QLDB local
        const response = await fetch('http://localhost:8080/ledger/osscillator-x-audit/table/actions');
        if (response.ok) {
          const responseData = await response.json();
          let logs = responseData.documents || [];
          
          // Filter logs based on criteria
          if (criteria && Object.keys(criteria).length > 0) {
            logs = logs.filter(log => {
              return Object.entries(criteria).every(([key, value]) => {
                return log[key] && log[key].toString().toLowerCase().includes(value.toString().toLowerCase());
              });
            });
          }
          
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ logs: logs.slice(0, limit) }));
        } else {
          // If QLDB local is not available, use in-memory logs
          let filteredLogs = inMemoryLogs;
          
          // Filter logs based on criteria
          if (criteria && Object.keys(criteria).length > 0) {
            filteredLogs = filteredLogs.filter(log => {
              return Object.entries(criteria).every(([key, value]) => {
                return log[key] && log[key].toString().toLowerCase().includes(value.toString().toLowerCase());
              });
            });
          }
          
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ logs: filteredLogs.slice(0, limit) }));
        }
      } catch (error) {
        console.error('Error searching logs from QLDB:', error);
        // If there's an error, use in-memory logs
        let filteredLogs = inMemoryLogs;
        
        // Filter logs based on criteria
        if (criteria && Object.keys(criteria).length > 0) {
          filteredLogs = filteredLogs.filter(log => {
            return Object.entries(criteria).every(([key, value]) => {
              return log[key] && log[key].toString().toLowerCase().includes(value.toString().toLowerCase());
            });
          });
        }
        
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ logs: filteredLogs.slice(0, limit) }));
      }
    });
    return;
  }
  
  // Not found
  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not Found');
});

// Start server
const PORT = 8787;
server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}/`);
});