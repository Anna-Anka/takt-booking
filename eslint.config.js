import ts from 'typescript-eslint'
export default [{ ignores: ['dist/**', '.pg/**', '.codex/**'] }, ...ts.configs.recommended]
