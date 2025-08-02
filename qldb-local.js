/**
 * QLDB Local Simulator
 * 
 * This is a simple HTTP server that simulates the QLDB API for local development.
 * It stores data in memory and provides basic QLDB-like functionality.
 */

const http = require('http');
const url = require('url');

// In-memory storage for our QLDB simulation
const db = {
  tables: {},
  journal: [],
  ledgers: ['osscillator-x-audit']
};

// Create the AuditLogs table if it doesn't exist
db.tables['AuditLogs'] = [];

// Handle incoming requests
const server = http.createServer((req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const path = parsedUrl.pathname;
  let body = '';
  
  req.on('data', (chunk) => {
    body += chunk.toString();
  });
  
  req.on('end', () => {
    // Set CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    
    // Handle OPTIONS requests for CORS preflight
    if (req.method === 'OPTIONS') {
      res.writeHead(200);
      res.end();
      return;
    }
    
    // Parse the request body if it exists
    let requestData = {};
    try {
      if (body) {
        requestData = JSON.parse(body);
      }
    } catch (error) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Invalid JSON' }));
      return;
    }
    
    // Handle QLDB API endpoints
    if (path === '/') {
      // Root endpoint - provide info about the simulator
      handleRootRequest(req.method, res);
    } else if (path === '/session') {
      // Simulate QLDB session endpoint
      handleSessionRequest(req.method, requestData, res);
    } else if (path === '/ledgers') {
      // List available ledgers
      handleLedgersRequest(req.method, res);
    } else if (path === '/ledger') {
      // Create a new ledger
      handleLedgerCreateRequest(req.method, requestData, res);
    } else if (path.startsWith('/ledger/')) {
      // Handle ledger-specific operations
      const pathParts = path.split('/');
      if (pathParts.length === 3) {
        // This is a ledger-specific operation
        const ledgerName = pathParts[2];
        handleLedgerOperationRequest(req.method, ledgerName, requestData, res);
      } else if (pathParts.length === 4 && pathParts[3] === 'table') {
        // This is a table creation operation
        const ledgerName = pathParts[2];
        handleTableCreateRequest(req.method, ledgerName, requestData, res);
      } else if ((pathParts.length === 5 && pathParts[3] === 'table' && pathParts[4] === 'document') ||
               (pathParts.length === 6 && pathParts[3] === 'table' && pathParts[5] === 'document')) {
        // This is a document insertion operation
        const ledgerName = pathParts[2];
        // If the URL includes a table name, use it; otherwise default to 'actions'
        const tableName = pathParts.length === 6 ? pathParts[4] : 'actions';
        handleDocumentInsertRequest(req.method, ledgerName, tableName, requestData, res);
      } else if (pathParts.length === 5 && pathParts[3] === 'table') {
        // This is a table documents fetch operation
        const ledgerName = pathParts[2];
        const tableName = pathParts[4];
        handleTableDocumentsRequest(req.method, ledgerName, tableName, res);
      } else {
        // Unknown ledger operation
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not Found' }));
      }
    } else {
      // Unknown endpoint
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Not Found' }));
    }
  });
});

// Handle QLDB session requests
function handleSessionRequest(method, data, res) {
  if (method === 'POST') {
    // Check if this is a StartTransaction, ExecuteStatement, or CommitTransaction request
    if (data.StartTransaction) {
      // Start a new transaction
      const txId = generateTransactionId();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ txId }));
    } else if (data.ExecuteStatement) {
      // Execute a PartiQL statement
      handleExecuteStatement(data.ExecuteStatement, res);
    } else if (data.CommitTransaction) {
      // Commit a transaction
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ commitDigest: generateCommitDigest() }));
    } else {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Unsupported operation' }));
    }
  } else {
    res.writeHead(405, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Method Not Allowed' }));
  }
}

// Handle root request
function handleRootRequest(method, res) {
  if (method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      name: 'QLDB Local Simulator',
      version: '1.0.0',
      status: 'running',
      endpoints: [
        { path: '/', description: 'Information about the simulator' },
        { path: '/ledgers', description: 'List available ledgers' },
        { path: '/ledger', method: 'POST', description: 'Create a new ledger' },
        { path: '/ledger/:ledgerName', method: 'GET', description: 'Get information about a specific ledger' },
        { path: '/ledger/:ledgerName/table', method: 'POST', description: 'Create a new table in a ledger' },
        { path: '/ledger/:ledgerName/table/document', method: 'POST', description: 'Insert a document into a table' },
        { path: '/session', description: 'QLDB session operations (StartTransaction, ExecuteStatement, CommitTransaction)' }
      ],
      ledgers: db.ledgers,
      tables: Object.keys(db.tables)
    }));
  } else {
    res.writeHead(405, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Method Not Allowed' }));
  }
}

