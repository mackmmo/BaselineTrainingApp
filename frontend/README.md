# Frontend organization

See the [file audit and session walkthrough](../docs/code-audit.md) for entry points, inactive modules and refactoring priorities.

```text
src/
  main.jsx                React entry point and global providers
  app/                    App orchestration and navigation
  components/             Shared components
    ui/                   shadcn UI primitives
  hooks/                  Shared hooks, including local date changes
  providers/              Account-scoped training records and actions
  features/
    auth/                 Django login, registration and sign-out
    assessments/          Assessment forms and results
    calendar/             Calendar, cycles, and day ordering
    dashboard/            Home, widgets, and analytics
    health/               Health checks and prompts
    sessions/             Session flow, climbing, and timers
    workouts/             Workout editor and exercise library
  lib/                    Shared API and utility functions
  styles/                 Theme and application CSS
tests/                    JavaScript unit tests
```

Keep feature-specific components and helpers together. Put reusable UI in
`src/components` and shared non-UI helpers in `src/lib`. The `@` alias points to
`src`. Tests import the feature or helper they exercise and stay outside `src`.

From the repository root:

```powershell
npm --prefix frontend test
npm --prefix frontend run build
npm --prefix frontend run dev
```

Tests use Node's built-in test runner. Name new tests `tests/*.test.js` so
`npm test` includes them. Django tests remain in the backend.
