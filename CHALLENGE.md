# Technical Challenge — Task Management

> **Tip:** Less is more. Build something simple but functional!

## Context

Create a Next.js (v15) application that simulates a simple task management system. The backend must keep the task list in memory (database persistence is not required) and expose it through tRPC.

## Challenge Requirements

### 1. Project Setup

- Create a Next.js project using recent versions.
- Configure tRPC so the frontend can consume the endpoints defined in the backend.

### 2. Backend (tRPC)

#### Data Model

Each task must include at least the following fields:

- `id`: unique; it may be generated automatically.
- `title`: string, required.
- `description`: string, optional.
- `createdAt`: timestamp.

#### CRUD Operations

Implement the following operations through tRPC:

- **Create Task:** an endpoint to add a new task.
- **List Tasks:** an endpoint to return the task list.
- **Update Task:** an endpoint to edit an existing task.
- **Delete Task:** an endpoint to remove a task.

#### Validation and Error Handling

Ensure that:

- Tasks cannot be created without a title.
- Operations return meaningful errors when they fail (for example, an attempt to update a task that does not exist).

### 3. Frontend (React/Next.js)

#### Task List Page

- Use Server-Side Rendering (SSR) to preload the task list.
- Display tasks in a simple layout; an elaborate design is not required.
- Allow tasks to be deleted directly from the list, with visual feedback for the user (for example, a success or error message).

#### Task Creation/Editing Page

- Create a form to enter a new task or edit an existing one.
- Use functional components and hooks to manage form state.
- Implement form validation (for example, prevent submission when the title is empty).

#### Feedback and Error Handling

- Display appropriate messages when operations fail, whether the errors come from the backend or frontend logic.
- Consider the user experience for loading, success, and failure states.

### 4. Extras (Bonus)

- **Infinite Scroll:** load additional tasks incrementally as the user scrolls through the task list.
- **Comments/Documentation:** add comments explaining the main implementation decisions and, if possible, include a README briefly describing how the system works and how to run it.

## Submission Instructions

- Provide a link to a public GitHub repository.
- **IMPORTANT:** remember that the repository will be public. Ensure it contains **NO sensitive information**, such as personal information, passwords, or API tokens. You are responsible for the information you publish. **ALL DATA MUST BE ENTIRELY FICTIONAL.**
