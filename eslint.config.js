import ts from 'typescript-eslint'

const blank = (prev, next) => ({ blankLine: 'always', prev, next })

const multilineTypes = {
  meta: { type: 'layout', schema: [] },
  create(context) {
    return {
      TSTypeLiteral(node) {
        if (node.members.length && node.loc.start.line === node.loc.end.line) {
          context.report({ node, message: 'Запишите каждое поле типа на отдельной строке.' })
        }
      },
    }
  },
}

export default [
  { ignores: ['dist/**', '.pg/**', '.codex/**'] },
  ...ts.configs.recommended,
  {
    files: ['src/**/*.tsx'],
    plugins: { local: { rules: { 'multiline-types': multilineTypes } } },
    rules: {
      'local/multiline-types': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector: 'ExportDefaultDeclaration',
          message: 'Используйте именованный экспорт компонента.',
        },
        {
          selector:
            'FunctionDeclaration > ObjectPattern > TSTypeAnnotation > TSTypeLiteral, FunctionDeclaration > Identifier > TSTypeAnnotation > TSTypeLiteral',
          message: 'Вынесите тип параметров в отдельное объявление.',
        },
      ],
    },
  },
  {
    rules: {
      'no-nested-ternary': 'error',
      'max-params': ['error', 2],
      curly: ['error', 'all'],
      'brace-style': ['error', '1tbs'],
      'no-restricted-imports': [
        'error',
        { patterns: [{ regex: '^(\\.\\./){2,}', message: 'Используйте @, @server или @shared.' }] },
      ],
      'padding-line-between-statements': [
        'error',
        blank('import', '*'),
        { blankLine: 'any', prev: 'import', next: 'import' },
        blank('*', ['return', 'function', 'export', 'try', 'for']),
        blank(['function', 'for', 'try'], '*'),
        blank(['const', 'let', 'expression'], 'if'),
        blank('if', ['const', 'let', 'expression', 'if']),
        blank('multiline-const', '*'),
      ],
    },
  },
]
