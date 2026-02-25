---
description: Debug and fix errors in the Denot project using AI-assisted analysis
---

# Windsurf Debugging AI Workflow

## Overview
This workflow helps you systematically debug and fix errors in the Denot project using Cascade's AI-assisted debugging capabilities.

## Steps

### 1. Capture Error Context
// turbo
Run build command to identify current errors:
```bash
npm run build
```

Or check the development server for runtime errors:
```bash
npm run dev
```

### 2. Analyze Error Messages
// turbo
Copy the full error message including:
- File path and line numbers
- Type error descriptions
- Stack traces (if available)
- Related component context

### 3. Investigate Root Cause
// turbo
Use Cascade to analyze:
- TypeScript type mismatches
- Import/export issues
- Component prop type errors
- CSS/styling conflicts
- Missing dependencies

### 4. Apply Fix
// turbo
Implement the fix by:
- Updating type definitions
- Correcting prop interfaces
- Fixing import statements
- Resolving CSS conflicts
- Adding missing dependencies

### 5. Verify Resolution
// turbo
Test the fix:
```bash
npm run build
```
Ensure no new errors are introduced and the application functions correctly.

### 6. Document Prevention
// turbo
Add comments or create documentation to prevent similar issues:
- Type safety improvements
- Component prop documentation
- Error handling patterns
- Best practices guidelines

## Common Error Types in This Project

### TypeScript Errors
- **RefObject type mismatches**: Ensure refs are properly typed with nullable types
- **Component prop interfaces**: Keep props and component interfaces in sync
- **Import/export types**: Verify all imports have correct type definitions

### Build Errors
- **Missing dependencies**: Check package.json for required packages
- **CSS syntax errors**: Validate CSS syntax and Tailwind classes
- **Image asset paths**: Ensure all referenced assets exist

### Runtime Errors
- **Component lifecycle issues**: Check useEffect dependencies and cleanup
- **State management**: Verify state updates follow React best practices
- **Event handlers**: Ensure proper event binding and cleanup

## Debugging Tools

### VS Code Extensions
- TypeScript Hero for import management
- ES7+ React/Redux/React-Native snippets
- Tailwind CSS IntelliSense

### Browser DevTools
- React Developer Tools
- Redux DevTools (if applicable)
- Network tab for asset loading issues

### Command Line Tools
- `npm run build` for TypeScript compilation errors
- `npm run lint` for ESLint warnings
- `npx tsc --noEmit` for type checking only

## Quick Fixes

### Common TypeScript Fixes
```typescript
// Before (Error)
const ref = useRef<HTMLButtonElement>(null)
interface Props { buttonRef: React.RefObject<HTMLButtonElement> }

// After (Fixed)
const ref = useRef<HTMLButtonElement>(null)
interface Props { buttonRef: React.RefObject<HTMLButtonElement | null> }
```

### Common Import Fixes
```typescript
// Ensure proper type imports
import type { ReactNode } from 'react'
import { useState, useEffect } from 'react'
```

### Next.js 16+ Metadata Fixes
```typescript
// Before (Warning)
export const metadata: Metadata = {
  viewport: {
    width: "device-width",
    initialScale: 1,
  },
}

// After (Fixed)
export const metadata: Metadata = {
  // ... other metadata
}

export const viewport = {
  width: "device-width",
  initialScale: 1,
}
```

### Modal Stacking Context Fixes
```typescript
// Problem: Modal appears behind hero content despite high z-index
// Solution: Create dedicated modal root with isolation and !important styles

// ModalProvider.tsx
modalRootRef.current.style.cssText = `
  position: fixed !important;
  top: 0 !important;
  left: 0 !important;
  right: 0 !important;
  bottom: 0 !important;
  z-index: 99999999 !important;
  pointer-events: auto !important;
  isolation: isolate;
`;

// CSS for highest specificity
.modal-overlay-top {
  z-index: 99999999 !important;
  position: fixed !important;
  /* ... */
}
```

## Prevention Strategies

1. **Type Safety**: Always use proper TypeScript types
2. **Prop Validation**: Use interfaces for all component props
3. **Error Boundaries**: Implement React error boundaries
4. **Testing**: Write unit tests for critical components
5. **Code Review**: Review changes for type safety

## Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [React Documentation](https://react.dev/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)