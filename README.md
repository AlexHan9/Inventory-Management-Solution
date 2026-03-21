# Lotteria Inventory Management & Audit System (L-IMAS)

L-IMAS is a robust, web-based inventory management solution designed to eliminate manual ordering errors through an "Input Minimization" philosophy and an "Audit-First Architecture."

## Core Philosophy
1. **Zero Math for Users**: Staff members are only required to input the "Order Qty." The system handles all reactive calculations (e.g., resulting "Available Stock") directly in the UI to prevent manual calculation errors.
2. **Immutable Logs (Audit-First)**: Data is never silently overwritten. Every adjustment, order placement, or reconciliation requires a reason (if manual) and creates an immutable log capturing the user, timestamp, old value, and new value.

## Tech Stack
* **Frontend**: Next.js (App Router), React, Tailwind CSS, shadcn/ui.
* **Backend**: FastAPI (Python), SQLAlchemy, Pydantic.
* **Database**: PostgreSQL (Designed for Neon.tech Serverless).
* **Authentication**: JWT-based login with strict Role Separation (Admin vs. Orderer).

## Getting Started Locally

You can spin up the entire application locally using Docker Compose.

### Prerequisites
* [Docker](https://docs.docker.com/get-docker/) & Docker Compose installed.

### Run the App

1. Clone the repository and navigate to the root directory.
2. Run the following command:
   ```bash
   docker compose up --build
   ```
3. The local system will map to the following URLs:
   * **Frontend Application**: `http://localhost:3000`
   * **Backend API & Swagger Docs**: `http://localhost:8000/docs`

### Default Test Credentials
The database is pre-seeded with sample data and the following test users:
* **Admin** (Manager): `admin` / `admin123`
* **Orderer** (Staff): `staff` / `staff123`

### Initial Data Seeding
Upon first startup, the database is automatically seeded with mandatory initial inventory items, including:
* **Ketchup** (Lotteria Code: 100010, Lotte int'l Code: 15000018) - Initial On Hand: 50 cases.

## Application Structure
* `/frontend`: Contains the Next.js application, including the Staff Dashboard (Order Entry) and Admin Dashboard (Audit Trail & Stock Reconciliation).
* `/backend`: Contains the FastAPI application, database schemas, Pydantic models, auth logic, and the initialization script.

## Deployment (Koyeb & Neon)
1. **Database**: Spin up a serverless PostgreSQL instance on Neon.tech.
2. **Backend (Koyeb)**: Deploy the `/backend` directory using the provided Dockerfile. Set the `DATABASE_URL` environment variable to your Neon connection string, and generate a random string for `SECRET_KEY`.
3. **Frontend (Koyeb)**: Deploy the `/frontend` directory using its Dockerfile. Set the `NEXT_PUBLIC_API_URL` environment variable to your newly created Koyeb backend URL.