// Handle ledgers request
function handleLedgersRequest(method, res) {
  if (method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ledgers: db.ledgers }));
  } else {
    res.writeHead(405, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Method Not Allowed' }));
  }
}

// Handle PartiQL statement execution
function handleExecuteStatement(data, res) {
  const { statement, parameters } = data;
  
  // Very basic PartiQL parsing - this is a simplified implementation
  if (statement.toLowerCase().startsWith('create table')) {
    // Create table operation
    const tableName = statement.match(/create table ([\w]+)/i)[1];
    db.tables[tableName] = [];
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ tableCreated: tableName }));
  } else if (statement.toLowerCase().startsWith('create index on')) {
    // Create index operation - we'll just acknowledge it
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ indexCreated: true }));
  } else if (statement.toLowerCase().startsWith('insert into')) {
    // Insert operation
    const tableName = statement.match(/insert into ([\w]+)/i)[1];
    if (!db.tables[tableName]) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: `Table ${tableName} does not exist` }));
      return;
    }
    
    // Extract the document to insert - this is a simplified approach
    let document = {};
    if (parameters && parameters.length > 0) {
      document = parameters[0];
    } else {
      try {
        // Very basic extraction of JSON from the statement
        const jsonMatch = statement.match(/\{(.+)\}/s);
        if (jsonMatch) {
          document = JSON.parse(`{${jsonMatch[1]}}`);
        }
      } catch (error) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid document format' }));
        return;
      }
    }
    
    // Add document ID and metadata
    document.id = generateDocumentId();
    document.metadata = {
      txTime: new Date().toISOString(),
      txId: generateTransactionId()
    };
    
    // Add to table and journal
    db.tables[tableName].push(document);
    db.journal.push({
      operation: 'INSERT',
      tableName,
      documentId: document.id,
      timestamp: document.metadata.txTime
    });
    
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ documentId: document.id }));
  } else if (statement.toLowerCase().startsWith('select')) {
    // Select operation
    let tableName;
    const fromMatch = statement.match(/from ([\w]+)/i);
    if (fromMatch) {
      tableName = fromMatch[1];
    } else {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Invalid SELECT statement' }));
      return;
    }
    
    if (!db.tables[tableName]) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: `Table ${tableName} does not exist` }));
      return;
    }
    
    // Very basic filtering - this is a simplified implementation
    let results = [...db.tables[tableName]];
    
    // Check for WHERE clause
    const whereMatch = statement.match(/where ([\w]+)\s*=\s*['"]?([^'"]+)['"]?/i);
    if (whereMatch) {
      const field = whereMatch[1];
      const value = whereMatch[2];
      results = results.filter(doc => {
        // Handle nested fields with dot notation
        if (field.includes('.')) {
          const parts = field.split('.');
          let current = doc;
          for (const part of parts) {
            if (current && typeof current === 'object') {
              current = current[part];
            } else {
              return false;
            }
          }
          return current === value;
        }
        return doc[field] === value;
      });
    }
    
    // Check for LIMIT clause
    const limitMatch = statement.match(/limit (\d+)/i);
    if (limitMatch) {
      const limit = parseInt(limitMatch[1], 10);
      results = results.slice(0, limit);
    }
    
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ results }));
  } else {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Unsupported statement' }));
  }
}

// Handle ledger creation request
function handleLedgerCreateRequest(method, data, res) {
  if (method === 'POST') {
    if (!data.name) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Ledger name is required' }));
      return;
    }
    
    const ledgerName = data.name;
    
    // Check if ledger already exists
    if (db.ledgers.includes(ledgerName)) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: `Ledger ${ledgerName} already exists` }));
      return;
    }
    
    // Add the ledger
    db.ledgers.push(ledgerName);
    
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ledger: ledgerName }));
  } else {
    res.writeHead(405, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Method Not Allowed' }));
  }
}

