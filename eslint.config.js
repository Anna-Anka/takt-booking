import ts from 'typescript-eslint'

const blank = (prev, next) => ({ blankLine: 'always', prev, next })

export default [
  { ignores: ['dist/**', '.pg/**', '.codex/**'] },
  ...ts.configs.recommended,
  {
    rules: {
      'no-nested-ternary': 'error',
      'padding-line-between-statements': [
        'error',
        blank('import', '*'),
        { blankLine: 'any', prev: 'import', next: 'import' },
        blank('*', ['return', 'function', 'export', 'try', 'for']),
        blank(['function', 'for', 'try'], '*'),
        blank(['const', 'let', 'expression'], 'if'),
        blank('if', ['const', 'let', 'expression']),
        blank('multiline-const', '*'),
      ],
    },
  },
]
