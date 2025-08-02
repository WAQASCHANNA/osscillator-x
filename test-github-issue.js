// Using built-in fetch API (Node.js v18+)

async function testGitHubIssue() {
  try {
    console.log('Sending request to GitHub issue endpoint...');
    const response = await fetch('http://localhost:8787/mcp/github-issue', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        title: 'Test via Node.js',
        body: 'Created from test script'
      })
    });

    console.log('Response status:', response.status);
    console.log('Response headers:', response.headers);
    
    const text = await response.text();
    console.log('Response text:', text);
    
    try {
      const data = JSON.parse(text);
      console.log('Parsed JSON response:', data);
    } catch (parseError) {
      console.log('Could not parse response as JSON');
    }
  } catch (error) {
    console.error('Fetch Error:', error);
  }
}

testGitHubIssue();