// Handle ledger-specific operations
function handleLedgerOperationRequest(method, ledgerName, data, res) {
  if (!db.ledgers.includes(ledgerName)) {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: `Ledger ${ledgerName} not found` }));
    return;
  }
  
  if (method === 'GET') {
    // Get ledger info
    const ledgerTables = Object.keys(db.tables).filter(tableName => 
      db.tables[tableName].some(doc => doc.ledger === ledgerName)
    );
    
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ 
      ledger: ledgerName,
      tables: ledgerTables
    }));
  } else if (method === 'POST') {
    // Handle document insertion into a specific table
    if (!data.tableName) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Table name is required' }));
      return;
    }
    
    const tableName = data.tableName;
    
    if (!db.tables[tableName]) {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: `Table ${tableName} does not exist` }));
      return;
    }
    
    if (!data.document) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Document is required' }));
      return;
    }
    
    // Add document ID and metadata
    const document = data.document;
    document.id = generateDocumentId();
    document.ledger = ledgerName;
    document.metadata = {
      txTime: new Date().toISOString(),
      txId: generateTransactionId()
    };
    
    // Add to table and journal
    db.tables[tableName].push(document);
    db.journal.push({
      operation: 'INSERT',
      ledger: ledgerName,
      tableName,
      documentId: document.id,
      timestamp: document.metadata.txTime
    });
    
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ 
      documentId: document.id,
      ledger: ledgerName,
      table: tableName
    }));
  } else {
    res.writeHead(405, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Method Not Allowed' }));
  }
}

// Handle table creation request
function handleTableCreateRequest(method, ledgerName, data, res) {
  if (!db.ledgers.includes(ledgerName)) {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: `Ledger ${ledgerName} not found` }));
    return;
  }
  
  if (method === 'POST') {
    if (!data.name) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Table name is required' }));
      return;
    }
    
    const tableName = data.name;
    
    // Create the table if it doesn't exist
    if (!db.tables[tableName]) {
      db.tables[tableName] = [];
    }
    
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ 
      ledger: ledgerName,
      table: tableName
    }));
  } else {
    res.writeHead(405, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Method Not Allowed' }));
  }
}

// Handle document insertion request
function handleDocumentInsertRequest(method, ledgerName, tableName, data, res) {
  if (!db.ledgers.includes(ledgerName)) {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: `Ledger ${ledgerName} not found` }));
    return;
  }
  
  // Create the table if it doesn't exist
  if (!db.tables[tableName]) {
    db.tables[tableName] = [];
  }
  
  if (method === 'POST') {
    // The document is the entire request body
    const document = data;
    
    // Add document ID and metadata
    document.id = generateDocumentId();
    document.ledger = ledgerName;
    document.metadata = {
      txTime: new Date().toISOString(),
      txId: generateTransactionId()
    };
    
    // Add to table and journal
    db.tables[tableName].push(document);
    db.journal.push({
      operation: 'INSERT',
      ledger: ledgerName,
      tableName,
      documentId: document.id,
      timestamp: document.metadata.txTime
    });
    
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ 
      documentId: document.id,
      ledger: ledgerName,
      table: tableName
    }));
  } else {
    res.writeHead(405, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Method Not Allowed' }));
  }
}

// Handle table documents request
function handleTableDocumentsRequest(method, ledgerName, tableName, res) {
  if (method !== 'GET') {
    res.writeHead(405, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Method Not Allowed' }));
    return;
  }

  // Check if ledger exists
  if (!db.ledgers.includes(ledgerName)) {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: `Ledger ${ledgerName} not found` }));
    return;
  }

  // Check if table exists
  if (!db.tables[tableName]) {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: `Table ${tableName} not found` }));
    return;
  }

  // Return all documents in the table
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ 
    documents: db.tables[tableName],
    ledger: ledgerName,
    table: tableName
  }));
}

// Helper functions
function generateTransactionId() {
  return `tx-${Date.now()}-${Math.floor(Math.random() * 1000000)}`;
}

function generateDocumentId() {
  return `doc-${Date.now()}-${Math.floor(Math.random() * 1000000)}`;
}

function generateCommitDigest() {
  return Buffer.from(`commit-${Date.now()}`).toString('base64');
}

// Start the server
const PORT = process.env.PORT || 8080;
server.listen(PORT, () => {
  console.log(`QLDB local server listening on http://localhost:${PORT}`);
});