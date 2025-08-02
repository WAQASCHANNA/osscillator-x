# OSScillator-X

A modern, distributed workflow orchestration system with immutable audit logging and GitHub integration.

![OSScillator-X](https://img.shields.io/badge/OSScillator--X-v0.1.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)

## Overview

OSScillator-X is a workflow orchestration platform that combines Cloudflare Workers for serverless computing with a React-based visual workflow editor. It features immutable audit logging through Amazon QLDB (or a local simulator for development) and GitHub integration for issue tracking.

## Features

- **Visual Workflow Editor**: Drag-and-drop interface built with React Flow for designing workflows
- **Serverless Backend**: Cloudflare Workers-based API for executing workflow actions
- **Immutable Audit Logging**: All actions are logged to Amazon QLDB (with local development simulator)
- **GitHub Integration**: Create GitHub issues directly from the workflow
- **Real-time Monitoring**: Live audit log display in the UI

## Architecture

The project consists of three main components:

1. **Web Frontend**: React application with React Flow for visual workflow editing
2. **Workers Backend**: Cloudflare Workers for serverless API endpoints
3. **QLDB Integration**: Amazon QLDB for immutable audit logging (with local simulator)

## Getting Started

### Prerequisites

- Node.js (v16 or later)
- npm or pnpm
- GitHub account with a personal access token

### Installation

1. Clone the repository:

```bash
git clone https://github.com/WAQASCHANNA/osscillator-x.git
cd osscillator-x
```

2. Install dependencies:

```bash
npm install
cd web && npm install
cd ../workers && npm install
```

3. Configure GitHub integration:

Create a `.dev.vars` file in the `workers` directory with your GitHub token:

```
# GitHub configuration
GITHUB_TOKEN=your_github_token_here
REPO_OWNER=your_github_username
REPO_NAME=your_repo_name
```

### Running Locally

1. Start the QLDB local simulator:

```bash
# On Windows
qldb-local.bat

# On PowerShell
.\qldb-local.ps1

# On Linux/Mac
node qldb-local.js
```

2. Start the Workers development server:

```bash
cd workers
npm run dev
```

3. Start the Web development server:

```bash
cd web
npm run dev
```

4. Open your browser to the URL shown in the web server output (typically http://localhost:5173)

## Development

### Project Structure

```
├── shared/              # Shared code between workers and web
│   └── log.ts           # Logging utilities
├── web/                 # React frontend
│   ├── src/             # Source code
│   │   ├── components/  # React components
│   │   ├── App.tsx      # Main application component
│   │   └── main.tsx     # Entry point
├── workers/             # Cloudflare Workers backend
│   ├── src/             # Source code
│   │   ├── index.ts     # Main worker entry point
│   │   └── utils.ts     # Utility functions
│   └── .dev.vars        # Local environment variables
└── qldb-local.js        # QLDB local simulator
```

### API Endpoints

- `GET /`: Root endpoint, returns a welcome message
- `POST /mcp/hello`: Hello endpoint, returns a greeting
- `POST /mcp/time`: Time endpoint, returns the current time
- `POST /mcp/github-issue`: Creates a GitHub issue
- `GET /mcp/logs`: Retrieves audit logs
- `POST /mcp/logs/search`: Searches audit logs

## QLDB Integration

See [QLDB_INTEGRATION.md](./QLDB_INTEGRATION.md) for detailed information about the QLDB integration.

## Deployment

### Deploying to Cloudflare Workers

```bash
cd workers
npm run deploy
```

### Building the Web Application

```bash
cd web
npm run build
```

The built files will be in the `web/dist` directory, ready to be deployed to your preferred hosting service.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is licensed under the MIT License - see the LICENSE file for details.