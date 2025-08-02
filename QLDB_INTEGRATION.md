# Amazon QLDB Integration for OSScillator-X

This document describes the integration of Amazon Quantum Ledger Database (QLDB) for audit logging in the OSScillator-X project.

## Overview

The OSScillator-X project now includes integration with Amazon QLDB for immutable audit logging. This provides a cryptographically verifiable history of all actions performed in the system.

## Features

- Immutable audit logs stored in QLDB
- Fallback to in-memory storage when QLDB is not available
- Search functionality for logs by various criteria
- UI for viewing and searching logs

## Implementation Details

### Shared Log Module

The `shared/log.ts` module has been enhanced to support QLDB integration:

- `initQldb()`: Initializes the QLDB driver and creates the necessary table if it doesn't exist
- `logAction()`: Logs an action to both QLDB and in-memory storage (as a fallback)
- `getLogs()`: Retrieves logs from QLDB or in-memory storage
- `searchLogs()`: Searches logs based on criteria
- `clearLogs()`: Clears all logs (for testing purposes)

### Worker API Endpoints

The Cloudflare Worker has been updated with the following endpoints:

- `GET /mcp/logs`: Retrieves all logs with optional limit parameter
- `POST /mcp/logs/search`: Searches logs based on provided criteria

### Web UI

The React application includes an enhanced `AuditLogs` component with:

- Display of audit logs in a table format
- Search functionality by action, path, and tool
- Limit control for the number of logs to display
- Auto-refresh option

## Setup

### Prerequisites

- AWS account with QLDB access
- AWS credentials configured in your environment

### Configuration

1. Set up AWS credentials in your environment:
   ```
   export AWS_ACCESS_KEY_ID=your_access_key
   export AWS_SECRET_ACCESS_KEY=your_secret_key
   export AWS_REGION=your_region
   ```

2. Create a QLDB ledger named `osscillator-x-audit` in your AWS account:
   ```
   aws qldb create-ledger --name osscillator-x-audit --permissions-mode ALLOW_ALL
   ```

3. Install the required dependencies:
   ```
   cd workers
   npm install
   ```

## Local Development

For local development, you have two options:

1. **In-memory Fallback**: The system will automatically fall back to in-memory storage if QLDB is not available. This allows for basic development and testing without requiring an AWS account or QLDB ledger.

2. **Local QLDB Simulator**: A local QLDB simulator is provided for more realistic development and testing. To use it:

   ```bash
   # Start the QLDB simulator
   node qldb-local.js
   # Or use the convenience scripts
   ./qldb-local.bat  # Windows CMD
   ./qldb-local.ps1  # Windows PowerShell
   ```

   The simulator will start on http://localhost:8080 and provide a simplified implementation of the QLDB API.

## Future Enhancements

- Enhance the local QLDB simulator with more features
- Implement cryptographic verification of logs
- Add more search criteria and filtering options
- Implement pagination for large log sets
- Consider integration with LocalStack for a more complete AWS local development environment

## References

- [Amazon QLDB Documentation](https://docs.aws.amazon.com/qldb/)
- [QLDB Node.js Driver](https://github.com/awslabs/amazon-qldb-driver-nodejs)
- [LocalStack](https://localstack.cloud/) for local AWS service emulation