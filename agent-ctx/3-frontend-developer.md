---
Task ID: 3
Agent: Frontend Developer
Task: Redesign frontend UI — AR Prompt Studio overhaul

Work Log:
- Updated backend: Added sort query param support to GET /api/prompts (7 sort options)
- Updated backend: Added serialNumber auto-assign in POST /api/prompts
- Created /api/import-export route (GET export, POST import)
- Renamed app from "Video Prompt Studio" to "AR Prompt Studio" across all files
- Updated types.ts with serialNumber, SortOption, ThemeOption
- Created theme-provider.tsx using useSyncExternalStore for theme management
- Updated globals.css with .light (White-Blue) and .dark (emerald/teal) themes
- Updated layout.tsx with ThemeProvider and new metadata
- Updated store.ts with sortBy, sidebarOpen, exportData, importData
- Created app-sidebar.tsx with collapsible categories & sort, framer-motion animation
- Updated all 8 components with copy button, serial number, theme-aware colors
- Rewrote page.tsx with sidebar layout, import/export, theme toggle

Stage Summary:
- Complete frontend redesign to AR Prompt Studio
- Dual theme (dark emerald / light blue) with localStorage persistence
- Collapsible sidebar with categories and sort options
- Import/Export, copy-to-clipboard, serial number support
- Zero lint errors, all APIs tested and working
