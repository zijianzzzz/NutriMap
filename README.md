# NutriMap Store Finder

A grocery search project from **CS 411 · Database Systems** at the University of Illinois Urbana-Champaign, Spring 2026. Built by **Team 056**.

A shopper can search by store or location and set limits for nutrients such as sugar, fiber and sodium. The MySQL application finds stores that carry at least one product satisfying the combined filters. The saved queries in this snapshot order results by store name.

[Project overview](https://zijianzzzz.github.io/#nutrimap) · [Express application](project_1/server.js) · [Store search SQL](project_1/database_procedures.sql) · [TypeScript API](pt1/server/src/routes/storeRoute.ts)

## Project layout

| Directory | Contents |
| --- | --- |
| [project_1](project_1/) | Express and EJS web application, MySQL queries, nutrition filters, login, user preferences and catalog editing |
| [pt1/server](pt1/server/) | Standalone TypeScript prototype for store lookup and in-memory store–product associations |
| [pt1/data](pt1/data/) | Store CSV and generated TypeScript data with 9,308 stores and 93,080 store–product associations |

## Run the prototype

The quickest way to try store search uses the included data and needs no database or cloud account. Tested with Node.js 24 and the locked dependencies.

```sh
cd pt1/server
npm ci --ignore-scripts
npm start
```

Open [the store list](http://127.0.0.1:3007/api/stores) in a browser. The unfiltered route returns up to 200 stores. Try a city, state or ZIP code from that response.

| Request | Result |
| --- | --- |
| `GET /api/stores?city=Chicago` | Search by city |
| `GET /api/stores/names` | List store names |
| `GET /api/store-products?store_id=1658255` | Look up product IDs for a Chicago store |

The prototype exposes JSON endpoints. Its changes are held in memory and reset when the process restarts. Nutrition filtering and the web interface belong to the separate MySQL application.

## MySQL application

The course archive contains application code and SQL routines, without a full database export. To run this part, supply a compatible local development schema and sample data. The main tables are `Store`, `StoreProduct`, `ProductNutrient`, `User`, `Disease`, `DiseaseRule` and `UserDisease`.

1. From the repository root, run `cd project_1` and `npm ci --ignore-scripts`.
2. Copy [.env.example](project_1/.env.example) to `.env` and set local connection values. The optional `CATALOG_EDIT_KEY` enables catalog editing.
3. Run `node --env-file=.env server.js` and open [the local UI](http://127.0.0.1:3000/).

Use only a disposable development database. On connection the server drops and recreates `SearchStoresBasic` and `SearchStoresByNutrition`. The [advanced SQL examples](project_1/stage4_advanced_database_programs.sql) include triggers and a transaction with parameter placeholders. They are not a standalone schema installer.

The account system is a classroom prototype with plaintext password handling. Keep the app local, use fictional profiles and never reuse a real password. See [development setup](project_1/REMOTE_SSH_SETUP.md) for configuration notes.

## Contributions and provenance

This is Zijian Zhong’s portfolio copy of the team’s local project files. My contributions included store search, reusable SQL query functions, user login and deploying the Node.js service to Google Compute Engine. Other parts of the repository are shared team work.

This snapshot has its own Git history. Deployment credentials and the original machine-specific instructions have been removed. The catalog edit check runs on the server, both servers bind to loopback and the TypeScript configuration supports the included data directory. Dependency folders and the platform-specific Cloud SQL proxy binary are omitted.
