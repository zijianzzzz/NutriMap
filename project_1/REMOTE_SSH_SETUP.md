# Development setup

This is the public replacement for the team's machine-specific SSH notes. The class VM, database, service accounts and local paths are omitted. A local MySQL instance or a separately provisioned development environment can be used.

## Working on a development VM

1. Use a VM you administer and set up your own SSH identity. Keep keys and cloud credentials outside this repository.
2. Connect through your SSH client or an editor's remote SSH feature. Copy `project_1` and `shared` to the VM as sibling directories, then install dependencies with `npm ci --ignore-scripts` inside `project_1`.
3. Use a disposable database populated with the expected project tables. The server recreates two stored procedures on startup. Do not connect it to a production or shared database.
4. If you use Cloud SQL, install the platform-specific Cloud SQL Auth Proxy separately. Use your own authorized cloud identity and private connection settings. Point the application at the proxy's loopback address and local port.
5. Set the environment variables listed in [.env.example](.env.example). Keep the real values only on your development machine.
6. Start the app with `node --env-file=.env server.js` when using an untracked local `.env` file, or `npm start` when the variables are already set.
7. Forward the application port in your SSH client and open the forwarded localhost address in a browser. The Node server binds to loopback by default.

The original database image is not included. The [TypeScript prototype](../README.md#run-the-prototype) runs directly from the included dataset.
