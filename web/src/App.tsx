import ReactFlow, { Controls, Background, applyNodeChanges, applyEdgeChanges, addEdge } from 'reactflow'
import 'reactflow/dist/style.css'
import { useState, useCallback, useEffect } from 'react'
import AuditLogs from './components/AuditLogs'

function LiveLogs() { 
  const [logs, setLogs] = useState<any[]>([]) 

  const fetchLogs = async () => { 
    try {
      const res = await fetch('http://localhost:8787/mcp/logs?limit=10') 
      const data = await res.json() 
      setLogs(data.logs || []) 
    } catch (error) {
      console.error('Error fetching logs:', error)
    }
  } 

  useEffect(() => { 
    fetchLogs() 
    const id = setInterval(fetchLogs, 2000) // poll every 2 s 
    return () => clearInterval(id) 
  }, []) 

  return ( 
    <div style={{ padding: 12, maxHeight: 200, overflowY: 'auto', border: '1px solid #ccc' }}> 
      <h4>Live Audit Log</h4> 
      {logs.length === 0 ? (
        <p>No logs available</p>
      ) : (
        logs.map((l, i) => ( 
          <pre key={i} style={{ margin: 2, fontSize: 12 }}> 
            {JSON.stringify(l)} 
          </pre> 
        ))
      )}
    </div> 
  ) 
}

const initialNodes = [
  { id: '1', type: 'input', position: { x: 50, y: 50 }, data: { label: 'Start' } },
  { id: 'hello', position: { x: 50, y: 150 }, data: { label: 'MCP Hello' } },
  { id: 'time', position: { x: 250, y: 150 }, data: { label: 'MCP Time' } },
  { id: 'github', position: { x: 450, y: 150 }, data: { label: 'Create GitHub Issue' } },
]

const initialEdges = [
  { id: 'e1-hello', source: '1', target: 'hello' },
]

function App() {
  const [nodes, setNodes] = useState(initialNodes)
  const [edges, setEdges] = useState(initialEdges)
  const [result, setResult] = useState('')
  const [activeTab, setActiveTab] = useState('workflow') // 'workflow' or 'logs'

  const onNodesChange = useCallback((changes) => setNodes((nds) => applyNodeChanges(changes, nds)), [])
  const onEdgesChange = useCallback((changes) => setEdges((eds) => applyEdgeChanges(changes, eds)), [])
  const onConnect = useCallback((connection) => setEdges((eds) => addEdge(connection, eds)), [])

  const runWorkflow = async () => {
    // pick first node that is NOT the start node
    const target = nodes.find(n => n.id !== '1')
    if (!target) return

    const endpoint = target.id === 'github' ? 'github-issue' : (target.id === 'hello' ? 'hello' : 'time')
    
    let payload = {}
    if (endpoint === 'github-issue') payload = { title: 'Auto issue', body: 'From React Flow' }

    const res = await fetch(`http://localhost:8787/mcp/${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
    const data = await res.json()
    
    // If it's a GitHub issue with a URL, make it clickable
    if (data.url) {
      setResult(`Issue created: <a href="${data.url}" target="_blank">${data.url}</a>`)
    } else {
      setResult(JSON.stringify(data, null, 2))
    }
  }

  // Styles for the tab interface
  const tabStyle = {
    padding: '10px 20px',
    cursor: 'pointer',
    border: '1px solid #ccc',
    borderBottom: 'none',
    borderRadius: '5px 5px 0 0',
    marginRight: '5px',
    backgroundColor: '#f0f0f0'
  }

  const activeTabStyle = {
    ...tabStyle,
    backgroundColor: '#fff',
    borderBottom: '1px solid #fff',
    position: 'relative',
    zIndex: 1
  }

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Tab Navigation */}
      <div style={{ display: 'flex', padding: '10px 10px 0 10px', borderBottom: '1px solid #ccc' }}>
        <div 
          style={activeTab === 'workflow' ? activeTabStyle : tabStyle}
          onClick={() => setActiveTab('workflow')}
        >
          Workflow Editor
        </div>
        <div 
          style={activeTab === 'logs' ? activeTabStyle : tabStyle}
          onClick={() => setActiveTab('logs')}
        >
          Audit Logs
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'workflow' ? (
        // Workflow Editor Tab
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: 12 }}>
            <button onClick={runWorkflow}>Execute Selected Node</button>
            <pre style={{ marginTop: 8 }} dangerouslySetInnerHTML={{ __html: result }}></pre>
            <LiveLogs />
          </div>
          <div style={{ flex: 1 }}>
            <ReactFlow 
              nodes={nodes} 
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              fitView
            >
              <Controls />
              <Background />
            </ReactFlow>
          </div>
        </div>
      ) : (
        // Audit Logs Tab
        <div style={{ flex: 1, padding: 12, overflow: 'auto' }}>
          <AuditLogs />
        </div>
      )}
    </div>
  )
}

export default App